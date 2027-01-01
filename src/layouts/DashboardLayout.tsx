import { useState, useEffect } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { useTheme } from '@/components/ThemeProvider'
import { UserNav } from '@/components/UserNav'
import { QuotaTracker } from '@/components/QuotaTracker'
import { Button } from '@/components/ui/button'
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
  Sparkles,
  Inbox,
  Megaphone,
  CreditCard,
  Users,
  Building2,
  Image,
  Bell,
  Layers,
  SlidersHorizontal,
  Rss,
  Webhook,
  Plug,
  Sun,
  Moon,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  KeyRound,
  WalletCards,
  Wand2,
  FolderKanban,
  Activity,
} from 'lucide-react'

const baseSections = [
  {
    label: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
      { href: '/dashboard/calendar', label: 'Calendar', icon: Calendar },
      { href: '/dashboard/composer', label: 'Studio Composer', icon: PenLine },
      { href: '/dashboard/queue', label: 'Posts & Queue', icon: ListOrdered },
      { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
      { href: '/dashboard/competitors', label: 'Competitors', icon: BarChart3 },
      { href: '/dashboard/inbox', label: 'Inbox', icon: Inbox },
    ],
  },
  {
    label: 'Creation & Assets',
    items: [
      { href: '/dashboard/ai-studio', label: 'AI Studio', icon: Sparkles },
      { href: '/dashboard/media', label: 'Media Library', icon: Image },
      { href: '/dashboard/sets', label: 'Sets & Signatures', icon: Layers },
      { href: '/dashboard/campaigns', label: 'Campaigns', icon: Megaphone },
      { href: '/dashboard/bio', label: 'Link in Bio', icon: Link2 },
      { href: '/dashboard/channels-rules', label: 'Channels & Rules', icon: SlidersHorizontal },
    ],
  },
  {
    label: 'Channels',
    items: [
      { href: '/dashboard/connect', label: 'Channels', icon: Link2 },
      { href: '/dashboard/plugs', label: 'Engagement Plugs', icon: Plug },
      { href: '/dashboard/autopost', label: 'RSS Autopost', icon: Rss },
      { href: '/dashboard/automation', label: 'Automation', icon: Zap },
      { href: '/dashboard/developer', label: 'Webhooks & API', icon: Webhook },
    ],
  },
  {
    label: 'Advertising',
    items: [
      { href: '/dashboard/ads', label: 'Ads Overview', icon: Megaphone, exact: true },
      { href: '/dashboard/ads/campaigns', label: 'Ad Campaigns', icon: FolderKanban },
      { href: '/dashboard/ads/campaigns/new', label: 'Create Campaign', icon: Wand2 },
      { href: '/dashboard/ads/accounts', label: 'Ad Accounts', icon: WalletCards },
      { href: '/dashboard/ads/meta', label: 'Meta Ads Hub', icon: Megaphone },
      { href: '/dashboard/ads/google', label: 'Google & YouTube Ads', icon: Megaphone },
      { href: '/dashboard/ads/tiktok', label: 'TikTok Ads Hub', icon: Megaphone },
      { href: '/dashboard/ads/linkedin', label: 'LinkedIn Ads Hub', icon: Megaphone },
      { href: '/dashboard/ads/x', label: 'X Ads Hub', icon: Megaphone },
      { href: '/dashboard/ads/pinterest', label: 'Pinterest Ads Hub', icon: Megaphone },
      { href: '/dashboard/ads/snapchat', label: 'Snapchat Ads Hub', icon: Megaphone },
      { href: '/dashboard/ads/microsoft', label: 'Microsoft Ads Hub', icon: Megaphone },
      { href: '/dashboard/ads/reddit', label: 'Reddit Ads Hub', icon: Megaphone },
      { href: '/dashboard/ads/creatives', label: 'Creative Studio', icon: Image },
      { href: '/dashboard/ads/audiences', label: 'Audiences & Pixels', icon: Users },
      { href: '/dashboard/ads/analytics', label: 'Ads Analytics', icon: BarChart3 },
      { href: '/dashboard/ads/intelligence', label: 'AI Ads Analyst & Safety', icon: Sparkles },
      { href: '/dashboard/ads/spend', label: 'Ad Spend Ledger', icon: CreditCard },
      { href: '/dashboard/ads/ad-groups', label: 'Ad Groups & Sets', icon: Layers },
    ],
  },
  {
    label: 'Organization',
    items: [
      { href: '/dashboard/business', label: 'Brand Profile', icon: Building2 },
      { href: '/dashboard/platform-access', label: 'Platform Access & Approval', icon: KeyRound },
      { href: '/dashboard/team', label: 'Team & Roles', icon: Users },
      { href: '/dashboard/usage', label: 'Usage & Quotas', icon: Activity },
      { href: '/dashboard/billing', label: 'Billing', icon: CreditCard },
      { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [announcement, setAnnouncement] = useState<any>(null)
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    api.get('/notifications?unreadOnly=true')
      .then((res) => setUnreadCount(res.data?.unreadCount || 0))
      .catch(() => {})
    api.get('/announcements')
      .then((res) => setAnnouncement(res.data?.announcements?.[0] || null))
      .catch(() => {})
  }, [])

  const sections = baseSections

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r bg-card transition-all duration-200 lg:static lg:translate-x-0',
          collapsed ? 'w-[68px]' : 'w-60',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-13 items-center justify-between border-b px-3.5 py-2.5">
          <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Layers className="h-4 w-4" />
            </div>
            {!collapsed && <span className="font-bold text-sm tracking-tight truncate">Cortex AI</span>}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-4">
          {sections.map((section) => (
            <div key={section.label}>
              {!collapsed && (
                <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {section.label}
                </p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    end={item.exact}
                    onClick={() => setSidebarOpen(false)}
                    title={item.label}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                        collapsed && 'justify-center px-2',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                      )
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {!collapsed && (
          <div className="p-2.5 border-t">
            <QuotaTracker />
          </div>
        )}
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-13 items-center gap-3 border-b bg-card px-4 py-2">
          <button
            className="lg:hidden rounded-md p-1.5 hover:bg-accent"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="flex-1" />
          <Link to="/dashboard/composer">
            <Button size="sm" className="h-8 gap-1.5 text-xs font-medium">
              <Plus className="h-3.5 w-3.5" /> Create Post
            </Button>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            title={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Link
            to="/dashboard/notifications"
            className="relative rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Notifications and Support"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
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
