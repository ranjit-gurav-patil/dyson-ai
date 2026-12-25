import React, { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Bell,
  BookHeart,
  Compass,
  Gamepad2,
  Home,
  LineChart,
  LogOut,
  Menu,
  MessageCircleHeart,
  Settings,
  Smartphone,
  Users,
  X,
} from 'lucide-react'
import { BrandLogo } from './BrandLogo'
import { LanguageSwitcher } from './PublicLayout'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../context/I18nContext'
import { apiRequest } from '../../lib/api'
import { formatRelativeTime } from '../../lib/utils'

interface NotificationItem {
  id: string
  title: string
  body: string
  category: string
  read: boolean
  created_at: string
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const navItems = [
    { to: '/app/dashboard', label: t('dash_home'), icon: Home },
    { to: '/app/companion', label: t('dash_companion'), icon: MessageCircleHeart },
    { to: '/app/journey', label: t('dash_journey'), icon: Compass },
    { to: '/app/journal', label: t('dash_journal'), icon: BookHeart },
    { to: '/app/activities', label: t('dash_activities'), icon: Gamepad2 },
    { to: '/app/insights', label: t('dash_insights'), icon: LineChart },
    { to: '/app/devices', label: t('dash_devices'), icon: Smartphone },
    { to: '/app/mentors', label: t('dash_mentors'), icon: Users },
    { to: '/app/settings', label: t('dash_settings'), icon: Settings },
  ]

  const fetchNotifications = async () => {
    try {
      const data = await apiRequest<{ notifications: NotificationItem[]; unread_count: number }>(
        '/api/notifications'
      )
      setNotifications(data.notifications)
      setUnreadCount(data.unread_count)
    } catch {
      // ignore transient error
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' })
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      setUnreadCount(0)
    } catch {
      // ignore
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const initials = (user?.full_name || 'M')
    .split(' ')
    .map((p) => p[0]?.toUpperCase())
    .slice(0, 2)
    .join('')

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="px-2 py-2 flex items-center justify-between">
          <Link to="/app/dashboard" onClick={() => setSidebarOpen(false)}>
            <BrandLogo />
          </Link>
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-xl hover:bg-[#DCE8E2]/60"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-6 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#2D5A4B] text-white shadow-sm'
                      : 'text-[#3D524A] hover:bg-[#DCE8E2]/55 hover:text-[#1A352C]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-[#2D5A4B]/10">
        <div className="rounded-2xl bg-[#FDF3EF] border border-[#F2C4B4]/60 p-3 text-xs text-[#7B4331]">
          <p className="font-semibold">Need human support?</p>
          <p className="mt-0.5 text-[#8A503E]">Tele-MANAS: <strong>14416</strong> (24/7 free) · Emergency: <strong>112</strong></p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-[#5B6D66] hover:bg-rose-50 hover:text-rose-700 transition"
        >
          <LogOut className="h-4 w-4" />
          <span>{t('sign_out')}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-bloom-aura">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#2D5A4B]/10 bg-[#FAF8F4]/90 backdrop-blur-md z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1A352C]/35 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#FAF8F4] shadow-xl h-full z-10">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 border-b border-[#2D5A4B]/8 bg-[#FAF8F4]/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 rounded-xl hover:bg-[#DCE8E2]/60 text-[#1A352C]"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden sm:inline text-xs font-medium text-[#5B6D66] bg-[#DCE8E2]/55 px-3 py-1 rounded-full">
              {t('tagline')}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <LanguageSwitcher className="hidden sm:inline-flex" />

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o)
                  if (!notifOpen) fetchNotifications()
                }}
                className="relative p-2 rounded-full bg-white/80 border border-[#2D5A4B]/12 text-[#2E423B] hover:bg-[#DCE8E2]/45 transition"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#D98C72] text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-3xl bg-white border border-[#2D5A4B]/10 shadow-xl p-4 z-50">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-sm text-[#1A352C]">Notifications</h3>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-xs font-medium text-[#2D5A4B] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#5B6D66] py-6 text-center">You're all caught up.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-2xl p-3 text-xs ${
                              n.category === 'safety'
                                ? 'bg-rose-50 border border-rose-200'
                                : n.read
                                ? 'bg-[#FAF8F4]'
                                : 'bg-[#F2F7F4] border border-[#DCE8E2]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-[#1A352C]">{n.title}</p>
                              <span className="text-[10px] text-[#6B7D76] whitespace-nowrap">
                                {formatRelativeTime(n.created_at)}
                              </span>
                            </div>
                            <p className="mt-1 text-[#4B5F57] leading-relaxed">{n.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                    <Link
                      to="/app/settings"
                      onClick={() => setNotifOpen(false)}
                      className="mt-3 block text-center text-xs font-medium text-[#2D5A4B] hover:underline"
                    >
                      Manage daily reminders →
                    </Link>
                  </div>
                </>
              )}
            </div>

            <Link
              to="/app/settings"
              className="flex items-center gap-2 rounded-full bg-white/85 border border-[#2D5A4B]/12 pl-1.5 pr-3 py-1 hover:bg-[#F2F7F4] transition"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2D5A4B] text-xs font-semibold text-white">
                {initials}
              </span>
              <span className="hidden sm:inline text-xs font-medium text-[#1A352C] max-w-[120px] truncate">
                {user?.full_name?.split(' ')[0] || 'Member'}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
