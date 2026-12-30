import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  WalletCards,
  RefreshCw,
  Link2,
  Link2Off,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Loader2,
  KeyRound,
  Info,
} from 'lucide-react'
import { toast } from 'sonner'

export default function AdAccounts() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [providers, setProviders] = useState<any[]>([])
  const [connections, setConnections] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshingId, setRefreshingId] = useState<string | null>(null)
  const [disconnectTarget, setDisconnectTarget] = useState<any>(null)
  const [disconnecting, setDisconnecting] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [provRes, accRes] = await Promise.all([
        api.get('/ads/providers'),
        api.get('/ads/accounts'),
      ])
      setProviders(provRes.data?.providers || [])
      setConnections(accRes.data?.connections || [])
      setAccounts(accRes.data?.accounts || [])
    } catch {
      toast.error('Failed to load advertising providers and accounts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const connected = searchParams.get('connected')
    const count = searchParams.get('accounts')
    const error = searchParams.get('error')
    if (connected) {
      toast.success(`Connected ${connected} — synced ${count || 0} ad account(s)`)
      setSearchParams({})
    }
    if (error) {
      toast.error(decodeURIComponent(error))
      setSearchParams({})
    }
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const initiateOAuth = async (providerKey: string) => {
    try {
      const res = await api.get(`/ads/oauth/${providerKey}/connect?mode=json`)
      if (res.data?.authUrl) {
        window.location.href = res.data.authUrl
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Unable to start ${providerKey} OAuth connection`)
    }
  }

  const refreshConnection = async (connectionId: string) => {
    setRefreshingId(connectionId)
    try {
      const res = await api.post(`/ads/connections/${connectionId}/refresh`)
      toast.success(`Connection healthy (${res.data?.syncedAccounts ?? 0} account(s) synced)`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Health check / refresh failed')
      load()
    } finally {
      setRefreshingId(null)
    }
  }

  const toggleAccountSelection = async (account: any) => {
    try {
      await api.patch(`/ads/accounts/${account._id}/select`, {
        isSelected: !account.isSelected,
      })
      toast.success(account.isSelected ? 'Account deselected from campaign creation' : 'Account activated for campaigns')
      load()
    } catch {
      toast.error('Failed to update ad account selection')
    }
  }

  const confirmDisconnect = async () => {
    if (!disconnectTarget) return
    setDisconnecting(true)
    try {
      await api.delete(`/ads/connections/${disconnectTarget._id}`)
      toast.success('Advertising connection disconnected and tokens cleared')
      setDisconnectTarget(null)
      load()
    } catch {
      toast.error('Failed to disconnect advertising account')
    } finally {
      setDisconnecting(false)
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <WalletCards className="h-6 w-6 text-primary" /> Advertising Accounts
          </h1>
          <p className="text-sm text-muted-foreground">
            Connect authorized advertising accounts independently across Meta, Google & YouTube Ads, TikTok, LinkedIn, X, Pinterest, Snapchat, Microsoft, and Reddit.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
            <Link to="/dashboard/platform-access">
              <KeyRound className="h-3.5 w-3.5" /> Request Platform Access
            </Link>
          </Button>
          <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1.5 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-blue-300/70 bg-blue-50/50 dark:bg-blue-950/20 p-3.5 text-xs flex items-start gap-2">
        <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-blue-900 dark:text-blue-300">Strict Separation from Organic Social Accounts</p>
          <p className="text-muted-foreground">
            Advertising accounts use dedicated Marketing & Ads API scopes (`ads_management`, Google `adwords`, TikTok Marketing API, LinkedIn `rw_ads`) isolated from your organic social tokens. YouTube advertising uses the Google Ads API provider rather than organic YouTube Data API v3.
          </p>
        </div>
      </div>

      {/* Connected Authorizations Health */}
      {connections.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-semibold">Connected Ad Authorizations ({connections.length})</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {connections.map((conn) => (
              <Card key={conn._id}>
                <CardContent className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">{conn.externalUserName || conn.externalUserId}</p>
                      <p className="text-muted-foreground">
                        Provider: <span className="font-mono">{conn.provider}</span> · ID: {conn.externalUserId}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={conn.connectionHealth === 'healthy' ? 'default' : 'destructive'}>
                        {conn.connectionHealth}
                      </Badge>
                      <Badge variant="outline">{conn.status}</Badge>
                    </div>
                  </div>

                  {conn.grantedScopes?.length > 0 && (
                    <div className="text-[11px] text-muted-foreground">
                      <strong>Granted Scopes:</strong> {conn.grantedScopes.join(', ')}
                    </div>
                  )}
                  {conn.missingScopes?.length > 0 && (
                    <div className="text-[11px] text-amber-700 flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Missing scopes: {conn.missingScopes.join(', ')}</span>
                    </div>
                  )}
                  {conn.lastError && (
                    <div className="text-[11px] text-destructive bg-destructive/10 rounded p-2">{conn.lastError}</div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1"
                      disabled={refreshingId === conn._id}
                      onClick={() => refreshConnection(conn._id)}
                    >
                      {refreshingId === conn._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                      Sync & Health Check
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => initiateOAuth(conn.provider)}>
                      <Link2 className="h-3 w-3" /> Reconnect OAuth
                    </Button>
                    {conn.status !== 'disconnected' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-destructive gap-1"
                        onClick={() => setDisconnectTarget(conn)}
                      >
                        <Link2Off className="h-3 w-3" /> Disconnect
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Discovered Authorized Ad Accounts */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold">Authorized Ad Accounts ({accounts.length})</h2>
        {accounts.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-xs text-muted-foreground">
              No authorized advertising accounts synced yet. Connect a configured provider below to select active ad accounts for campaigns.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {accounts.map((acc) => (
              <Card key={acc._id} className={acc.isSelected && acc.status === 'active' ? 'border-primary/40' : 'opacity-80'}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-sm flex items-center gap-2">
                        {acc.accountName}
                        {acc.isSandboxOrTest && <Badge variant="secondary" className="text-[10px]">Test / Sandbox</Badge>}
                      </CardTitle>
                      <CardDescription className="text-[11px] font-mono">
                        {acc.provider} · {acc.externalAccountId} · {acc.currency} · {acc.timezone}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={Boolean(acc.isSelected)}
                        disabled={acc.status === 'disconnected'}
                        onCheckedChange={() => toggleAccountSelection(acc)}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant={acc.status === 'active' ? 'default' : 'destructive'} className="text-[10px]">
                      Account: {acc.status}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      Auth: {acc.connectionHealth}
                    </Badge>
                    {acc.isSelected && acc.status === 'active' && (
                      <Badge className="bg-emerald-600 text-[10px] gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Active for Campaigns
                      </Badge>
                    )}
                  </div>

                  {acc.restrictions?.length > 0 && (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded p-2">
                      {acc.restrictions.join(' | ')}
                    </div>
                  )}

                  {/* Discovered Provider Assets Summary */}
                  <div className="text-[11px] text-muted-foreground space-y-0.5 pt-1">
                    {acc.assets?.facebookPages?.length > 0 && <p>Pages: {acc.assets.facebookPages.length}</p>}
                    {acc.assets?.instagramAccounts?.length > 0 && <p>Instagram Actors: {acc.assets.instagramAccounts.length}</p>}
                    {acc.assets?.youtubeChannels?.length > 0 && <p>Linked YouTube Channels: {acc.assets.youtubeChannels.length}</p>}
                    {acc.assets?.conversionActions?.length > 0 && <p>Conversion Actions: {acc.assets.conversionActions.length}</p>}
                    {acc.assets?.pixels?.length > 0 && <p>Pixels / Tags: {acc.assets.pixels.length}</p>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* All Supported Advertising Providers Directory */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold">Supported Advertising Networks ({providers.length})</h2>
        {loading ? (
          <div className="py-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((p) => {
              const pausedByAdmin = !p.isEnabled || p.operationalStatus === 'MAINTENANCE' || !p.allowNewConnections
              return (
                <Card key={p.key} className="flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-sm">{p.label}</CardTitle>
                        <CardDescription className="text-[11px]">
                          {p.company} · API {p.apiVersion}
                        </CardDescription>
                      </div>
                      {pausedByAdmin ? (
                        <Badge variant="destructive" className="text-[10px]">Paused by Admin</Badge>
                      ) : p.configured ? (
                        <Badge variant="default" className="text-[10px]">OAuth Ready</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">Needs API Keys</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-[11px] text-muted-foreground">{p.approvalRequirements}</p>
                      {pausedByAdmin && p.maintenanceMessage && (
                        <div className="rounded bg-destructive/10 text-destructive p-2 text-[11px] flex gap-1.5">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          <span>{p.maintenanceMessage}</span>
                        </div>
                      )}
                      {!p.configured && (
                        <div className="rounded bg-muted p-2 text-[10px] font-mono text-muted-foreground">
                          Required env: {p.envVars.join(', ')}
                        </div>
                      )}
                    </div>

                    <Button
                      size="sm"
                      className="w-full h-8 text-xs gap-1.5 mt-2"
                      disabled={pausedByAdmin || !p.configured}
                      onClick={() => initiateOAuth(p.key)}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      {pausedByAdmin ? 'Temporarily Disabled' : p.configured ? `Connect ${p.company} Ads` : 'Credentials Required'}
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Disconnect Confirmation */}
      <Dialog open={Boolean(disconnectTarget)} onOpenChange={(o) => !o && setDisconnectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect Advertising Authorization?</DialogTitle>
            <DialogDescription>
              This revokes stored encrypted OAuth tokens for {disconnectTarget?.externalUserName || disconnectTarget?.provider} and marks its ad accounts disconnected while preserving campaign history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisconnectTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDisconnect} disabled={disconnecting}>
              {disconnecting && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Disconnect & Clear Tokens
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
