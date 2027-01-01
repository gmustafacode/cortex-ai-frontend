import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FlaskConical,
  Loader2,
  OctagonAlert,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

export default function AdsIntelligenceHub() {
  const location = useLocation()
  const initialTab = location.pathname.includes('/experiments')
    ? 'experiments'
    : location.pathname.includes('/competitors')
      ? 'competitors'
      : location.pathname.includes('/automation')
        ? 'automation'
        : location.pathname.includes('/spend')
          ? 'spend'
          : 'analyst'

  const [tab, setTab] = useState(initialTab)
  const [loading, setLoading] = useState(true)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [experiments, setExperiments] = useState<any[]>([])
  const [competitors, setCompetitors] = useState<any[]>([])
  const [officialLibs, setOfficialLibs] = useState<any>({})
  const [rules, setRules] = useState<any[]>([])
  const [executions, setExecutions] = useState<any[]>([])
  const [spendLedger, setSpendLedger] = useState<any>(null)
  const [runningAi, setRunningAi] = useState(false)

  // Experiment Form
  const [expName, setExpName] = useState('')
  const [expProvider, setExpProvider] = useState('meta_ads')
  const [cImp, setCImp] = useState('1000')
  const [cClk, setCClk] = useState('25')
  const [vImp, setVImp] = useState('1000')
  const [vClk, setVClk] = useState('48')

  // Competitor Search & Entry
  const [metaSearch, setMetaSearch] = useState('')
  const [metaResults, setMetaResults] = useState<any[]>([])
  const [advName, setAdvName] = useState('')
  const [advCopy, setAdvCopy] = useState('')
  const [advUrl, setAdvUrl] = useState('')

  // Automation Rule Form
  const [ruleName, setRuleName] = useState('')
  const [ruleMetric, setRuleMetric] = useState<'cpa' | 'roas' | 'ctr' | 'spend'>('cpa')
  const [ruleOp, setRuleOp] = useState<'gt' | 'lt'>('gt')
  const [ruleThresh, setRuleThresh] = useState('50')
  const [ruleAction, setRuleAction] = useState<'alert_only' | 'pause_campaign' | 'queue_budget_increase'>('alert_only')
  const [ruleRequireApproval, setRuleRequireApproval] = useState(true)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [recRes, expRes, compRes, autoRes, ledRes] = await Promise.all([
        api.get('/ads/ai-analyst/recommendations'),
        api.get('/ads/experiments'),
        api.get('/ads/competitors-intel'),
        api.get('/ads/automation/rules'),
        api.get('/ads/spend-ledger'),
      ])
      setRecommendations(recRes.data?.recommendations || [])
      setExperiments(expRes.data?.experiments || [])
      setCompetitors(compRes.data?.items || [])
      setOfficialLibs(compRes.data?.officialLibraries || {})
      setRules(autoRes.data?.rules || [])
      setExecutions(autoRes.data?.executions || [])
      setSpendLedger(ledRes.data || null)
    } catch {
      toast.error('Failed to load Ads Intelligence Suite')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const runAnalysis = async () => {
    setRunningAi(true)
    try {
      const res = await api.post('/ads/ai-analyst/analyze')
      toast.success(`Generated ${res.data?.recommendations?.length || 0} grounded finding(s)`)
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Analysis failed')
    } finally {
      setRunningAi(false)
    }
  }

  const decideRec = async (rec: any, decision: 'approved' | 'rejected') => {
    try {
      await api.post(`/ads/ai-analyst/${rec._id}/decide`, {
        decision,
        spendConfirmed: decision === 'approved' && rec.requiresSpendConfirmation,
      })
      toast.success(`Recommendation ${decision}`)
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Decision failed')
    }
  }

  const createExperiment = async () => {
    if (!expName.trim()) return toast.error('Experiment name required')
    try {
      await api.post('/ads/experiments', {
        name: expName.trim(),
        provider: expProvider,
        primaryMetric: 'ctr',
        control: { label: 'Control A', impressions: Number(cImp) || 0, clicks: Number(cClk) || 0 },
        variant: { label: 'Variant B', impressions: Number(vImp) || 0, clicks: Number(vClk) || 0 },
      })
      toast.success('A/B Experiment calculated & saved')
      setExpName('')
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save experiment')
    }
  }

  const searchMetaAdLibrary = async () => {
    if (!metaSearch.trim()) return
    try {
      const res = await api.post('/ads/competitors-intel/meta-library-search', { searchTerms: metaSearch.trim() })
      setMetaResults(res.data?.ads || [])
      toast.success(`Retrieved ${res.data?.ads?.length || 0} public Meta Ad Library result(s)`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Meta Ad Library requires Meta token/credentials')
    }
  }

  const saveCompetitorObservation = async () => {
    if (!advName.trim()) return toast.error('Advertiser name required')
    try {
      await api.post('/ads/competitors-intel', {
        advertiserName: advName.trim(),
        observedCopy: advCopy,
        adSnapshotUrl: advUrl,
      })
      toast.success('Verified competitor observation saved')
      setAdvName(''); setAdvCopy(''); setAdvUrl('')
      loadAll()
    } catch {
      toast.error('Failed to save observation')
    }
  }

  const createRule = async () => {
    if (!ruleName.trim()) return toast.error('Rule name required')
    try {
      await api.post('/ads/automation/rules', {
        name: ruleName.trim(),
        metric: ruleMetric,
        operator: ruleOp,
        threshold: Number(ruleThresh) || 0,
        action: ruleAction,
        requireHumanApproval: ruleRequireApproval,
      })
      toast.success('Safety-gated rule saved')
      setRuleName('')
      loadAll()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create rule')
    }
  }

  const triggerKillSwitch = async () => {
    if (!confirm('EMERGENCY KILL SWITCH: Pause all active campaigns and disable all automation rules in this workspace?')) return
    try {
      const res = await api.post('/ads/kill-switch', { reason: 'Emergency stop clicked by workspace admin' })
      toast.warning(`Kill Switch executed: ${res.data?.pausedCampaigns?.length || 0} campaign(s) paused, ${res.data?.disabledRulesCount || 0} rule(s) disabled.`)
      loadAll()
    } catch {
      toast.error('Kill switch failed')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-foreground">
            <Bot className="h-6 w-6 text-primary" /> Ads Intelligence, Safety &amp; Billing Ledger
          </h1>
          <p className="text-sm text-muted-foreground">
            Data-grounded AI Analyst, Statistical A/B Testing, Competitor Ad Transparency, Safety-Gated Rules &amp; Separated Spend Ledger.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAll} disabled={loading} className="gap-1.5 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="analyst"><Bot className="h-3.5 w-3.5 mr-1" /> AI Analyst ({recommendations.length})</TabsTrigger>
          <TabsTrigger value="experiments"><FlaskConical className="h-3.5 w-3.5 mr-1" /> A/B Experiments ({experiments.length})</TabsTrigger>
          <TabsTrigger value="competitors"><Search className="h-3.5 w-3.5 mr-1" /> Ad Transparency</TabsTrigger>
          <TabsTrigger value="automation"><Zap className="h-3.5 w-3.5 mr-1" /> Automation &amp; Kill Switch</TabsTrigger>
          <TabsTrigger value="spend"><Receipt className="h-3.5 w-3.5 mr-1" /> Ad Spend vs SaaS Ledger</TabsTrigger>
        </TabsList>

        {/* STAGE 20: AI MARKETING ANALYST */}
        <TabsContent value="analyst" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-400/40 bg-blue-500/10 p-3 text-xs">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              AI recommendations cite only verified workspace records and <strong>never auto-increase spend</strong> without explicit human approval.
            </span>
            <Button size="sm" onClick={runAnalysis} disabled={runningAi} className="h-8 text-xs gap-1">
              {runningAi && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Run Grounded Audit
            </Button>
          </div>
          <div className="space-y-2.5 text-xs">
            {recommendations.length === 0 ? (
              <Card><CardContent className="py-10 text-center text-muted-foreground">Run Grounded Audit to inspect campaigns, pixels, and delivery metrics.</CardContent></Card>
            ) : (
              recommendations.map((r) => (
                <Card key={r._id}>
                  <CardContent className="p-4 flex flex-wrap justify-between items-start gap-3">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">{r.title}</span>
                        <Badge variant="outline" className="text-[10px]">{r.category}</Badge>
                        <Badge variant={r.status === 'approved' ? 'default' : r.status === 'rejected' ? 'destructive' : 'secondary'} className="text-[10px]">
                          {r.status}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">{r.rationale}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">Engine: {r.aiProviderUsed} · Action: {r.suggestedAction}</p>
                    </div>
                    {r.status === 'pending' && (
                      <div className="flex gap-1.5">
                        <Button size="sm" className="h-7 text-xs" onClick={() => decideRec(r, 'approved')}>Approve</Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => decideRec(r, 'rejected')}>Reject</Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* STAGE 21: A/B EXPERIMENTS */}
        <TabsContent value="experiments" className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Statistical A/B Significance Calculator</CardTitle>
              <CardDescription className="text-xs">Uses two-proportion z-test; small samples (&lt;100) honestly report insufficient_sample.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <Input value={expName} onChange={(e) => setExpName(e.target.value)} placeholder="Experiment name (e.g. Hook A vs Hook B)" className="h-8 text-xs" />
              <Select value={expProvider} onValueChange={setExpProvider}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['meta_ads', 'google_ads', 'tiktok_ads', 'linkedin_ads', 'x_ads', 'pinterest_ads', 'snapchat_ads', 'microsoft_ads', 'reddit_ads'].map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-[11px]">Control Impr</Label><Input type="number" value={cImp} onChange={(e) => setCImp(e.target.value)} className="h-8 text-xs" /></div>
                <div><Label className="text-[11px]">Control Clicks</Label><Input type="number" value={cClk} onChange={(e) => setCClk(e.target.value)} className="h-8 text-xs" /></div>
                <div><Label className="text-[11px]">Variant Impr</Label><Input type="number" value={vImp} onChange={(e) => setVImp(e.target.value)} className="h-8 text-xs" /></div>
                <div><Label className="text-[11px]">Variant Clicks</Label><Input type="number" value={vClk} onChange={(e) => setVClk(e.target.value)} className="h-8 text-xs" /></div>
              </div>
              <Button size="sm" onClick={createExperiment} className="text-xs">Compute &amp; Save Experiment</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Tracked Experiments ({experiments.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs max-h-96 overflow-auto">
              {experiments.map((e) => (
                <div key={e._id} className="border rounded p-3 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">{e.name}</span>
                    <Badge variant={e.statisticalResult?.significanceStatus === 'significant_winner' ? 'default' : 'outline'} className="text-[10px]">
                      {e.statisticalResult?.significanceStatus}
                    </Badge>
                  </div>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    Winner: {e.statisticalResult?.winnerArm || 'None yet'} · p={e.statisticalResult?.pValue ?? 'N/A'} · Confidence: {e.statisticalResult?.confidencePercent ?? 0}%
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* STAGE 22: COMPETITOR AD TRANSPARENCY */}
        <TabsContent value="competitors" className="space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            {Object.entries(officialLibs).map(([k, url]) => (
              <a key={k} href={String(url)} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline" className="h-8 text-xs capitalize">{k.replace(/([A-Z])/g, ' $1')}</Button>
              </a>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <Card>
              <CardHeader><CardTitle className="text-base">Meta Ad Library Search &amp; Verified Log</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Input value={metaSearch} onChange={(e) => setMetaSearch(e.target.value)} placeholder="Search advertiser/keyword in Meta Ad Library..." className="h-8 text-xs" />
                  <Button size="sm" onClick={searchMetaAdLibrary} className="h-8 text-xs">Search API</Button>
                </div>
                {metaResults.map((ad) => (
                  <div key={ad.id} className="border rounded p-2 text-[11px]">
                    <p className="font-semibold">{ad.page_name || ad.id}</p>
                    <p className="text-muted-foreground line-clamp-2">{ad.ad_creative_bodies?.[0]}</p>
                  </div>
                ))}
                <div className="border-t pt-3 space-y-2">
                  <Input value={advName} onChange={(e) => setAdvName(e.target.value)} placeholder="Advertiser name" className="h-8 text-xs" />
                  <Input value={advUrl} onChange={(e) => setAdvUrl(e.target.value)} placeholder="Public Ad Library URL" className="h-8 text-xs" />
                  <Textarea value={advCopy} onChange={(e) => setAdvCopy(e.target.value)} rows={2} placeholder="Observed ad copy / offer..." className="text-xs" />
                  <Button size="sm" onClick={saveCompetitorObservation} className="text-xs">Log Verified Observation</Button>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Saved Competitor Creative Archive ({competitors.length})</CardTitle></CardHeader>
              <CardContent className="space-y-2 max-h-96 overflow-auto">
                {competitors.map((c) => (
                  <div key={c._id} className="border rounded p-2.5 space-y-1">
                    <p className="font-semibold">{c.advertiserName} <Badge variant="outline" className="text-[10px] ml-1">{c.platform}</Badge></p>
                    <p className="text-muted-foreground">{c.observedCopy}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* STAGE 23: AUTOMATION & KILL SWITCH */}
        <TabsContent value="automation" className="space-y-4">
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs space-y-0.5">
              <p className="font-bold text-destructive flex items-center gap-1.5 text-sm">
                <OctagonAlert className="h-4 w-4" /> Workspace Emergency Ads Kill Switch
              </p>
              <p className="text-muted-foreground">Immediately pauses all active workspace campaigns (remotely &amp; locally) and disables automation rules.</p>
            </div>
            <Button variant="destructive" size="sm" onClick={triggerKillSwitch} className="text-xs font-semibold">
              Activate Kill Switch
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <Card>
              <CardHeader><CardTitle className="text-base">Create Safety-Gated Rule</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Input value={ruleName} onChange={(e) => setRuleName(e.target.value)} placeholder="e.g. Pause when CPA > 50" className="h-8 text-xs" />
                <div className="grid grid-cols-3 gap-2">
                  <Select value={ruleMetric} onValueChange={(v) => setRuleMetric(v as any)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cpa">CPA</SelectItem><SelectItem value="roas">ROAS</SelectItem>
                      <SelectItem value="ctr">CTR%</SelectItem><SelectItem value="spend">Spend</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={ruleOp} onValueChange={(v) => setRuleOp(v as any)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="gt">&gt; Greater</SelectItem><SelectItem value="lt">&lt; Less</SelectItem></SelectContent>
                  </Select>
                  <Input type="number" value={ruleThresh} onChange={(e) => setRuleThresh(e.target.value)} className="h-8 text-xs" />
                </div>
                <Select value={ruleAction} onValueChange={(v) => setRuleAction(v as any)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="alert_only">Alert Only</SelectItem>
                    <SelectItem value="pause_campaign">Pause Campaign</SelectItem>
                    <SelectItem value="queue_budget_increase">Queue Budget Increase (Approval Mandatory)</SelectItem>
                  </SelectContent>
                </Select>
                <label className="flex items-center justify-between border rounded px-3 py-2">
                  <span>Require Human Approval Before Execution</span>
                  <Switch checked={ruleRequireApproval} onCheckedChange={setRuleRequireApproval} />
                </label>
                <Button size="sm" onClick={createRule} className="text-xs">Save Automation Rule</Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Active Rules ({rules.length}) &amp; Executions ({executions.length})</CardTitle></CardHeader>
              <CardContent className="space-y-2 max-h-96 overflow-auto">
                {rules.map((r) => (
                  <div key={r._id} className="border rounded p-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{r.name}</p>
                      <p className="text-muted-foreground font-mono">{r.metric} {r.operator} {r.threshold} → {r.action}</p>
                    </div>
                    <Badge variant={r.isEnabled ? 'default' : 'outline'}>{r.isEnabled ? 'Active' : 'Halted'}</Badge>
                  </div>
                ))}
                {executions.map((ex) => (
                  <div key={ex._id} className="border rounded p-2 text-[11px] bg-muted/30">
                    <strong>{ex.executionStatus}</strong>: {ex.detail}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* STAGE 25: SEPARATE AD SPEND VS SAAS BILLING */}
        <TabsContent value="spend" className="space-y-4 text-xs">
          <div className="rounded-lg border border-amber-400/50 bg-amber-500/10 p-3.5 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p>{spendLedger?.separationNotice}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Cortex AI SaaS Subscription (PKR)</CardTitle>
                <CardDescription className="text-xs">Platform fee paid to Cortex AI via Safepay / Paddle / Stripe.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <p>Plan: <strong className="uppercase">{spendLedger?.saasBilling?.plan || 'free'}</strong> ({spendLedger?.saasBilling?.status || 'free'})</p>
                <p>Cycle: <strong>{spendLedger?.saasBilling?.billingCycle || 'monthly'}</strong></p>
                <Button size="sm" variant="outline" asChild className="text-xs"><Link to="/dashboard/billing">Manage SaaS Billing (PKR)</Link></Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Direct Ad Network Spend &amp; Confirmed Budgets</CardTitle>
                <CardDescription className="text-xs">Billed directly by ad providers to your connected funding instrument.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 font-mono">
                <p>Confirmed Launches: <strong>{spendLedger?.adSpendBilling?.totalConfirmedCampaigns ?? 0}</strong></p>
                <div>Confirmed Budgets: {JSON.stringify(spendLedger?.adSpendBilling?.confirmedBudgetsByCurrency || {})}</div>
                <div>Synced Provider Spend: {JSON.stringify(spendLedger?.adSpendBilling?.reportedSpendByCurrency || {})}</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
