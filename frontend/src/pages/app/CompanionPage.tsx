import React, { useEffect, useRef, useState } from 'react'
import {
  Brain,
  Check,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { SafetyBanner } from '../../components/ui/SafetyBanner'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'
import { useI18n } from '../../context/I18nContext'

interface Conversation {
  id: string
  title: string
  language: string
  message_count: number
  last_message_preview: string
  safety_flagged?: boolean
  updated_at: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  provider?: string
  safety_flagged?: boolean
  resources?: any[]
  suggestions?: string[]
  created_at: string
}

interface MemoryItem {
  id: string
  content: string
  category: string
  approved: boolean
}

export function CompanionPage() {
  const { lang } = useI18n()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [aiStatus, setAiStatus] = useState<any>(null)
  const [showMemories, setShowMemories] = useState(false)
  const [memories, setMemories] = useState<MemoryItem[]>([])
  const [newMemory, setNewMemory] = useState('')
  const [safetyAlert, setSafetyAlert] = useState<any>(null)
  const endRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const loadConversations = async () => {
    const [convRes, statusRes] = await Promise.all([
      apiRequest<{ conversations: Conversation[] }>('/api/companion/conversations'),
      apiRequest('/api/companion/status', { auth: false }).catch(() => null),
    ])
    setConversations(convRes.conversations || [])
    if (statusRes) setAiStatus(statusRes)
    if (!activeId && convRes.conversations.length > 0) {
      selectConversation(convRes.conversations[0].id)
    }
  }

  const loadMemories = async () => {
    const res = await apiRequest<{ memories: MemoryItem[] }>('/api/companion/memories')
    setMemories(res.memories || [])
  }

  const selectConversation = async (id: string) => {
    setActiveId(id)
    setSafetyAlert(null)
    const res = await apiRequest<{ conversation: Conversation; messages: ChatMessage[] }>(
      `/api/companion/conversations/${id}`
    )
    setMessages(res.messages || [])
    const flagged = (res.messages || []).find((m) => m.safety_flagged && m.resources?.length)
    if (flagged) setSafetyAlert(flagged.resources)
    setTimeout(scrollToBottom, 50)
  }

  useEffect(() => {
    loadConversations()
    loadMemories()
  }, [])

  const createNewConversation = async (): Promise<string | null> => {
    const res = await apiRequest<{ conversation: Conversation }>('/api/companion/conversations', {
      method: 'POST',
      body: { title: 'New reflection', language: lang },
    })
    setConversations((prev) => [res.conversation, ...prev])
    setActiveId(res.conversation.id)
    setMessages([])
    setSafetyAlert(null)
    return res.conversation.id
  }

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim()
    if (!text || sending) return
    setInput('')
    setSending(true)

    try {
      let convId = activeId
      if (!convId) {
        convId = await createNewConversation()
      }
      if (!convId) return

      const optimisticUser: ChatMessage = {
        id: `temp-${Date.now()}`,
        role: 'user',
        content: text,
        created_at: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, optimisticUser])
      setTimeout(scrollToBottom, 30)

      const res = await apiRequest<{
        user_message: ChatMessage
        assistant_message: ChatMessage
        safety: any
        conversation_title: string
      }>(`/api/companion/conversations/${convId}/messages`, {
        method: 'POST',
        body: { message: text, language: lang },
      })

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.user_message,
        res.assistant_message,
      ])

      if (res.safety?.flagged) {
        setSafetyAlert(res.safety.resources)
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                title: res.conversation_title || c.title,
                last_message_preview: res.assistant_message.content.slice(0, 90),
                updated_at: new Date().toISOString(),
              }
            : c
        )
      )
      setTimeout(scrollToBottom, 50)
    } catch {
      // keep calm UI
    } finally {
      setSending(false)
    }
  }

  const handleDeleteConv = async (id: string) => {
    await apiRequest(`/api/companion/conversations/${id}`, { method: 'DELETE' })
    const remaining = conversations.filter((c) => c.id !== id)
    setConversations(remaining)
    if (activeId === id) {
      if (remaining.length) selectConversation(remaining[0].id)
      else {
        setActiveId(null)
        setMessages([])
      }
    }
  }

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMemory.trim()) return
    const res = await apiRequest<{ memory: MemoryItem }>('/api/companion/memories', {
      method: 'POST',
      body: { content: newMemory.trim(), category: 'preference', approved: true },
    })
    setMemories((prev) => [res.memory, ...prev])
    setNewMemory('')
  }

  const toggleMemory = async (mem: MemoryItem) => {
    const res = await apiRequest<{ memory: MemoryItem }>(`/api/companion/memories/${mem.id}`, {
      method: 'PATCH',
      body: { approved: !mem.approved },
    })
    setMemories((prev) => prev.map((m) => (m.id === mem.id ? res.memory : m)))
  }

  const deleteMemory = async (id: string) => {
    await apiRequest(`/api/companion/memories/${id}`, { method: 'DELETE' })
    setMemories((prev) => prev.filter((m) => m.id !== id))
  }

  const lastAssistantSuggestions =
    [...messages].reverse().find((m) => m.role === 'assistant')?.suggestions || []

  const STARTERS = [
    "I'm feeling stressed and overwhelmed today",
    "My mind won't stop overthinking at night",
    'I feel a bit lonely and low on energy',
    'Help me build confidence for an upcoming challenge',
  ]

  return (
    <AppLayout>
      <SEOHead
        title="AI Companion"
        description="Talk with your empathetic MindBloom AI companion with user-approved memory and safety support."
        canonicalPath="/app/companion"
        noIndex
      />
      <div className="space-y-4">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1A352C]">AI Companion</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <Badge tone="sage">
                <Sparkles className="h-3 w-3" />
                {aiStatus?.active_provider === 'ollama'
                  ? `Local Ollama (${aiStatus.ollama_target_model})`
                  : aiStatus?.active_provider === 'huggingface'
                  ? 'Hugging Face Free Tier'
                  : 'MindBloom Local Engine (Zero-Cost)'}
              </Badge>
              <span className="text-xs text-[#5B6D66] inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#4C826E]" /> Not medical advice
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowMemories((v) => !v)}>
              <Brain className="h-4 w-4" /> Approved Memories ({memories.filter((m) => m.approved).length})
            </Button>
            <Button size="sm" onClick={createNewConversation}>
              <MessageSquarePlus className="h-4 w-4" /> New Chat
            </Button>
          </div>
        </div>

        {/* User-approved Memory Drawer */}
        {showMemories && (
          <Card className="bg-[#F2F7F4]/90 border-[#BAD3C7] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-medium text-[#1A352C]">User-Approved AI Memory</h2>
                <p className="text-xs text-[#5B6D66]">Only checked items are shared as gentle context with your companion.</p>
              </div>
              <button type="button" onClick={() => setShowMemories(false)} className="p-1.5 rounded-full hover:bg-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddMemory} className="flex gap-2">
              <input
                type="text"
                value={newMemory}
                onChange={(e) => setNewMemory(e.target.value)}
                placeholder="e.g., 'Short breathing cues calm me faster than long lists'"
                className="flex-1 rounded-full border border-[#2D5A4B]/15 bg-white px-4 py-2 text-xs focus:outline-none focus:border-[#2D5A4B]"
              />
              <Button type="submit" size="sm">Add</Button>
            </form>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {memories.length === 0 ? (
                <p className="text-xs text-[#5B6D66] py-2">No saved memories yet.</p>
              ) : (
                memories.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3.5 py-2 border border-[#2D5A4B]/10"
                  >
                    <button
                      type="button"
                      onClick={() => toggleMemory(m)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`h-5 w-5 rounded-md flex items-center justify-center shrink-0 border ${
                          m.approved ? 'bg-[#2D5A4B] border-[#2D5A4B] text-white' : 'border-stone-300'
                        }`}
                      >
                        {m.approved && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span className={`text-xs ${m.approved ? 'text-[#1E2E28]' : 'text-[#6B7D76] line-through'}`}>
                        {m.content}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMemory(m.id)}
                      className="text-stone-400 hover:text-rose-600 p-1"
                      aria-label="Delete memory"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>
        )}

        {safetyAlert && <SafetyBanner resources={safetyAlert} compact />}

        {/* Chat Workspace */}
        <div className="grid lg:grid-cols-12 gap-4 min-h-[62vh]">
          {/* History sidebar */}
          <Card className="lg:col-span-3 p-3 space-y-2 max-h-[65vh] overflow-y-auto">
            <p className="text-xs font-semibold text-[#5B6D66] px-2 pt-1">Conversations</p>
            {conversations.length === 0 ? (
              <p className="text-xs text-[#6B7D76] px-2 py-6 text-center">Start your first calm chat.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`group flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 cursor-pointer transition ${
                    activeId === c.id ? 'bg-[#DCE8E2] text-[#1A352C]' : 'hover:bg-[#FAF8F4]'
                  }`}
                  onClick={() => selectConversation(c.id)}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{c.title}</p>
                    <p className="text-[11px] text-[#5B6D66] truncate">
                      {c.last_message_preview || 'Empty conversation'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteConv(c.id)
                    }}
                    className="opacity-0 group-hover:opacity-100 text-[#6B7D76] hover:text-rose-600 p-1 transition"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </Card>

          {/* Messages pane */}
          <Card className="lg:col-span-9 flex flex-col p-4 sm:p-5 h-[65vh]">
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-5">
                  <div className="h-14 w-14 rounded-3xl bg-[#DCE8E2] flex items-center justify-center text-2xl">
                    🌿
                  </div>
                  <div>
                    <h2 className="font-display text-2xl text-[#1A352C]">I'm here whenever you're ready.</h2>
                    <p className="text-sm text-[#5B6D66] mt-1 max-w-md">
                      Share what's on your mind in English, हिन्दी, or मराठी. Take it as slowly as you like.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                    {STARTERS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleSend(s)}
                        className="rounded-full bg-[#F2F7F4] border border-[#DCE8E2] px-4 py-2 text-xs font-medium text-[#1A352C] hover:bg-[#DCE8E2] transition"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] rounded-3xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                        m.role === 'user'
                          ? 'bg-[#2D5A4B] text-white rounded-br-lg'
                          : m.safety_flagged
                          ? 'bg-rose-50 border border-rose-200 text-rose-950 rounded-bl-lg'
                          : 'bg-[#F2F7F4] border border-[#DCE8E2] text-[#1E2E28] rounded-bl-lg'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))
              )}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-3xl bg-[#F2F7F4] px-4 py-3 text-xs text-[#5B6D66] flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#4C826E] animate-bounce" />
                    <span className="h-2 w-2 rounded-full bg-[#4C826E] animate-bounce [animation-delay:0.15s]" />
                    <span className="h-2 w-2 rounded-full bg-[#4C826E] animate-bounce [animation-delay:0.3s]" />
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {lastAssistantSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 py-2">
                {lastAssistantSuggestions.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleSend(chip)}
                    className="rounded-full bg-white border border-[#2D5A4B]/15 px-3 py-1 text-[11px] font-medium text-[#2D5A4B] hover:bg-[#F2F7F4] transition"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend()
              }}
              className="pt-3 border-t border-[#2D5A4B]/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Write freely in English, हिन्दी, or मराठी..."
                className="flex-1 rounded-full border border-[#2D5A4B]/15 bg-[#FAF8F4] px-5 py-3 text-sm focus:outline-none focus:border-[#2D5A4B] focus:bg-white transition"
              />
              <Button type="submit" disabled={!input.trim() || sending} size="md" aria-label="Send message">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
