import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { API_URL } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Link2,
  Link2Off,
  Loader2,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  Mail,
  Layers,
  Plus,
  ShieldAlert,
  KeyRound,
  Search,
  Lock,
} from 'lucide-react'
import { toast } from 'sonner'
import PlatformIcon from '@/components/PlatformIcon'
import {
  getPlatformMeta,
  hydrateDynamicPlatformMeta,
  normalizePlatformId,
  UNIVERSAL_PLATFORM_IDS,
  type ServerCapabilityItem,
} from '@/lib/platforms'
import { cn } from '@/lib/utils'

interface Account {
  _id: string
  platform: string
  platformUsername: string
  name?: string
  email?: string
  picture?: string
  isActive: boolean
  status?: string
  connectedAt: string
}

interface FacebookPage {
  id: string
  name: string
  category?: string
}

interface AccountQuota {
  used: number
  limit: number | null
  remaining: number | null
  unlimited?: boolean
}

const CORE_STYLE_MAP: Record<string, {
  connectedCard: string
  accentBar: string
  ringColor: string
}> = {
  facebook: {
    connectedCard: 'border-blue-200 bg-gradient-to-br from-blue-50/80 via-card to-card dark:border-blue-500/40 dark:from-blue-950/35 dark:via-card dark:to-card',
    accentBar: 'bg-[#1877F2] dark:bg-blue-400',
    ringColor: 'ring-[#1877F2] dark:ring-blue-400',
  },
  instagram: {
    connectedCard: 'border-pink-200 bg-gradient-to-br from-pink-50/80 via-card to-card dark:border-pink-500/40 dark:from-pink-950/30 dark:via-card dark:to-card',
    accentBar: 'bg-gradient-to-r from-amber-500 via-pink-500 to-purple-600',
    ringColor: 'ring-[#E1306C] dark:ring-pink-400',
  },
  youtube: {
    connectedCard: 'border-red-200 bg-gradient-to-br from-red-50/75 via-card to-card dark:border-red-500/40 dark:from-red-950/30 dark:via-card dark:to-card',
    accentBar: 'bg-[#FF0000] dark:bg-red-500',
    ringColor: 'ring-[#FF0000] dark:ring-red-400',
  },
  tiktok: {
    connectedCard: 'border-zinc-300 bg-gradient-to-br from-zinc-100/80 via-card to-card dark:border-zinc-500/40 dark:from-zinc-800/45 dark:via-card dark:to-card',
    accentBar: 'bg-gradient-to-r from-cyan-400 via-zinc-900 to-rose-500 dark:from-cyan-400 dark:via-zinc-100 dark:to-rose-500',
    ringColor: 'ring-zinc-700 dark:ring-zinc-300',
  },
  linkedin: {
    connectedCard: 'border-sky-200 bg-gradient-to-br from-sky-50/80 via-card to-card dark:border-sky-500/40 dark:from-sky-950/35 dark:via-card dark:to-card',
    accentBar: 'bg-[#0A66C2] dark:bg-sky-400',
    ringColor: 'ring-[#0A66C2] dark:ring-sky-400',
  },
}

const CREDENTIAL_FIELD_LABELS: Record<string, { label: string; placeholder: string; secret?: boolean }> = {
  identifier: { label: 'Handle or Email', placeholder: 'yourname.bsky.social' },
  appPassword: { label: 'App Password', placeholder: 'xxxx-xxxx-xxxx-xxxx', secret: true },
  serviceUrl: { label: 'PDS Service URL (optional)', placeholder: 'https://bsky.social' },
  webhookUrl: { label: 'Webhook URL', placeholder: 'https://discord.com/api/webhooks/...' },
  botToken: { label: 'Bot Token', placeholder: '123456:ABC-DEF...', secret: true },
  chatId: { label: 'Channel / Chat ID', placeholder: '@mychannel or -100123456789' },
  siteUrl: { label: 'Site URL', placeholder: 'https://yourdomain.com' },
  username: { label: 'Username', placeholder: 'admin' },
  password: { label: 'Password', placeholder: 'Enter password', secret: true },
  apiKey: { label: 'API Key / Access Token', placeholder: 'Paste official API key/token', secret: true },
  publicationId: { label: 'Publication ID (optional if default)', placeholder: 'Hashnode Publication ID' },
  instanceUrl: { label: 'Instance URL', placeholder: 'https://lemmy.world or https://newsletter.yourdomain.com' },
  signerUuid: { label: 'Neynar Signer UUID', placeholder: 'signer_uuid' },
  listId: { label: 'Default List ID', placeholder: '1' },
  submolt: { label: 'Default Submolt', placeholder: 'general' },
  privateKey: { label: 'Private Key / Bunker URL', placeholder: 'nsec1... or bunker://...', secret: true },
  relays: { label: 'Relay URLs (comma-separated)', placeholder: 'wss://relay.damus.io' },
  sessionCookie: { label: 'Session Cookie', placeholder: 'Official API unavailable', secret: true },
  groupSlug: { label: 'Community Slug', placeholder: 'your-community' },
  accessToken: { label: 'Partner Access Token', placeholder: 'Partner token', secret: true },
  name: { label: 'Account Display Label (optional)', placeholder: 'My Workspace Channel' },
}

export default function Connect() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [disconnecting, setDisconnecting] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()

  const [facebookPages, setFacebookPages] = useState<FacebookPage[]>([])
  const [syncingFbPages, setSyncingFbPages] = useState(false)
  const [manualPageInput, setManualPageInput] = useState('')
  const [showManualInput, setShowManualInput] = useState(false)
  const [platformList, setPlatformList] = useState<ServerCapabilityItem[]>([])
  const [accountQuota, setAccountQuota] = useState<AccountQuota | null>(null)

  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [credModalPlatform, setCredModalPlatform] = useState<ServerCapabilityItem | null>(null)
  const [credValues, setCredValues] = useState<Record<string, string>>({})
  const [connectingCreds, setConnectingCreds] = useState(false)

  useEffect(() => {
    const connected = searchParams.get('connected')
    const name = searchParams.get('name')
    const error = searchParams.get('error')

    if (connected) {
      const label = getPlatformMeta(connected).label
      toast.success(`${label} connected successfully!`, {
        description: name ? `Account: ${name}` : 'Your account has been linked and is active in Composer.',
        duration: 5000,
      })
      setSearchParams({})
      fetchAccounts()
    }

    if (error) {
      toast.error('Connection Error', {
        description: decodeURIComponent(error),
        duration: 6000,
      })
      setSearchParams({})
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchAccounts = () => {
    setLoading(true)
    api.get('/social/capabilities')
      .then((res) => {
        const list: ServerCapabilityItem[] = res.data?.platforms || res.data?.corePlatforms || []
        hydrateDynamicPlatformMeta(list)
        setPlatformList(list)
        if (res.data?.accountQuota) {
          setAccountQuota(res.data.accountQuota)
        }
      })
      .catch(() => { })
    api.get('/social/accounts')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : []
        setAccounts(data)
        const hasFb = data.some((a: Account) => normalizePlatformId(a.platform) === 'facebook')
        if (hasFb) {
          fetchFacebookPages()
        }
      })
      .catch(() => toast.error('Failed to load connected accounts'))
      .finally(() => setLoading(false))
  }

  const fetchFacebookPages = () => {
    api.get('/social/facebook/pages')
      .then((res) => {
        setFacebookPages(res.data.pages || [])
      })
      .catch(() => { })
  }

  const syncPages = async (targetIdOrUrl?: string) => {
    setSyncingFbPages(true)
    try {
      const payload = targetIdOrUrl ? { pageUrl: targetIdOrUrl } : {}
      const res = await api.post('/social/facebook/sync-pages', payload)
      const pages = res.data.pages || []
      setFacebookPages(pages)
      if (pages.length > 0) {
        toast.success(`Found ${pages.length} Facebook Page(s)!`)
        setManualPageInput('')
        setShowManualInput(false)
      } else {
        toast.info('No Facebook Pages found. If your page is in Meta Business Suite, enter its Page ID or URL below.')
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Failed to sync Facebook pages')
    } finally {
      setSyncingFbPages(false)
    }
  }

  useEffect(() => { fetchAccounts() }, [])

  const effectivePlatforms: ServerCapabilityItem[] = useMemo(() => {
    if (platformList.length > 0) return platformList
    return UNIVERSAL_PLATFORM_IDS.map((id) => {
      const meta = getPlatformMeta(id)
      return {
        platform: id,
        label: meta.label,
        category: meta.category || 'social',
        authType: meta.authType || 'oauth2',
        configured: meta.authType !== 'oauth2',
        oauthPath: meta.authType === 'oauth2' ? (['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'x', 'threads'].includes(id) ? `/api/social/${id}/connect` : `/api/social/ext/${id}/connect`) : null,
      }
    })
  }, [platformList])

  const categories = useMemo(() => {
    const cats = Array.from(new Set(effectivePlatforms.map((p) => p.category || 'social')))
    return ['all', ...cats]
  }, [effectivePlatforms])

  const filteredPlatforms = useMemo(() => {
    return effectivePlatforms.filter((cap) => {
      if (categoryFilter === 'connected') {
        if (!accounts.some((a) => normalizePlatformId(a.platform) === normalizePlatformId(cap.platform))) return false
      } else if (categoryFilter !== 'all' && (cap.category || 'social') !== categoryFilter) {
        return false
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const meta = getPlatformMeta(cap.platform)
        return (
          cap.platform.toLowerCase().includes(q) ||
          (cap.label || meta.label).toLowerCase().includes(q) ||
          (meta.description || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [effectivePlatforms, categoryFilter, searchQuery, accounts])

  const initiateConnect = (cap: ServerCapabilityItem) => {
    const plt = normalizePlatformId(cap.platform)
    if (cap.authType === 'oauth2' || !cap.connectCredentialsPath) {
      const token = localStorage.getItem('token') || ''
      const basePath = cap.oauthPath || (['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'x', 'threads'].includes(plt)
        ? `/api/social/${plt}/connect`
        : `/api/social/ext/${plt}/connect`)
      const connectUrl = `${API_URL}${basePath.replace(/^\/api/, '')}?token=${encodeURIComponent(token)}`
      window.location.href = connectUrl
      return
    }
    const defaults: Record<string, string> = {}
    for (const f of cap.credentialFields || ['apiKey']) defaults[f] = ''
    setCredValues(defaults)
    setCredModalPlatform(cap)
  }

  const submitCredentialsConnect = async () => {
    if (!credModalPlatform) return
    setConnectingCreds(true)
    try {
      await api.post(`/social/ext/${credModalPlatform.platform}/connect-credentials`, credValues)
      toast.success(`${credModalPlatform.label} verified and connected!`, {
        description: 'This channel is now automatically available inside Content Composer.',
      })
      setCredModalPlatform(null)
      setCredValues({})
      fetchAccounts()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Failed to verify ${credModalPlatform.label} credentials`)
    } finally {
      setConnectingCreds(false)
    }
  }

  const disconnect = async (id: string) => {
    setDisconnecting(id)
    try {
      await api.delete(`/social/accounts/${id}`)
      toast.success('Account disconnected')
      fetchAccounts()
    } catch {
      toast.error('Failed to disconnect account')
    } finally {
      setDisconnecting(null)
      setConfirmId(null)
    }
  }

  const confirmAccount = accounts.find((a) => a._id === confirmId)

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Connect Platforms</h1>
          <p className="text-sm text-muted-foreground">
            Universal social &amp; publishing integrations ({effectivePlatforms.length} adapters). Connected channels appear automatically inside Studio Composer.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAccounts} disabled={loading} className="gap-1.5">
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Summary bar */}
      {!loading && (
        <div
          className={cn(
            'rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 transition-colors',
            accounts.length > 0
              ? 'bg-emerald-50/80 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30'
              : 'bg-amber-50/80 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30'
          )}
        >
          <div className="flex items-center gap-3">
            {accounts.length > 0 ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <div>
              <p
                className={cn(
                  'font-semibold text-sm',
                  accounts.length > 0
                    ? 'text-emerald-900 dark:text-emerald-200'
                    : 'text-amber-900 dark:text-amber-200'
                )}
              >
                {accounts.length > 0
                  ? `${accounts.length} account${accounts.length > 1 ? 's' : ''} connected`
                  : 'No platforms connected yet'}
              </p>
              <p className="text-xs text-muted-foreground">
                {accounts.length > 0
                  ? `Active channels: ${accounts.map((a) => getPlatformMeta(a.platform).label).join(', ')}`
                  : 'Connect at least one account across Core Social, Microblog, Community, Visual, or Publishing platforms.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                'text-xs font-medium',
                accounts.length > 0
                  ? 'border-emerald-300 bg-emerald-100/70 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-amber-300 bg-amber-100/70 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
              )}
            >
              {accountQuota
                ? accountQuota.unlimited || accountQuota.limit === null
                  ? `${accounts.length} accounts connected (Custom plan)`
                  : `${accountQuota.used} / ${accountQuota.limit} connected accounts`
                : `${accounts.length} connected across ${effectivePlatforms.length} platforms`}
            </Badge>
            {accountQuota && !accountQuota.unlimited && accountQuota.remaining !== null && accountQuota.remaining <= 0 && (
              <Link to="/dashboard/billing">
                <Button size="sm" variant="default" className="h-7 text-xs">
                  Upgrade Plan for More Accounts
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Account Quota Info */}
      {!loading && accountQuota && !accountQuota.unlimited && accountQuota.limit && (
        <div className="rounded-xl border border-border bg-card p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 flex-1 min-w-[220px]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Workspace Connected Account Capacity</span>
              <span className="text-muted-foreground font-mono">
                {accountQuota.used} / {accountQuota.limit} used ({Math.max(0, accountQuota.remaining ?? 0)} remaining)
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  'h-full transition-all',
                  accountQuota.used >= accountQuota.limit ? 'bg-destructive' : 'bg-primary'
                )}
                style={{ width: `${Math.min(100, Math.round((accountQuota.used / Math.max(1, accountQuota.limit)) * 100))}%` }}
              />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground max-w-md">
            Connect multiple profiles, pages, blogs, or communities across all supported platforms up to your subscription seat allowance.
          </p>
        </div>
      )}

      {/* Category Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={categoryFilter === 'all' ? 'default' : 'outline'}
            className="h-7 text-xs rounded-full"
            onClick={() => setCategoryFilter('all')}
          >
            All ({effectivePlatforms.length})
          </Button>
          <Button
            size="sm"
            variant={categoryFilter === 'connected' ? 'default' : 'outline'}
            className="h-7 text-xs rounded-full"
            onClick={() => setCategoryFilter('connected')}
          >
            Connected ({accounts.length})
          </Button>
          {categories.filter((c) => c !== 'all').map((cat) => (
            <Button
              key={cat}
              size="sm"
              variant={categoryFilter === cat ? 'default' : 'outline'}
              className="h-7 text-xs rounded-full capitalize"
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
          <Input
            placeholder="Filter platforms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 pl-8 text-xs bg-background"
          />
        </div>
      </div>

      {/* Universal Platform Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPlatforms.map((cap) => {
            const platform = normalizePlatformId(cap.platform)
            const meta = getPlatformMeta(platform)
            const style = CORE_STYLE_MAP[platform]
            const platformAccounts = accounts.filter((a) => normalizePlatformId(a.platform) === platform)
            const account = platformAccounts[0]
            const connected = platformAccounts.length > 0
            const quotaExhausted = Boolean(
              accountQuota && !accountQuota.unlimited && accountQuota.remaining !== null && accountQuota.remaining <= 0
            )
            const blockedByAdmin = Boolean(
              !cap.isEnabled || cap.operationalStatus === 'MAINTENANCE' || cap.allowNewConnections === false
            )
            const needsServerKeys = cap.authType === 'oauth2' && cap.configured === false
            const needsApproval = cap.statusCategory === 'awaiting_approval'

            const capabilityBadges: string[] = []
            if (cap.capabilities?.text !== false && (meta.formats.includes('text') || meta.formats.includes('article'))) capabilityBadges.push('Text')
            if (cap.capabilities?.image) capabilityBadges.push('Images')
            if (cap.capabilities?.video) capabilityBadges.push('Videos')
            if (cap.capabilities?.shorts) capabilityBadges.push('Shorts/Reels')
            if (cap.capabilities?.carousel) capabilityBadges.push('Carousel')
            if (cap.capabilities?.articles) capabilityBadges.push('Articles')
            if (cap.capabilities?.documents) capabilityBadges.push('PDF')

            const cardClass = connected
              ? (style?.connectedCard || `${meta.softBgClass} ${meta.borderClass} shadow-sm`)
              : 'bg-card border-border hover:shadow-md hover:border-primary/35 dark:hover:border-primary/45'

            return (
              <Card key={platform} className={cn('relative overflow-hidden border transition-all duration-200 flex flex-col justify-between', cardClass)}>
                {connected && <div className={cn('h-1 w-full', style?.accentBar || 'bg-primary')} />}
                <div>
                  <CardHeader className="pb-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {connected && account?.picture ? (
                          <div className={cn('relative ring-2 ring-offset-2 ring-offset-card rounded-full shrink-0', style?.ringColor || 'ring-primary')}>
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={account.picture} alt={account.platformUsername} />
                              <AvatarFallback className={cn('border', meta.badgeClass)}>
                                <PlatformIcon platform={platform} className={cn('h-4 w-4', meta.accentClass)} />
                              </AvatarFallback>
                            </Avatar>
                            <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 bg-emerald-500 rounded-full border-2 border-card flex items-center justify-center">
                              <CheckCircle2 className="h-2 w-2 text-white" />
                            </div>
                          </div>
                        ) : (
                          <div className={cn('p-2 rounded-xl border shrink-0', meta.badgeClass)}>
                            <PlatformIcon platform={platform} className={cn('h-5 w-5', meta.accentClass)} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <CardTitle className="text-sm font-semibold text-foreground truncate">{cap.label || meta.label}</CardTitle>
                          <p className="text-[11px] text-muted-foreground truncate capitalize">
                            {connected && account
                              ? (account.name || account.platformUsername)
                              : `${cap.category || meta.category || 'social'} · ${cap.authType === 'oauth2' ? 'OAuth 2.0' : (cap.authType || 'API key').replace('_', ' ')}`}
                          </p>
                        </div>
                      </div>

                      {connected ? (
                        <Badge className="gap-1 shrink-0 text-[10px] bg-emerald-500/15 text-emerald-700 border border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/30">
                          <CheckCircle2 className="h-3 w-3" />
                          Connected
                        </Badge>
                      ) : blockedByAdmin ? (
                        <Badge className="gap-1 shrink-0 text-[10px] bg-amber-500/15 text-amber-800 border border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/30">
                          <ShieldAlert className="h-3 w-3" />
                          Paused
                        </Badge>
                      ) : needsApproval ? (
                        <Badge variant="outline" className="shrink-0 text-[10px] border-amber-300 text-amber-700 dark:border-amber-500/40 dark:text-amber-300">
                          Approval Req
                        </Badge>
                      ) : needsServerKeys ? (
                        <Badge variant="outline" className="shrink-0 text-[10px] border-slate-300 text-slate-600 dark:border-slate-600 dark:text-slate-300">
                          <Lock className="h-2.5 w-2.5 mr-1" />
                          Keys Needed
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="shrink-0 text-[10px] border-blue-200 bg-blue-50/70 text-blue-700 dark:border-blue-500/30 dark:bg-blue-950/30 dark:text-blue-300">
                          Ready
                        </Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-2.5">
                    <CardDescription className="text-xs leading-relaxed text-muted-foreground">
                      {cap.approvalNote || meta.description}
                    </CardDescription>

                    {capabilityBadges.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {capabilityBadges.map((label) => (
                          <span
                            key={label}
                            className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted/70 text-muted-foreground border border-border/70"
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    )}

                    {connected && account?.email && (
                      <p className="text-xs text-muted-foreground bg-muted/60 border border-border/60 rounded-md px-2.5 py-1.5 flex items-center gap-1.5 truncate">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{account.email}</span>
                      </p>
                    )}

                    {/* Facebook Connected Pages Section */}
                    {connected && platform === 'facebook' && (
                      <div className="pt-2 space-y-2 border-t border-blue-200/70 dark:border-blue-500/30">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-[#1877F2] dark:text-blue-400" />
                            Pages ({facebookPages.length})
                          </span>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 text-[11px] px-1.5 text-blue-700 hover:text-blue-800 hover:bg-blue-500/10 dark:text-blue-300 dark:hover:text-blue-200 dark:hover:bg-blue-500/20"
                              onClick={() => setShowManualInput(!showManualInput)}
                            >
                              <Plus className="h-3 w-3 mr-0.5" />
                              {showManualInput ? 'Close' : 'Add ID'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 text-[11px] px-2 text-blue-700 hover:text-blue-800 hover:bg-blue-500/10 dark:text-blue-300 dark:hover:text-blue-200 dark:hover:bg-blue-500/20"
                              onClick={() => syncPages()}
                              disabled={syncingFbPages}
                            >
                              <RefreshCw className={cn('h-2.5 w-2.5 mr-1', syncingFbPages && 'animate-spin')} />
                              Sync
                            </Button>
                          </div>
                        </div>

                        {showManualInput && (
                          <div className="flex gap-1.5 items-center pt-0.5">
                            <Input
                              placeholder="Enter Page ID or link..."
                              value={manualPageInput}
                              onChange={(e) => setManualPageInput(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') syncPages(manualPageInput) }}
                              className="h-8 text-xs bg-background border-border"
                            />
                            <Button
                              size="sm"
                              className="h-8 text-xs px-2.5 bg-[#1877F2] hover:bg-blue-700 text-white shrink-0"
                              disabled={syncingFbPages || !manualPageInput.trim()}
                              onClick={() => syncPages(manualPageInput)}
                            >
                              {syncingFbPages ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Add'}
                            </Button>
                          </div>
                        )}

                        {facebookPages.length > 0 && (
                          <div className="space-y-1">
                            {facebookPages.slice(0, 3).map((pg) => (
                              <div key={pg.id} className="text-xs bg-background/90 border border-blue-200/80 dark:border-blue-500/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
                                <span className="font-medium text-foreground truncate">{pg.name}</span>
                                <Badge variant="secondary" className="text-[9px] py-0 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Page</Badge>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {blockedByAdmin && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-200">
                        {cap.maintenanceMessage || 'Temporarily disabled by Super Admin.'}
                      </div>
                    )}
                  </CardContent>
                </div>

                <CardContent className="pt-0">
                  {connected ? (
                    <div className="space-y-2 pt-1">
                      {platformAccounts.length > 1 && (
                        <div className="space-y-1 border-t border-border/60 pt-2">
                          {platformAccounts.map((acc) => (
                            <div key={acc._id} className="flex items-center justify-between gap-2 text-xs rounded-md bg-muted/40 px-2.5 py-1 border border-border/60">
                              <span className="truncate font-medium text-foreground">{acc.name || acc.platformUsername}</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-[11px] text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => setConfirmId(acc._id)}
                                disabled={disconnecting === acc._id}
                              >
                                Disconnect
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 text-xs text-foreground border-border hover:bg-muted"
                          onClick={() => initiateConnect(cap)}
                          disabled={blockedByAdmin || needsServerKeys}
                        >
                          <RefreshCw className="mr-1.5 h-3 w-3" />
                          {quotaExhausted ? 'Reconnect' : 'Reconnect / Add'}
                        </Button>
                        {platformAccounts.length === 1 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-xs text-destructive hover:text-destructive border-destructive/35 hover:bg-destructive/10 dark:border-destructive/45"
                            onClick={() => setConfirmId(account!._id)}
                            disabled={disconnecting === account?._id}
                          >
                            {disconnecting === account?._id
                              ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                              : <Link2Off className="mr-1.5 h-3 w-3" />}
                            Disconnect
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant={needsServerKeys ? 'outline' : 'default'}
                      className="w-full text-xs"
                      disabled={blockedByAdmin || quotaExhausted || needsServerKeys}
                      onClick={() => initiateConnect(cap)}
                    >
                      {cap.authType !== 'oauth2' && cap.connectCredentialsPath ? (
                        <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                      ) : (
                        <Link2 className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      {blockedByAdmin
                        ? 'Temporarily Paused'
                        : quotaExhausted
                          ? 'Account Limit Reached'
                          : needsServerKeys
                            ? 'Admin App Keys Required'
                            : `Connect ${cap.label || meta.label}`}
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Credential / App-Password / API-Key / Bot-Token Connection Modal */}
      <Dialog open={!!credModalPlatform} onOpenChange={() => setCredModalPlatform(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {credModalPlatform && <PlatformIcon platform={credModalPlatform.platform} className="h-5 w-5" />}
              Connect {credModalPlatform?.label}
            </DialogTitle>
            <DialogDescription>
              Credentials are verified live against {credModalPlatform?.label}&apos;s API and encrypted with AES-256-GCM.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {(credModalPlatform?.credentialFields || ['apiKey']).map((field) => {
              const info = CREDENTIAL_FIELD_LABELS[field] || { label: field, placeholder: `Enter ${field}` }
              return (
                <div key={field} className="space-y-1">
                  <Label className="text-xs">{info.label}</Label>
                  <Input
                    type={info.secret ? 'password' : 'text'}
                    placeholder={info.placeholder}
                    value={credValues[field] || ''}
                    onChange={(e) => setCredValues((prev) => ({ ...prev, [field]: e.target.value }))}
                    className="h-9 text-xs"
                  />
                </div>
              )
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCredModalPlatform(null)}>Cancel</Button>
            <Button onClick={submitCredentialsConnect} disabled={connectingCreds}>
              {connectingCreds ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
              Verify &amp; Connect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm disconnect dialog */}
      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect {getPlatformMeta(confirmAccount?.platform).label}?</DialogTitle>
            <DialogDescription>
              {confirmAccount?.name && (
                <span className="block font-medium text-foreground mb-1">{confirmAccount.name}</span>
              )}
              This will remove the connection. Existing scheduled posts may fail to publish until reconnected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => confirmId && disconnect(confirmId)}
              disabled={!!disconnecting}
            >
              {disconnecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Link2Off className="mr-2 h-4 w-4" />}
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
