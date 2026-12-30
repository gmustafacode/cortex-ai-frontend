import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { API_URL } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
} from 'lucide-react'
import { toast } from 'sonner'
import PlatformIcon from '@/components/PlatformIcon'
import { cn } from '@/lib/utils'

interface Account {
  _id: string
  platform: string
  platformUsername: string
  name?: string
  email?: string
  picture?: string
  isActive: boolean
  connectedAt: string
}

interface FacebookPage {
  id: string
  name: string
  category?: string
}

const platformConfig: Record<string, {
  label: string
  iconColor: string
  iconBg: string
  connectedCard: string
  accentBar: string
  ringColor: string
  description: string
}> = {
  facebook: {
    label: 'Facebook',
    iconColor: 'text-[#1877F2] dark:text-blue-400',
    iconBg: 'bg-blue-500/10 border-blue-500/20 dark:bg-blue-500/15 dark:border-blue-400/25',
    connectedCard: 'border-blue-200 bg-gradient-to-br from-blue-50/80 via-card to-card dark:border-blue-500/40 dark:from-blue-950/35 dark:via-card dark:to-card',
    accentBar: 'bg-[#1877F2] dark:bg-blue-400',
    ringColor: 'ring-[#1877F2] dark:ring-blue-400',
    description: 'Publish text, images, videos, Reels & links to your Facebook Pages',
  },
  instagram: {
    label: 'Instagram',
    iconColor: 'text-[#E1306C] dark:text-pink-400',
    iconBg: 'bg-pink-500/10 border-pink-500/20 dark:bg-pink-500/15 dark:border-pink-400/25',
    connectedCard: 'border-pink-200 bg-gradient-to-br from-pink-50/80 via-card to-card dark:border-pink-500/40 dark:from-pink-950/30 dark:via-card dark:to-card',
    accentBar: 'bg-gradient-to-r from-amber-500 via-pink-500 to-purple-600',
    ringColor: 'ring-[#E1306C] dark:ring-pink-400',
    description: 'Share photos, videos, Reels & carousels with your Instagram audience',
  },
  youtube: {
    label: 'YouTube',
    iconColor: 'text-[#FF0000] dark:text-red-400',
    iconBg: 'bg-red-500/10 border-red-500/20 dark:bg-red-500/15 dark:border-red-400/25',
    connectedCard: 'border-red-200 bg-gradient-to-br from-red-50/75 via-card to-card dark:border-red-500/40 dark:from-red-950/30 dark:via-card dark:to-card',
    accentBar: 'bg-[#FF0000] dark:bg-red-500',
    ringColor: 'ring-[#FF0000] dark:ring-red-400',
    description: 'Upload videos & Shorts with resumable uploads, thumbnails & SEO metadata',
  },
  tiktok: {
    label: 'TikTok',
    iconColor: 'text-zinc-900 dark:text-zinc-100',
    iconBg: 'bg-zinc-900/10 border-zinc-400/30 dark:bg-zinc-100/10 dark:border-zinc-500/30',
    connectedCard: 'border-zinc-300 bg-gradient-to-br from-zinc-100/80 via-card to-card dark:border-zinc-500/40 dark:from-zinc-800/45 dark:via-card dark:to-card',
    accentBar: 'bg-gradient-to-r from-cyan-400 via-zinc-900 to-rose-500 dark:from-cyan-400 dark:via-zinc-100 dark:to-rose-500',
    ringColor: 'ring-zinc-700 dark:ring-zinc-300',
    description: 'Publish short-form videos & photo posts with TikTok privacy controls',
  },
  linkedin: {
    label: 'LinkedIn',
    iconColor: 'text-[#0A66C2] dark:text-sky-400',
    iconBg: 'bg-sky-500/10 border-sky-500/20 dark:bg-sky-500/15 dark:border-sky-400/25',
    connectedCard: 'border-sky-200 bg-gradient-to-br from-sky-50/80 via-card to-card dark:border-sky-500/40 dark:from-sky-950/35 dark:via-card dark:to-card',
    accentBar: 'bg-[#0A66C2] dark:bg-sky-400',
    ringColor: 'ring-[#0A66C2] dark:ring-sky-400',
    description: 'Share professional posts, images, videos, PDF documents & articles',
  },
}

const ALL_PLATFORMS = ['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin']

interface AccountQuota {
  used: number
  limit: number | null
  remaining: number | null
  unlimited?: boolean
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
  const [platformCaps, setPlatformCaps] = useState<Record<string, any>>({})
  const [accountQuota, setAccountQuota] = useState<AccountQuota | null>(null)

  useEffect(() => {
    const connected = searchParams.get('connected')
    const name = searchParams.get('name')
    const error = searchParams.get('error')

    if (connected) {
      const platformLabel = platformConfig[connected]?.label || connected
      toast.success(`${platformLabel} connected successfully!`, {
        description: name ? `Account: ${name}` : 'Your account has been linked.',
        duration: 5000,
      })
      setSearchParams({})
      fetchAccounts()
    }

    if (error) {
      toast.error('OAuth Error', {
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
        const list = res.data?.corePlatforms || res.data?.platforms || []
        const capObj: Record<string, any> = {}
        for (const item of list) {
          capObj[item.platform] = item
        }
        setPlatformCaps(capObj)
        if (res.data?.accountQuota) {
          setAccountQuota(res.data.accountQuota)
        }
      })
      .catch(() => { })
    api.get('/social/accounts')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : []
        setAccounts(data)
        const hasFb = data.some((a: Account) => a.platform === 'facebook')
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

  const connect = (platform: string) => {
    const token = localStorage.getItem('token') || ''
    const connectUrl = `${API_URL}/social/${platform}/connect?token=${encodeURIComponent(token)}`
    window.location.href = connectUrl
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
          <p className="text-sm text-muted-foreground">Link your social media accounts securely with encrypted OAuth tokens</p>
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
                  ? `${accounts.length} platform${accounts.length > 1 ? 's' : ''} connected`
                  : 'No platforms connected yet'}
              </p>
              <p className="text-xs text-muted-foreground">
                {accounts.length > 0
                  ? `Active channels: ${accounts.map((a) => platformConfig[a.platform]?.label || a.platform).join(', ')}`
                  : 'Connect at least one social account to start composing and scheduling posts.'}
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
                : `${accounts.length} connected across ${ALL_PLATFORMS.length} platforms`}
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
            You can connect multiple profiles or channels on any of the 5 supported platforms (Facebook, Instagram, YouTube, TikTok, LinkedIn) up to your subscription seat limit.
          </p>
        </div>
      )}

      {/* Core Platform Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ALL_PLATFORMS.map((platform) => {
            const cfg = platformConfig[platform]
            if (!cfg) return null
            const platformAccounts = accounts.filter((a) => a.platform === platform)
            const account = platformAccounts[0]
            const connected = platformAccounts.length > 0
            const quotaExhausted = Boolean(
              accountQuota && !accountQuota.unlimited && accountQuota.remaining !== null && accountQuota.remaining <= 0
            )
            const cap = platformCaps[platform]
            const blockedByAdmin = Boolean(
              cap && (!cap.isEnabled || cap.operationalStatus === 'MAINTENANCE' || cap.allowNewConnections === false)
            )
            const capabilityBadges: string[] = []
            if (cap?.capabilities?.image) capabilityBadges.push('Images')
            if (cap?.capabilities?.video) capabilityBadges.push('Videos')
            if (cap?.capabilities?.shorts) capabilityBadges.push('Shorts/Reels')
            if (cap?.capabilities?.carousel) capabilityBadges.push('Carousel')

            return (
              <Card
                key={platform}
                className={cn(
                  'relative overflow-hidden border transition-all duration-200',
                  connected
                    ? `${cfg.connectedCard} shadow-sm`
                    : 'bg-card border-border hover:shadow-md hover:border-primary/35 dark:hover:border-primary/45'
                )}
              >
                {connected && <div className={cn('h-1 w-full', cfg.accentBar)} />}
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {connected && account?.picture ? (
                        <div className={cn('relative ring-2 ring-offset-2 ring-offset-card rounded-full shrink-0', cfg.ringColor)}>
                          <Avatar className="h-11 w-11">
                            <AvatarImage src={account.picture} alt={account.platformUsername} />
                            <AvatarFallback className={cn('border', cfg.iconBg)}>
                              <PlatformIcon platform={platform} className={cn('h-5 w-5', cfg.iconColor)} />
                            </AvatarFallback>
                          </Avatar>
                          <div className="absolute -bottom-0.5 -right-0.5 h-4 w-4 bg-emerald-500 rounded-full border-2 border-card flex items-center justify-center">
                            <CheckCircle2 className="h-2.5 w-2.5 text-white" />
                          </div>
                        </div>
                      ) : (
                        <div className={cn('p-2.5 rounded-xl border shrink-0 transition-colors', cfg.iconBg)}>
                          <PlatformIcon platform={platform} className={cn('h-5 w-5', cfg.iconColor)} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <CardTitle className="text-base text-foreground truncate">{cfg.label}</CardTitle>
                        {connected && account ? (
                          <p className="text-xs text-muted-foreground font-medium truncate">
                            {account.name || account.platformUsername}
                          </p>
                        ) : (
                          <p className="text-[11px] text-muted-foreground/80">
                            {cap?.configured === false ? 'OAuth keys missing in server .env' : 'Ready to connect via OAuth'}
                          </p>
                        )}
                      </div>
                    </div>
                    {connected ? (
                      <Badge className="gap-1 shrink-0 bg-emerald-500/15 text-emerald-700 border border-emerald-500/30 hover:bg-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/30">
                        <CheckCircle2 className="h-3 w-3" />
                        Connected
                      </Badge>
                    ) : blockedByAdmin ? (
                      <Badge className="gap-1 shrink-0 bg-amber-500/15 text-amber-800 border border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/30">
                        <ShieldAlert className="h-3 w-3" />
                        Paused
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0 text-muted-foreground border-border bg-muted/40">
                        Not connected
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <CardDescription className="text-xs leading-relaxed text-muted-foreground">
                    {cfg.description}
                  </CardDescription>

                  {capabilityBadges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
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
                            {showManualInput ? 'Close' : 'Add by ID'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-[11px] px-2 text-blue-700 hover:text-blue-800 hover:bg-blue-500/10 dark:text-blue-300 dark:hover:text-blue-200 dark:hover:bg-blue-500/20"
                            onClick={() => syncPages()}
                            disabled={syncingFbPages}
                          >
                            <RefreshCw className={cn('h-2.5 w-2.5 mr-1', syncingFbPages && 'animate-spin')} />
                            Sync Pages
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
                            {syncingFbPages ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Connect'}
                          </Button>
                        </div>
                      )}

                      {facebookPages.length > 0 ? (
                        <div className="space-y-1.5">
                          {facebookPages.map((pg) => (
                            <div
                              key={pg.id}
                              className="text-xs bg-background/90 border border-blue-200/80 dark:border-blue-500/30 rounded-lg p-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-foreground truncate">{pg.name}</p>
                                <p className="text-[10px] text-muted-foreground truncate">
                                  ID: {pg.id} {pg.category ? `• ${pg.category}` : ''}
                                </p>
                              </div>
                              <Badge
                                variant="secondary"
                                className="text-[10px] py-0 px-2 bg-emerald-500/15 text-emerald-700 border border-emerald-500/30 dark:text-emerald-300 shrink-0"
                              >
                                Active Page
                              </Badge>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[11px] text-muted-foreground bg-background/80 border border-blue-200/80 dark:border-blue-500/30 rounded-lg p-2.5 space-y-2">
                          <p>No Facebook Pages found for this profile.</p>
                          <p className="text-[10px] text-muted-foreground/85">
                            Meta requires a Facebook Page to publish. If managed in Business Suite, click &ldquo;Add by ID&rdquo; above.
                          </p>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-[11px] w-full border-blue-300 text-blue-700 hover:bg-blue-500/10 dark:border-blue-500/40 dark:text-blue-300"
                            onClick={() => syncPages()}
                            disabled={syncingFbPages}
                          >
                            <RefreshCw className={cn('h-3 w-3 mr-1', syncingFbPages && 'animate-spin')} />
                            Check for New Pages
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {blockedByAdmin && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-200 space-y-0.5">
                      <p className="font-semibold">
                        {cap.isEnabled === false
                          ? 'Platform Deactivated'
                          : cap.operationalStatus === 'MAINTENANCE'
                            ? 'Maintenance Mode'
                            : 'New Connections Paused'}
                      </p>
                      <p className="opacity-90">
                        {cap.maintenanceMessage || 'Temporarily disabled by administrator. Existing accounts remain preserved.'}
                      </p>
                    </div>
                  )}

                  {connected ? (
                    <div className="space-y-2 pt-1">
                      {platformAccounts.length > 1 && (
                        <div className="space-y-1.5 border-t border-border/60 pt-2">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            Connected Accounts ({platformAccounts.length})
                          </p>
                          {platformAccounts.map((acc) => (
                            <div key={acc._id} className="flex items-center justify-between gap-2 text-xs rounded-md bg-muted/40 px-2.5 py-1.5 border border-border/60">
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
                          className="flex-1 text-foreground border-border hover:bg-muted"
                          onClick={() => connect(platform)}
                          disabled={blockedByAdmin}
                          title={quotaExhausted ? 'You can reconnect existing accounts or upgrade to add new accounts' : undefined}
                        >
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                          {quotaExhausted ? 'Reconnect Account' : 'Reconnect / Add'}
                        </Button>
                        {platformAccounts.length === 1 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-destructive hover:text-destructive border-destructive/35 hover:bg-destructive/10 dark:border-destructive/45"
                            onClick={() => setConfirmId(account!._id)}
                            disabled={disconnecting === account?._id}
                          >
                            {disconnecting === account?._id
                              ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              : <Link2Off className="mr-1.5 h-3.5 w-3.5" />}
                            Disconnect
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full mt-1"
                      disabled={blockedByAdmin || quotaExhausted}
                      onClick={() => connect(platform)}
                    >
                      <Link2 className="mr-2 h-4 w-4" />
                      {blockedByAdmin
                        ? `${cfg.label} Temporarily Paused`
                        : quotaExhausted
                          ? 'Connected Account Limit Reached — Upgrade Plan'
                          : `Connect ${cfg.label}`}
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Confirm disconnect dialog */}
      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect {platformConfig[confirmAccount?.platform || '']?.label || 'Account'}?</DialogTitle>
            <DialogDescription>
              {confirmAccount?.name && (
                <span className="block font-medium text-foreground mb-1">{confirmAccount.name}</span>
              )}
              This will remove the connection. Existing scheduled posts may fail to publish.
              You can reconnect at any time.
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
