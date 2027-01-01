import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertTriangle, BarChart3, Download, Loader2, Palette, Plus, RefreshCw, Sparkles, Target, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'

const AD_PROVIDERS = [
  'meta_ads',
  'google_ads',
  'tiktok_ads',
  'linkedin_ads',
  'x_ads',
  'pinterest_ads',
  'snapchat_ads',
  'microsoft_ads',
  'reddit_ads',
]

export default function AdsSuiteHub() {
  const location = useLocation()
  const initialTab = location.pathname.includes('/audiences')
    ? 'audiences'
    : location.pathname.includes('/conversions')
      ? 'conversions'
      : location.pathname.includes('/analytics')
        ? 'analytics'
        : 'creatives'

  const [tab, setTab] = useState(initialTab)
  const [loading, setLoading] = useState(true)
  const [creatives, setCreatives] = useState<any[]>([])
  const [audiences, setAudiences] = useState<any[]>([])
  const [overlapWarnings, setOverlapWarnings] = useState<string[]>([])
  const [conversions, setConversions] = useState<any[]>([])
  const [analytics, setAnalytics] = useState<any>(null)
  const [accounts, setAccounts] = useState<any[]>([])

  // Creative Studio Form
  const [crProvider, setCrProvider] = useState('meta_ads')
  const [crFormat, setCrFormat] = useState('single_image')
  const [crName, setCrName] = useState('')
  const [crOffer, setCrOffer] = useState('')
  const [crHeadline, setCrHeadline] = useState('')
  const [crText, setCrText] = useState('')
  const [crDesc, setCrDesc] = useState('')
  const [crUrl, setCrUrl] = useState('')
  const [crCta, setCrCta] = useState('LEARN_MORE')
  const [generatingAi, setGeneratingAi] = useState(false)

  // Audience Form
  const [audProvider, setAudProvider] = useState('meta_ads')
  const [audName, setAudName] = useState('')
  const [audType, setAudType] = useState('custom')
  const [audRule, setAudRule] = useState('')

  // Conversion Form
  const [convProvider, setConvProvider] = useState('meta_ads')
  const [convType, setConvType] = useState('meta_pixel')
  const [convName, setConvName] = useState('')
  const [convPixelId, setConvPixelId] = useState('')

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [cRes, aRes, cvRes, anRes, accRes] = await Promise.all([
        api.get('/ads/suite/creatives'),
        api.get('/ads/suite/audiences'),
        api.get('/ads/suite/conversions'),
        api.get('/ads/suite/analytics/cross-platform'),
        api.get('/ads/accounts'),
      ])
      setCreatives(cRes.data?.creatives || [])
      setAudiences(aRes.data?.audiences || [])
      setOverlapWarnings(aRes.data?.overlapWarnings || [])
      setConversions(cvRes.data?.sources || [])
      setAnalytics(anRes.data || null)
      setAccounts(accRes.data?.accounts || [])
    } catch {
      toast.error('Failed to load Unified Ads Suite data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const generateAiCopy = async () => {
    if (!crOffer.trim()) return toast.error('Describe the product/offer first')
    setGeneratingAi(true)
    try {
      const res = await api.post('/ads/suite/creatives/generate-ai', {
        provider: crProvider,
        productOrOffer: crOffer.trim(),
        destinationUrl: crUrl.trim(),
      })
      const c = res.data?.copy || {}
      setCrHeadline(c.headline || crHeadline)
      setCrText(c.primaryText || crText)
      setCrDesc(c.description || crDesc)
      if (c.callToAction) setCrCta(c.callToAction)
      toast.success(`Generated compliant ad copy via ${res.data?.providerUsed}`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'AI ad copy generation failed')
    } finally {
      setGeneratingAi(false)
    }
  }

  const saveCreative = async () => {
    if (!crName.trim()) return toast.error('Creative name is required')
    try {
      const res = await api.post('/ads/suite/creatives', {
        name: crName.trim(),
        provider: crProvider,
        format: crFormat,
        primaryText: crText,
        headline: crHeadline,
        description: crDesc,
        callToAction: crCta,
        destinationUrl: crUrl,
      })
      if (res.data?.validation?.issues?.length) {
        toast.info(`Saved with warnings: ${res.data.validation.issues.join(' ')}`)
      } else {
        toast.success('Creative saved to Studio')
      }
      setCrName('')
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save creative')
    }
  }

  const saveAudience = async () => {
    if (!audName.trim()) return toast.error('Audience name required')
    try {
      await api.post('/ads/suite/audiences', {
        provider: audProvider,
        name: audName.trim(),
        audienceType: audType,
        ruleSummary: audRule,
      })
      toast.success('Audience created')
      setAudName('')
      setAudRule('')
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save audience')
    }
  }

  const saveConversion = async () => {
    if (!convName.trim() || !convPixelId.trim()) return toast.error('Name and external Pixel / Tag ID required')
    try {
      await api.post('/ads/suite/conversions', {
        provider: convProvider,
        trackingType: convType,
        name: convName.trim(),
        externalPixelId: convPixelId.trim(),
        capiEnabled: convType.includes('capi') || convType.includes('events'),
      })
      toast.success('Conversion source registered')
      setConvName('')
      setConvPixelId('')
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save conversion source')
    }
  }

  const testConversionEvent = async (id: string) => {
    try {
      await api.post(`/ads/suite/conversions/${id}/test-event`)
      toast.success('Live CAPI test event accepted by provider')
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Conversion test blocked by provider requirement')
      loadAll()
    }
  }

  const syncAnalytics = async () => {
    try {
      const res = await api.post('/ads/suite/analytics/sync')
      toast.success(`Synced insights across ${res.data?.results?.length || 0} account(s)`)
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Analytics sync failed')
    }
  }

  const exportCsv = () => {
    const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000/api'
    window.open(`${base}/ads/suite/analytics/export/csv`, '_blank')
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-foreground">
            <Palette className="h-6 w-6 text-primary" /> Unified Ads Studio &amp; Analytics
          </h1>
          <p className="text-sm text-muted-foreground">
            Creative Studio, Cross-Network Audiences, Pixel/CAPI Conversion Tracking &amp; Native-Currency Performance Analytics.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAll} disabled={loading} className="gap-1.5 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="creatives"><Palette className="h-3.5 w-3.5 mr-1" /> Creative Studio ({creatives.length})</TabsTrigger>
          <TabsTrigger value="audiences"><Users className="h-3.5 w-3.5 mr-1" /> Audiences ({audiences.length})</TabsTrigger>
          <TabsTrigger value="conversions"><Target className="h-3.5 w-3.5 mr-1" /> Conversion Tracking ({conversions.length})</TabsTrigger>
          <TabsTrigger value="analytics"><BarChart3 className="h-3.5 w-3.5 mr-1" /> Cross-Platform Analytics</TabsTrigger>
        </TabsList>

        {/* STAGE 16: CREATIVE STUDIO */}
        <TabsContent value="creatives" className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Build &amp; AI-Optimize Ad Creative</CardTitle>
              <CardDescription className="text-xs">Validated against platform character limits before campaign assignment.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Provider</Label>
                  <Select value={crProvider} onValueChange={setCrProvider}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{AD_PROVIDERS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Ad Format</Label>
                  <Input value={crFormat} onChange={(e) => setCrFormat(e.target.value)} className="h-8 text-xs" placeholder="single_image" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Offer / AI Prompt Context</Label>
                <div className="flex gap-2">
                  <Input value={crOffer} onChange={(e) => setCrOffer(e.target.value)} className="h-8 text-xs" placeholder="e.g. B2B SaaS Launch 14-day onboarding..." />
                  <Button size="sm" variant="secondary" onClick={generateAiCopy} disabled={generatingAi} className="h-8 text-xs gap-1 shrink-0">
                    {generatingAi ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} AI Copy
                  </Button>
                </div>
              </div>
              <div className="space-y-1"><Label className="text-xs">Creative Name</Label><Input value={crName} onChange={(e) => setCrName(e.target.value)} className="h-8 text-xs" placeholder="Spring Launch Primary Card" /></div>
              <div className="space-y-1"><Label className="text-xs">Headline</Label><Input value={crHeadline} onChange={(e) => setCrHeadline(e.target.value)} className="h-8 text-xs" /></div>
              <div className="space-y-1"><Label className="text-xs">Primary Ad Text</Label><Textarea rows={3} value={crText} onChange={(e) => setCrText(e.target.value)} className="text-xs" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label className="text-xs">Destination URL</Label><Input value={crUrl} onChange={(e) => setCrUrl(e.target.value)} className="h-8 text-xs" placeholder="https://example.com" /></div>
                <div className="space-y-1"><Label className="text-xs">CTA</Label><Input value={crCta} onChange={(e) => setCrCta(e.target.value)} className="h-8 text-xs" /></div>
              </div>
              <Button size="sm" onClick={saveCreative} className="gap-1.5 text-xs"><Plus className="h-3.5 w-3.5" /> Save Creative</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Saved Creative Library ({creatives.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2.5 text-xs max-h-[520px] overflow-auto">
              {creatives.length === 0 ? (
                <p className="text-muted-foreground py-8 text-center">No creatives created in Studio yet.</p>
              ) : (
                creatives.map((c) => (
                  <div key={c._id} className="border rounded-lg p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{c.name}</span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px] font-mono">{c.provider}</Badge>
                        <Badge variant={c.validationStatus === 'valid' ? 'default' : 'secondary'} className="text-[10px]">{c.validationStatus}</Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0 text-destructive"
                          onClick={async () => { await api.delete(`/ads/suite/creatives/${c._id}`); loadAll() }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    {c.headline && <p className="font-medium text-foreground">{c.headline}</p>}
                    {c.primaryText && <p className="text-muted-foreground line-clamp-2">{c.primaryText}</p>}
                    {c.validationIssues?.length > 0 && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400">{c.validationIssues.join(' ')}</p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* STAGE 17: AUDIENCE MANAGEMENT */}
        <TabsContent value="audiences" className="space-y-4">
          {overlapWarnings.length > 0 && (
            <div className="rounded-lg border border-amber-400/50 bg-amber-500/10 p-3 text-xs space-y-1">
              <p className="font-semibold flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" /> Audience Overlap &amp; Exclusion Findings
              </p>
              {overlapWarnings.map((w, i) => <p key={i} className="text-muted-foreground">• {w}</p>)}
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Create Workspace Audience</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <Select value={audProvider} onValueChange={setAudProvider}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{AD_PROVIDERS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={audType} onValueChange={setAudType}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['custom', 'retargeting', 'lookalike', 'matched', 'tailored', 'saved'].map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Input value={audName} onChange={(e) => setAudName(e.target.value)} placeholder="Audience name (e.g. Pricing Page 30d)" className="h-8 text-xs" />
                <Textarea value={audRule} onChange={(e) => setAudRule(e.target.value)} placeholder="Rule summary / segmentation criteria..." rows={2} className="text-xs" />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={saveAudience} className="text-xs">Save Audience</Button>
                  {accounts.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs"
                      onClick={async () => {
                        try {
                          const r = await api.post('/ads/suite/audiences/sync', { accountId: accounts[0]._id })
                          toast.success(`Synced ${r.data?.syncedCount ?? 0} audience(s)`)
                          loadAll()
                        } catch (e: any) {
                          toast.error(e?.response?.data?.message || 'Provider audience sync unavailable')
                        }
                      }}
                    >
                      Sync First Account
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Configured &amp; Synced Audiences ({audiences.length})</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-xs max-h-96 overflow-auto">
                {audiences.length === 0 ? (
                  <p className="text-muted-foreground py-8 text-center">No audiences created or synced yet.</p>
                ) : (
                  audiences.map((a) => (
                    <div key={a._id} className="border rounded p-2.5 flex justify-between items-center gap-2">
                      <div>
                        <p className="font-semibold">{a.name}</p>
                        <p className="text-[11px] text-muted-foreground font-mono">{a.provider} · {a.audienceType} · {a.status}</p>
                      </div>
                      <Button size="sm" variant="ghost" className="h-6 text-destructive" onClick={async () => { await api.delete(`/ads/suite/audiences/${a._id}`); loadAll() }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* STAGE 18: CONVERSION TRACKING */}
        <TabsContent value="conversions" className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Register Pixel / CAPI / Tag Source</CardTitle>
              <CardDescription className="text-xs">Test events execute against real provider APIs and fail closed without credentials.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Select value={convProvider} onValueChange={setConvProvider}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{AD_PROVIDERS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={convType} onValueChange={setConvType}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['meta_pixel', 'meta_capi', 'google_conversion_action', 'tiktok_pixel', 'tiktok_events_api', 'linkedin_insight_tag', 'x_pixel', 'pinterest_tag', 'snap_pixel', 'uet_tag', 'reddit_pixel'].map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Input value={convName} onChange={(e) => setConvName(e.target.value)} placeholder="Source name (e.g. Main Purchase Pixel)" className="h-8 text-xs" />
              <Input value={convPixelId} onChange={(e) => setConvPixelId(e.target.value)} placeholder="External Pixel / Tag / Conversion Action ID" className="h-8 text-xs font-mono" />
              <Button size="sm" onClick={saveConversion} className="text-xs">Save Conversion Source</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Conversion Tracking Sources ({conversions.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs max-h-96 overflow-auto">
              {conversions.length === 0 ? (
                <p className="text-muted-foreground py-8 text-center">No pixels or conversion sources configured.</p>
              ) : (
                conversions.map((s) => (
                  <div key={s._id} className="border rounded p-3 flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <p className="font-semibold">{s.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{s.provider} · {s.trackingType} · {s.externalPixelId}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={s.status === 'verified' ? 'default' : 'outline'} className="text-[10px]">{s.status}</Badge>
                      <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => testConversionEvent(s._id)}>Test CAPI</Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* STAGE 19: CROSS-PLATFORM ADS ANALYTICS */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{analytics?.currencyNote || 'Native ad account currencies preserved without speculative FX conversion.'}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={exportCsv} className="h-8 text-xs gap-1"><Download className="h-3.5 w-3.5" /> Export CSV</Button>
              <Button size="sm" onClick={syncAnalytics} className="h-8 text-xs gap-1"><RefreshCw className="h-3.5 w-3.5" /> Sync Provider Insights</Button>
            </div>
          </div>

          {!analytics?.hasRealMetrics ? (
            <Card>
              <CardContent className="py-12 text-center text-xs text-muted-foreground space-y-2">
                <BarChart3 className="h-8 w-8 mx-auto text-muted-foreground/60" />
                <p className="font-medium text-foreground">No live provider ad metrics synced yet</p>
                <p>Connect an authorized Ad Account and run Sync Provider Insights to ingest real impressions, clicks, spend, CTR, CPC, CPM, CPA &amp; ROAS.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              {analytics.currencySummaries.map((c: any) => (
                <Card key={c.currency}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{c.currency} Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div>Spend: <strong>{c.spend} {c.currency}</strong></div>
                    <div>Impr: <strong>{c.impressions}</strong></div>
                    <div>Clicks: <strong>{c.clicks}</strong></div>
                    <div>CTR: <strong>{c.ctr}%</strong></div>
                    <div>CPC: <strong>{c.cpc}</strong></div>
                    <div>ROAS: <strong>{c.roas ?? 'N/A'}</strong></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
