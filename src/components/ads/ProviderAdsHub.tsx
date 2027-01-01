import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertTriangle, BarChart3, Loader2, Megaphone, Plus, RefreshCw, ShieldAlert, Target, Users } from 'lucide-react'
import { toast } from 'sonner'

export interface ProviderAdsHubConfig {
  providerKey: 'x_ads' | 'pinterest_ads' | 'snapchat_ads' | 'microsoft_ads' | 'reddit_ads'
  apiBase: string
  title: string
  subtitle: string
  vettingTitle: string
  audiencesEndpoint: string
  audiencesKey: string
  supportsAudienceCreate?: boolean
  pixelsEndpoint: string
  pixelsKey: string
  supportsUetCreate?: boolean
  extraEndpoint?: string
  extraKey?: string
  extraLabel?: string
  supportsSubredditSearch?: boolean
}

export function ProviderAdsHub({ config }: { config: ProviderAdsHubConfig }) {
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [capabilities, setCapabilities] = useState<any>(null)
  const [rows, setRows] = useState<any[]>([])
  const [audiences, setAudiences] = useState<any[]>([])
  const [pixels, setPixels] = useState<any[]>([])
  const [extras, setExtras] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [apiNotice, setApiNotice] = useState<string | null>(null)
  const [newAudName, setNewAudName] = useState('')
  const [creatingAud, setCreatingAud] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [subQuery, setSubQuery] = useState('')

  const loadBase = async () => {
    setLoading(true)
    try {
      const [capRes, accRes] = await Promise.all([
        api.get(`${config.apiBase}/capabilities`),
        api.get(`/ads/accounts?provider=${config.providerKey}`),
      ])
      setCapabilities(capRes.data)
      const list = accRes.data?.accounts || []
      setAccounts(list)
      if (list.length > 0 && !selectedAccountId) setSelectedAccountId(list[0]._id)
    } catch {
      toast.error(`Failed to load ${config.title}`)
    } finally {
      setLoading(false)
    }
  }

  const syncData = async (accId: string) => {
    if (!accId) return
    setApiNotice(null)
    const requests: Promise<any>[] = [
      config.providerKey === 'microsoft_ads'
        ? api.get(`${config.apiBase}/campaigns?accountId=${accId}`)
        : api.get(`${config.apiBase}/insights?accountId=${accId}`),
      api.get(`${config.apiBase}/${config.audiencesEndpoint}?accountId=${accId}`),
      api.get(`${config.apiBase}/${config.pixelsEndpoint}?accountId=${accId}`),
    ]
    if (config.extraEndpoint) {
      requests.push(api.get(`${config.apiBase}/${config.extraEndpoint}?accountId=${accId}`))
    }

    const [insRes, audRes, pxRes, exRes] = await Promise.allSettled(requests)
    if (insRes.status === 'fulfilled') {
      setRows(insRes.value.data?.rows || insRes.value.data?.campaigns || [])
    } else {
      setApiNotice((insRes as any).reason?.response?.data?.message || `${config.title} API notice`)
    }
    if (audRes.status === 'fulfilled') setAudiences(audRes.value.data?.[config.audiencesKey] || [])
    if (pxRes.status === 'fulfilled') setPixels(pxRes.value.data?.[config.pixelsKey] || [])
    if (exRes && exRes.status === 'fulfilled' && config.extraKey) setExtras(exRes.value.data?.[config.extraKey] || [])
  }

  useEffect(() => {
    loadBase()
  }, [config.providerKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedAccountId) syncData(selectedAccountId)
  }, [selectedAccountId, config.providerKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const createAudience = async () => {
    if (!selectedAccountId || !newAudName.trim()) return
    setCreatingAud(true)
    try {
      await api.post(`${config.apiBase}/${config.audiencesEndpoint}`, { accountId: selectedAccountId, name: newAudName.trim() })
      toast.success('Audience created on provider')
      setNewAudName('')
      syncData(selectedAccountId)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create audience')
    } finally {
      setCreatingAud(false)
    }
  }

  const createUetTag = async () => {
    if (!selectedAccountId || !newTagName.trim()) return
    try {
      await api.post(`${config.apiBase}/uet-tags`, { accountId: selectedAccountId, name: newTagName.trim() })
      toast.success('Microsoft UET Tag created')
      setNewTagName('')
      syncData(selectedAccountId)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create UET tag')
    }
  }

  const searchSubreddits = async () => {
    if (!selectedAccountId || !subQuery.trim()) return
    try {
      const r = await api.get(`${config.apiBase}/subreddits?accountId=${selectedAccountId}&q=${encodeURIComponent(subQuery.trim())}`)
      setExtras(r.data?.subreddits || [])
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Subreddit search failed')
    }
  }

  const selectedAccount = accounts.find((a) => a._id === selectedAccountId)

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-foreground">
            <Megaphone className="h-6 w-6 text-primary" /> {config.title} ({capabilities?.apiVersion || 'API'})
          </h1>
          <p className="text-sm text-muted-foreground">{config.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild className="text-xs">
            <Link to="/dashboard/ads/accounts">Connect Account</Link>
          </Button>
          <Button size="sm" asChild className="gap-1 text-xs">
            <Link to="/dashboard/ads/campaigns/new"><Plus className="h-3.5 w-3.5" /> Create Campaign</Link>
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-amber-400/50 bg-amber-500/10 p-3.5 text-xs space-y-1">
        <p className="font-semibold flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {config.vettingTitle}
        </p>
        <p className="text-muted-foreground">{capabilities?.policyNote || 'Requires official developer app credentials and approved Ad Account access.'}</p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3 text-xs">
            <ShieldAlert className="h-8 w-8 mx-auto text-amber-600 dark:text-amber-400" />
            <p className="font-semibold text-sm">No {config.title} Account Connected</p>
            <p className="text-muted-foreground max-w-md mx-auto">
              Authorize {config.title} in Ad Accounts once credentials are set in `.env` or Super Admin Ads Governance.
            </p>
            <Button size="sm" asChild><Link to="/dashboard/ads/accounts">Open Ad Accounts</Link></Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
              <SelectTrigger className="w-72 h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a._id} value={a._id}>{a.accountName} ({a.externalAccountId})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={() => syncData(selectedAccountId)} className="h-9 text-xs gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
            </Button>
          </div>

          {apiNotice && (
            <div className="rounded border border-amber-400/50 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">{apiNotice}</div>
          )}

          <Tabs defaultValue="analytics" className="space-y-4">
            <TabsList>
              <TabsTrigger value="analytics"><BarChart3 className="h-3.5 w-3.5 mr-1" /> {config.providerKey === 'microsoft_ads' ? `Campaigns (${rows.length})` : `Insights (${rows.length})`}</TabsTrigger>
              <TabsTrigger value="audiences"><Users className="h-3.5 w-3.5 mr-1" /> Audiences ({audiences.length})</TabsTrigger>
              <TabsTrigger value="pixels"><Target className="h-3.5 w-3.5 mr-1" /> Tracking & Pixels ({pixels.length})</TabsTrigger>
              {(config.extraLabel || config.supportsSubredditSearch) && (
                <TabsTrigger value="extra">{config.extraLabel || 'Targeting Discovery'}</TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="analytics">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{config.title} Performance ({selectedAccount?.currency || 'USD'})</CardTitle>
                  <CardDescription className="text-xs">External Account ID: {selectedAccount?.externalAccountId}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {rows.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center">No rows returned from provider API.</p>
                  ) : (
                    rows.map((r, i) => (
                      <div key={r.entityId || r.Id || r.campaignId || i} className="border rounded p-3 flex flex-wrap justify-between gap-2">
                        <span className="font-mono font-semibold">{r.Name || r.entityId || r.campaignId || `Row ${i + 1}`}</span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {r.Status ? `Status: ${r.Status} · Budget: ${r.DailyBudget ?? '-'}` : `Spend: ${Number(r.spend || 0).toFixed(2)} · Impr: ${r.impressions ?? 0} · Clicks: ${r.clicks ?? 0} · Conv: ${r.conversions ?? 0}`}
                        </span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="audiences">
              <Card>
                <CardHeader><CardTitle className="text-base">Provider Audiences ({audiences.length})</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {config.supportsAudienceCreate && (
                    <div className="flex gap-2 items-end max-w-md">
                      <div className="flex-1 space-y-1">
                        <Label className="text-xs">New Audience Name</Label>
                        <Input value={newAudName} onChange={(e) => setNewAudName(e.target.value)} className="h-8 text-xs" placeholder="Retargeting list" />
                      </div>
                      <Button size="sm" onClick={createAudience} disabled={creatingAud} className="h-8 text-xs">Create</Button>
                    </div>
                  )}
                  {audiences.length === 0 ? (
                    <p className="text-muted-foreground py-6 text-center">No audiences returned by provider.</p>
                  ) : (
                    audiences.map((a, idx) => (
                      <div key={a.id || a.Id || idx} className="border rounded p-2.5 flex justify-between">
                        <span className="font-medium">{a.name || a.Name || a.id}</span>
                        <span className="font-mono text-muted-foreground">{a.id || a.Id}</span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="pixels">
              <Card>
                <CardHeader><CardTitle className="text-base">Conversion Pixels & Tags ({pixels.length})</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {config.supportsUetCreate && (
                    <div className="flex gap-2 items-end max-w-md">
                      <div className="flex-1 space-y-1">
                        <Label className="text-xs">New UET Tag Name</Label>
                        <Input value={newTagName} onChange={(e) => setNewTagName(e.target.value)} className="h-8 text-xs" placeholder="Checkout UET Tag" />
                      </div>
                      <Button size="sm" onClick={createUetTag} className="h-8 text-xs">Create UET Tag</Button>
                    </div>
                  )}
                  {pixels.length === 0 ? (
                    <p className="text-muted-foreground py-6 text-center">No conversion tags/pixels synced from provider.</p>
                  ) : (
                    pixels.map((p, idx) => (
                      <div key={p.id || p.Id || idx} className="border rounded p-2.5 flex justify-between">
                        <span className="font-medium">{p.name || p.Name || p.type || `Tag ${idx + 1}`}</span>
                        <span className="font-mono text-muted-foreground">{p.id || p.Id}</span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {(config.extraLabel || config.supportsSubredditSearch) && (
              <TabsContent value="extra">
                <Card>
                  <CardHeader><CardTitle className="text-base">{config.extraLabel || 'Community Targeting'}</CardTitle></CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {config.supportsSubredditSearch && (
                      <div className="flex gap-2 max-w-md">
                        <Input value={subQuery} onChange={(e) => setSubQuery(e.target.value)} placeholder="Search subreddits (e.g. saas, startups)" className="h-8 text-xs" />
                        <Button size="sm" onClick={searchSubreddits} className="h-8 text-xs">Search</Button>
                      </div>
                    )}
                    {extras.length === 0 ? (
                      <p className="text-muted-foreground py-6 text-center">No items loaded.</p>
                    ) : (
                      extras.map((ex, i) => (
                        <div key={ex.id || i} className="border rounded p-2.5 flex justify-between">
                          <span>{ex.title || ex.name || ex.description || ex.id}</span>
                          <span className="font-mono text-muted-foreground">{ex.subscribers ? `${ex.subscribers} members` : ex.id}</span>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>
        </>
      )}
    </div>
  )
}
