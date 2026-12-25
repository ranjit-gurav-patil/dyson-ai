"""
Database abstraction supporting MongoDB Atlas (PyMongo) with a thread-safe,
persistent JSON-backed fallback store for local development when MONGODB_URI
is not yet configured.
"""

from __future__ import annotations

import copy
import json
import logging
import os
import re
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple

from app.config import get_settings

logger = logging.getLogger("mindbloom.db")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def utcnow_iso() -> str:
    return utcnow().isoformat()


def _serialize(value: Any) -> Any:
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, dict):
        return {k: _serialize(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_serialize(v) for v in value]
    return value


def _match_condition(doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
    for key, expected in query.items():
        if key == "$or":
            if not any(_match_condition(doc, sub) for sub in expected):
                return False
            continue
        if key == "$and":
            if not all(_match_condition(doc, sub) for sub in expected):
                return False
            continue

        # Support dot notation
        actual: Any = doc
        parts = key.split(".")
        found = True
        for part in parts:
            if isinstance(actual, dict) and part in actual:
                actual = actual[part]
            else:
                actual = None
                found = False
                break

        if isinstance(expected, dict):
            for op, val in expected.items():
                if op == "$eq":
                    if actual != val:
                        return False
                elif op == "$ne":
                    if actual == val:
                        return False
                elif op == "$in":
                    if isinstance(actual, list):
                        if not any(item in val for item in actual):
                            return False
                    elif actual not in val:
                        return False
                elif op == "$nin":
                    if actual in val:
                        return False
                elif op == "$gte":
                    if actual is None or actual < val:
                        return False
                elif op == "$gt":
                    if actual is None or actual <= val:
                        return False
                elif op == "$lte":
                    if actual is None or actual > val:
                        return False
                elif op == "$lt":
                    if actual is None or actual >= val:
                        return False
                elif op == "$exists":
                    if bool(val) != found:
                        return False
                elif op == "$regex":
                    flags = re.IGNORECASE if "i" in expected.get("$options", "") else 0
                    if actual is None or not re.search(str(val), str(actual), flags):
                        return False
                elif op == "$options":
                    continue
        else:
            if isinstance(actual, list) and not isinstance(expected, list):
                if expected not in actual:
                    return False
            elif actual != expected:
                return False
    return True


def _apply_update(doc: Dict[str, Any], update: Dict[str, Any]) -> None:
    for op, fields in update.items():
        if op == "$set":
            for k, v in fields.items():
                _set_nested(doc, k, copy.deepcopy(_serialize(v)))
        elif op == "$unset":
            for k in fields:
                _unset_nested(doc, k)
        elif op == "$inc":
            for k, v in fields.items():
                current = _get_nested(doc, k, 0)
                _set_nested(doc, k, (current or 0) + v)
        elif op == "$push":
            for k, v in fields.items():
                arr = _get_nested(doc, k, None)
                if not isinstance(arr, list):
                    arr = []
                    _set_nested(doc, k, arr)
                if isinstance(v, dict) and "$each" in v:
                    arr.extend(copy.deepcopy(_serialize(v["$each"])))
                else:
                    arr.append(copy.deepcopy(_serialize(v)))
        elif op == "$addToSet":
            for k, v in fields.items():
                arr = _get_nested(doc, k, None)
                if not isinstance(arr, list):
                    arr = []
                    _set_nested(doc, k, arr)
                sv = _serialize(v)
                if sv not in arr:
                    arr.append(copy.deepcopy(sv))
        elif op == "$pull":
            for k, v in fields.items():
                arr = _get_nested(doc, k, None)
                if isinstance(arr, list):
                    _set_nested(doc, k, [x for x in arr if x != v])


def _get_nested(doc: Dict[str, Any], key: str, default: Any = None) -> Any:
    parts = key.split(".")
    curr: Any = doc
    for p in parts:
        if isinstance(curr, dict) and p in curr:
            curr = curr[p]
        else:
            return default
    return curr


def _set_nested(doc: Dict[str, Any], key: str, value: Any) -> None:
    parts = key.split(".")
    curr = doc
    for p in parts[:-1]:
        if p not in curr or not isinstance(curr[p], dict):
            curr[p] = {}
        curr = curr[p]
    curr[parts[-1]] = value


def _unset_nested(doc: Dict[str, Any], key: str) -> None:
    parts = key.split(".")
    curr = doc
    for p in parts[:-1]:
        if p not in curr or not isinstance(curr[p], dict):
            return
        curr = curr[p]
    curr.pop(parts[-1], None)


class _InsertResult:
    def __init__(self, inserted_id: Any):
        self.inserted_id = inserted_id


class _UpdateResult:
    def __init__(self, matched_count: int, modified_count: int):
        self.matched_count = matched_count
        self.modified_count = modified_count


class _DeleteResult:
    def __init__(self, deleted_count: int):
        self.deleted_count = deleted_count


class LocalCursor:
    def __init__(self, docs: List[Dict[str, Any]]):
        self._docs = docs

    def sort(self, key_or_list: Any, direction: Optional[int] = None) -> "LocalCursor":
        if isinstance(key_or_list, str):
            pairs = [(key_or_list, direction or 1)]
        else:
            pairs = list(key_or_list)
        for field, order in reversed(pairs):
            reverse = order == -1
            self._docs.sort(
                key=lambda d: (
                    _get_nested(d, field) is None,
                    str(_get_nested(d, field))
                    if not isinstance(_get_nested(d, field), (int, float, bool))
                    else _get_nested(d, field),
                ),
                reverse=reverse,
            )
        return self

    def skip(self, count: int) -> "LocalCursor":
        self._docs = self._docs[count:]
        return self

    def limit(self, count: int) -> "LocalCursor":
        if count > 0:
            self._docs = self._docs[:count]
        return self

    def __iter__(self) -> Iterable[Dict[str, Any]]:
        return iter(self._docs)

    def to_list(self) -> List[Dict[str, Any]]:
        return list(self._docs)


class LocalCollection:
    def __init__(self, name: str, store: "LocalDatabase"):
        self.name = name
        self._store = store

    def _rows(self) -> List[Dict[str, Any]]:
        return self._store._data.setdefault(self.name, [])

    def create_index(self, *args: Any, **kwargs: Any) -> str:
        return "local_index"

    def find_one(self, query: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        query = query or {}
        with self._store._lock:
            for doc in self._rows():
                if _match_condition(doc, query):
                    return copy.deepcopy(doc)
        return None

    def find(self, query: Optional[Dict[str, Any]] = None) -> LocalCursor:
        query = query or {}
        with self._store._lock:
            matches = [copy.deepcopy(doc) for doc in self._rows() if _match_condition(doc, query)]
        return LocalCursor(matches)

    def insert_one(self, document: Dict[str, Any]) -> _InsertResult:
        with self._store._lock:
            doc = copy.deepcopy(_serialize(document))
            if "_id" not in doc:
                doc["_id"] = str(uuid.uuid4())
            self._rows().append(doc)
            self._store._persist()
            return _InsertResult(doc["_id"])

    def insert_many(self, documents: List[Dict[str, Any]]) -> List[Any]:
        ids = []
        with self._store._lock:
            rows = self._rows()
            for d in documents:
                doc = copy.deepcopy(_serialize(d))
                if "_id" not in doc:
                    doc["_id"] = str(uuid.uuid4())
                rows.append(doc)
                ids.append(doc["_id"])
            self._store._persist()
        return ids

    def update_one(
        self, query: Dict[str, Any], update: Dict[str, Any], upsert: bool = False
    ) -> _UpdateResult:
        with self._store._lock:
            for doc in self._rows():
                if _match_condition(doc, query):
                    _apply_update(doc, update)
                    self._store._persist()
                    return _UpdateResult(1, 1)
            if upsert:
                new_doc = copy.deepcopy(_serialize({k: v for k, v in query.items() if not k.startswith("$")}))
                if "_id" not in new_doc:
                    new_doc["_id"] = str(uuid.uuid4())
                _apply_update(new_doc, update)
                self._rows().append(new_doc)
                self._store._persist()
                return _UpdateResult(0, 1)
        return _UpdateResult(0, 0)

    def update_many(self, query: Dict[str, Any], update: Dict[str, Any]) -> _UpdateResult:
        matched = 0
        with self._store._lock:
            for doc in self._rows():
                if _match_condition(doc, query):
                    _apply_update(doc, update)
                    matched += 1
            if matched:
                self._store._persist()
        return _UpdateResult(matched, matched)

    def delete_one(self, query: Dict[str, Any]) -> _DeleteResult:
        with self._store._lock:
            rows = self._rows()
            for idx, doc in enumerate(rows):
                if _match_condition(doc, query):
                    rows.pop(idx)
                    self._store._persist()
                    return _DeleteResult(1)
        return _DeleteResult(0)

    def delete_many(self, query: Dict[str, Any]) -> _DeleteResult:
        with self._store._lock:
            rows = self._rows()
            kept = [d for d in rows if not _match_condition(d, query)]
            deleted = len(rows) - len(kept)
            if deleted:
                self._store._data[self.name] = kept
                self._store._persist()
            return _DeleteResult(deleted)

    def count_documents(self, query: Optional[Dict[str, Any]] = None) -> int:
        query = query or {}
        with self._store._lock:
            return sum(1 for doc in self._rows() if _match_condition(doc, query))


class LocalDatabase:
    """Thread-safe JSON-persisted local database implementing the PyMongo subset we use."""

    def __init__(self, path: Optional[Path] = None):
        self._lock = threading.RLock()
        default_dir = Path(__file__).resolve().parent.parent / "data"
        self._path = path or (default_dir / "local_store.json")
        self._data: Dict[str, List[Dict[str, Any]]] = {}
        self._load()

    def _load(self) -> None:
        try:
            if self._path.exists():
                with self._path.open("r", encoding="utf-8") as fh:
                    loaded = json.load(fh)
                    if isinstance(loaded, dict):
                        self._data = loaded
        except Exception as exc:
            logger.warning("Failed to load local store (%s); starting fresh.", exc)
            self._data = {}

    def _persist(self) -> None:
        # Skip disk persistence only if running inside ephemeral test mode
        if os.environ.get("MINDBLOOM_MEMORY_ONLY") == "1":
            return
        try:
            self._path.parent.mkdir(parents=True, exist_ok=True)
            tmp_path = self._path.with_suffix(".tmp")
            with tmp_path.open("w", encoding="utf-8") as fh:
                json.dump(self._data, fh, ensure_ascii=False, indent=2)
            tmp_path.replace(self._path)
        except Exception as exc:
            logger.error("Failed to persist local store: %s", exc)

    def __getitem__(self, name: str) -> LocalCollection:
        return LocalCollection(name, self)

    def __getattr__(self, name: str) -> LocalCollection:
        if name.startswith("_"):
            raise AttributeError(name)
        return LocalCollection(name, self)


class DatabaseManager:
    def __init__(self) -> None:
        self._db: Any = None
        self._client: Any = None
        self.mode: str = "uninitialized"
        self.error: Optional[str] = None

    def connect(self) -> Any:
        settings = get_settings()
        uri = (settings.MONGODB_URI or "").strip()

        if uri:
            try:
                from pymongo import MongoClient

                client = MongoClient(uri, serverSelectionTimeoutMS=5000)
                client.admin.command("ping")
                self._client = client
                self._db = client[settings.MONGODB_DB_NAME]
                self.mode = "mongodb_atlas"
                self.error = None
                self._ensure_indexes()
                logger.info("Connected to MongoDB database '%s'.", settings.MONGODB_DB_NAME)
                return self._db
            except Exception as exc:
                self.error = str(exc)
                logger.warning(
                    "MongoDB Atlas connection failed (%s). Falling back to local persistent store.",
                    exc,
                )

        self._db = LocalDatabase()
        self.mode = "local_persistent"
        logger.info("Using local persistent JSON store at backend/data/local_store.json.")
        return self._db

    def _ensure_indexes(self) -> None:
        if self._db is None or self.mode != "mongodb_atlas":
            return
        try:
            self._db["users"].create_index("email", unique=True)
            self._db["users"].create_index("id", unique=True)
            self._db["mood_entries"].create_index([("user_id", 1), ("date", -1)])
            self._db["conversations"].create_index([("user_id", 1), ("updated_at", -1)])
            self._db["messages"].create_index([("conversation_id", 1), ("created_at", 1)])
            self._db["memories"].create_index([("user_id", 1), ("approved", 1)])
            self._db["habits"].create_index("user_id")
            self._db["program_enrollments"].create_index([("user_id", 1), ("program_id", 1)])
            self._db["notifications"].create_index([("user_id", 1), ("created_at", -1)])
            self._db["reminders"].create_index("user_id")
            self._db["health_metrics"].create_index([("user_id", 1), ("date", -1)])
            self._db["mentors"].create_index("id", unique=True)
            self._db["mentor_requests"].create_index([("user_id", 1), ("created_at", -1)])
            self._db["password_resets"].create_index("token_hash", unique=True)
        except Exception as exc:
            logger.warning("Index creation warning: %s", exc)

    def get_db(self) -> Any:
        if self._db is None:
            return self.connect()
        return self._db

    def close(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None


db_manager = DatabaseManager()


def get_db() -> Any:
    return db_manager.get_db()


def clean_doc(doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if doc is None:
        return None
    out = dict(doc)
    out.pop("_id", None)
    return out
