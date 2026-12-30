import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Facebook,
  RefreshCw,
  ShieldAlert,
  BarChart3,
  Users,
  ShoppingBag,
  FileSpreadsheet,
  Activity,
  Plus,
  Loader2,
  Info,
} from 'lucide-react'
import { toast } from 'sonner'

export default function MetaAdsHub() {
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [loading, setLoading] = useState(true)

  const [diagnostics, setDiagnostics] = useState<any>(null)
  const [insights, setInsights] = useState<any[]>([])
  const [breakdown, setBreakdown] = useState('none')
  const [audiences, setAudiences] = useState<any[]>([])
  const [catalogs, setCatalogs] = useState<any[]>([])
  const [leadForms, setLeadForms] = useState<any[]>([])
  const [apiNotice, setApiNotice] = useState<string | null>(null)

  const [newAudName, setNewAudName] = useState('')
  const [capiPixelId, setCapiPixelId] = useState('')
  const [capiTestCode, setCapiTestCode] = useState('')
  const [sendingCapi, setSendingCapi] = useState(false)

  const loadAccounts = async () => {
    setLoading(true)
    try {
      const res = await api.get('/ads/accounts?provider=meta_ads')
      const list = res.data?.accounts || []
      setAccounts(list)
      if (list.length > 0 && !selectedAccountId) {
        setSelectedAccountId(list[0]._id)
        setCapiPixelId(list[0].assets?.pixels?.[0]?.id || '')
      }
    } catch {
      toast.error('Failed to load Meta Ads accounts')
    } finally {
      setLoading(false)
    }
  }

  const syncMetaResources = async (accId: string) => {
    if (!accId) return
    setApiNotice(null)
    try {
      const bParam = breakdown !== 'none' ? `&breakdowns=${breakdown}` : ''
      const [diagRes, insRes, audRes, catRes, leadRes] = await Promise.allSettled([
        api.get(`/ads/meta/diagnostics?accountId=${accId}`),
        api.get(`/ads/meta/insights?accountId=${accId}${bParam}`),
        api.get(`/ads/meta/audiences?accountId=${accId}`),
        api.get(`/ads/meta/catalogs?accountId=${accId}`),
        api.get(`/ads/meta/lead-forms?accountId=${accId}`),
      ])

      if (diagRes.status === 'fulfilled') setDiagnostics(diagRes.value.data?.diagnostics)
      else setApiNotice((diagRes as any).reason?.response?.data?.message || 'Meta diagnostics unavailable')

      if (insRes.status === 'fulfilled') setInsights(insRes.value.data?.insights || [])
      if (audRes.status === 'fulfilled') setAudiences(audRes.value.data?.audiences || [])
      if (catRes.status === 'fulfilled') setCatalogs(catRes.value.data?.catalogs || [])
      if (leadRes.status === 'fulfilled') setLeadForms(leadRes.value.data?.forms || [])
    } catch {
      // handled per promise
    }
  }

  useEffect(() => {
    loadAccounts()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedAccountId) syncMetaResources(selectedAccountId)
  }, [selectedAccountId, breakdown]) // eslint-disable-line react-hooks/exhaustive-deps

  const createAudience = async () => {
    if (!selectedAccountId || !newAudName.trim()) return toast.error('Audience name required')
    try {
      await api.post('/ads/meta/audiences', { accountId: selectedAccountId, name: newAudName.trim() })
      toast.success('Custom audience created on Meta')
      setNewAudName('')
      syncMetaResources(selectedAccountId)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create custom audience')
    }
  }

  const sendTestCapiEvent = async () => {
    if (!selectedAccountId || !capiPixelId.trim()) return toast.error('Pixel ID is required')
    setSendingCapi(true)
    try {
      const res = await api.post('/ads/meta/capi/events', {
        accountId: selectedAccountId,
        pixelId: capiPixelId.trim(),
        testEventCode: capiTestCode.trim() || undefined,
        events: [
          {
            event_name: 'PageView',
            event_time: Math.floor(Date.now() / 1000),
            action_source: 'website',
            user_data: { client_user_agent: navigator.userAgent },
          },
        ],
      })
      toast.success(`Meta CAPI delivered (${res.data?.response?.events_received || 1} event received)`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Meta Conversions API call failed')
    } finally {
      setSendingCapi(false)
    }
  }

  const selectedAccount = accounts.find((a) => a._id === selectedAccountId)

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Facebook className="h-6 w-6 text-blue-600" /> Meta Ads Manager Hub
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage Facebook, Instagram, Messenger, Click-to-WhatsApp, and eligible Threads placements via Meta Marketing API v22.0.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild className="text-xs">
            <Link to="/dashboard/ads/accounts">Connect Meta Account</Link>
          </Button>
          <Button size="sm" asChild className="gap-1 text-xs">
            <Link to="/dashboard/ads/campaigns/new"><Plus className="h-3.5 w-3.5" /> New Meta Campaign</Link>
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-blue-300/70 bg-blue-50/50 dark:bg-blue-950/20 p-3 text-xs flex gap-2">
        <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <p className="text-muted-foreground">
          WhatsApp Business Cloud messaging and Threads organic publishing are strictly separated from Meta Marketing API paid advertising (`ads_management` / `ads_read`).
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3 text-xs">
            <ShieldAlert className="h-8 w-8 mx-auto text-amber-600" />
            <p className="font-semibold text-sm">No Meta Ad Account Connected</p>
            <p className="text-muted-foreground max-w-md mx-auto">
              Authorize a Meta Marketing API Ad Account in Ad Accounts to view live insights, Pixels/CAPI, Custom & Lookalike Audiences, Catalogs, and Lead Forms.
            </p>
            <Button size="sm" asChild><Link to="/dashboard/ads/accounts">Go to Ad Accounts</Link></Button>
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
            <Button size="sm" variant="outline" onClick={() => syncMetaResources(selectedAccountId)} className="h-9 text-xs gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Sync Meta Assets
            </Button>
          </div>

          {apiNotice && (
            <div className="rounded border border-amber-300 bg-amber-50/40 p-3 text-xs text-amber-800">{apiNotice}</div>
          )}

          <Tabs defaultValue="insights" className="space-y-4">
            <TabsList className="flex flex-wrap h-auto gap-1">
              <TabsTrigger value="insights"><BarChart3 className="h-3.5 w-3.5 mr-1" /> Insights & Breakdowns</TabsTrigger>
              <TabsTrigger value="audiences"><Users className="h-3.5 w-3.5 mr-1" /> Audiences ({audiences.length})</TabsTrigger>
              <TabsTrigger value="pixel-capi"><Activity className="h-3.5 w-3.5 mr-1" /> Pixel & Conversions API</TabsTrigger>
              <TabsTrigger value="catalogs"><ShoppingBag className="h-3.5 w-3.5 mr-1" /> Catalogs ({catalogs.length})</TabsTrigger>
              <TabsTrigger value="leads"><FileSpreadsheet className="h-3.5 w-3.5 mr-1" /> Lead Forms ({leadForms.length})</TabsTrigger>
              <TabsTrigger value="diagnostics">Account Diagnostics</TabsTrigger>
            </TabsList>

            <TabsContent value="insights">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-base">Meta Ads Insights (Real Provider Data)</CardTitle>
                    <CardDescription className="text-xs">Currency: {selectedAccount?.currency} · Timezone: {selectedAccount?.timezone}</CardDescription>
                  </div>
                  <Select value={breakdown} onValueChange={setBreakdown}>
                    <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Breakdown</SelectItem>
                      <SelectItem value="publisher_platform">Placement Platform</SelectItem>
                      <SelectItem value="age">Age</SelectItem>
                      <SelectItem value="gender">Gender</SelectItem>
                      <SelectItem value="country">Country</SelectItem>
                    </SelectContent>
                  </Select>
                </CardHeader>
                <CardContent className="text-xs">
                  {insights.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center">No campaign insights returned by Meta Marketing API for this date window.</p>
                  ) : (
                    <div className="space-y-2">
                      {insights.map((row, i) => (
                        <div key={i} className="border rounded p-2.5 flex flex-wrap justify-between gap-2">
                          <span className="font-semibold">{row.campaign_name || row.campaign_id}</span>
                          <span>Spend: {row.spend} · Impr: {row.impressions} · Clicks: {row.clicks} · CTR: {row.ctr}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="audiences">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Custom & Lookalike Audiences</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="flex gap-2">
                    <Input placeholder="New Custom Audience name" value={newAudName} onChange={(e) => setNewAudName(e.target.value)} className="max-w-xs h-8" />
                    <Button size="sm" onClick={createAudience} className="h-8">Create Audience</Button>
                  </div>
                  {audiences.length === 0 ? (
                    <p className="text-muted-foreground">No custom audiences returned on this Meta ad account.</p>
                  ) : (
                    audiences.map((aud) => (
                      <div key={aud.id} className="border rounded p-2.5 flex justify-between">
                        <span><strong>{aud.name}</strong> ({aud.subtype})</span>
                        <Badge variant="outline">{aud.id}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="pixel-capi">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Meta Pixel & Conversions API</CardTitle>
                  <CardDescription className="text-xs">Send a verified test server event to Meta Events Manager.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label>Meta Pixel ID</Label>
                      <Input value={capiPixelId} onChange={(e) => setCapiPixelId(e.target.value)} placeholder="Pixel ID" className="mt-1" />
                    </div>
                    <div>
                      <Label>Meta Test Event Code (optional)</Label>
                      <Input value={capiTestCode} onChange={(e) => setCapiTestCode(e.target.value)} placeholder="TEST12345" className="mt-1" />
                    </div>
                  </div>
                  <Button size="sm" onClick={sendTestCapiEvent} disabled={sendingCapi}>
                    {sendingCapi && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                    Send Verified Test CAPI Event
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="catalogs">
              <Card>
                <CardHeader><CardTitle className="text-base">Product Catalogs</CardTitle></CardHeader>
                <CardContent className="text-xs space-y-2">
                  {catalogs.length === 0 ? <p className="text-muted-foreground">No owned product catalogs returned.</p> : catalogs.map((c) => (
                    <div key={c.id} className="border rounded p-2.5 flex justify-between">
                      <span><strong>{c.name}</strong> · {c.vertical}</span>
                      <Badge>{c.product_count ?? 0} products</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="leads">
              <Card>
                <CardHeader><CardTitle className="text-base">Instant Lead Forms</CardTitle></CardHeader>
                <CardContent className="text-xs space-y-2">
                  {leadForms.length === 0 ? <p className="text-muted-foreground">No lead generation forms found for connected Page.</p> : leadForms.map((f) => (
                    <div key={f.id} className="border rounded p-2.5 flex justify-between">
                      <span><strong>{f.name}</strong> ({f.status})</span>
                      <Badge variant="outline">{f.leads_count ?? 0} leads</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="diagnostics">
              <Card>
                <CardHeader><CardTitle className="text-base">Meta Permission & Account Diagnostics</CardTitle></CardHeader>
                <CardContent className="text-xs space-y-2">
                  {diagnostics ? (
                    <>
                      <p><strong>Graph API Version:</strong> {diagnostics.graphVersion}</p>
                      <p><strong>Granted Scopes:</strong> {(diagnostics.grantedScopes || []).join(', ')}</p>
                      <p><strong>Missing Scopes:</strong> {(diagnostics.missingScopes || []).join(', ') || 'None'}</p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">Diagnostics pending or unavailable.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}
