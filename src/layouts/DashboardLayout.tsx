import { useState, useEffect } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { UserNav } from '@/components/UserNav'
import { QuotaTracker } from '@/components/QuotaTracker'
import { cn } from '@/lib/utils'
import api from '@/lib/api'
import {
  LayoutDashboard,
  PenLine,
  Calendar,
  BarChart3,
  Link2,
  ListOrdered,
  Settings,
  Menu,
  X,
  Zap,
  Bot,
  Sparkles,
  Inbox,
  Megaphone,
  CreditCard,
  Users,
  Building2,
  Image,
  ShieldCheck,
  Bell,
  Layers,
  Rss,
  Webhook,
} from 'lucide-react'

const baseSections = [
  {
    label: 'Overview',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
      { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
      { href: '/dashboard/competitors', label: 'Competitors', icon: BarChart3 },
      { href: '/dashboard/inbox', label: 'Inbox', icon: Inbox },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/dashboard/composer', label: 'Composer', icon: PenLine },
      { href: '/dashboard/ai-studio', label: 'AI Studio', icon: Sparkles },
      { href: '/dashboard/media', label: 'Media Library', icon: Image },
      { href: '/dashboard/calendar', label: 'Calendar', icon: Calendar },
      { href: '/dashboard/queue', label: 'Queue & History', icon: ListOrdered },
      { href: '/dashboard/campaigns', label: 'Campaigns', icon: Megaphone },
      { href: '/dashboard/sets', label: 'Sets & Signatures', icon: Layers },
      { href: '/dashboard/bio', label: 'Link in Bio', icon: Link2 },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { href: '/dashboard/business', label: 'Business Profile', icon: Building2 },
      { href: '/dashboard/connect', label: 'Connect Platforms', icon: Link2 },
      { href: '/dashboard/automation', label: 'Automation', icon: Zap },
      { href: '/dashboard/autopost', label: 'RSS Autopost', icon: Rss },
      { href: '/dashboard/developer', label: 'Webhooks & API', icon: Webhook },
      { href: '/dashboard/team', label: 'Team', icon: Users },
      { href: '/dashboard/billing', label: 'Billing & Plans', icon: CreditCard },
      { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [announcement, setAnnouncement] = useState<any>(null)
  const { isSuperAdmin } = useAuth()

  useEffect(() => {
    api.get('/notifications?unreadOnly=true')
      .then((res) => setUnreadCount(res.data?.unreadCount || 0))
      .catch(() => {})
    api.get('/announcements')
      .then((res) => setAnnouncement(res.data?.announcements?.[0] || null))
      .catch(() => {})
  }, [])

  const sections = isSuperAdmin
    ? [
        ...baseSections,
        {
          label: 'Platform Admin',
          items: [
            { href: '/dashboard/admin', label: 'Super Admin', icon: ShieldCheck },
          ],
        },
      ]
    : baseSections

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Bot className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg tracking-tight">Cortex AI</span>
          <button
            className="ml-auto lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          {sections.map((section) => (
            <div key={section.label}>
              <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    end={'exact' in item ? item.exact : false}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                        isActive
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                      )
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 space-y-3 border-t">
          <QuotaTracker />
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4">
          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          <Link
            to="/dashboard/inbox"
            className="relative rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Notifications and Inbox"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
          <UserNav />
        </header>

        <main className="flex-1 overflow-y-auto">
          {announcement && (
            <div className="bg-primary/10 border-b border-primary/20 px-4 py-2 text-xs flex items-center justify-between gap-2">
              <span><strong>{announcement.title}:</strong> {announcement.message}</span>
              <button type="button" onClick={() => setAnnouncement(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  )
}
