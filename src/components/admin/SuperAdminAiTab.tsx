import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Activity, Cpu, KeyRound, Play, Plus, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'

export function SuperAdminAiTab() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [credTarget, setCredTarget] = useState<any>(null)
  const [credKey, setCredKey] = useState('')
  const [credAccountId, setCredAccountId] = useState('')
  const [customModalOpen, setCustomModalOpen] = useState(false)
  const [newProv, setNewProv] = useState({ providerId: '', name: '', endpoint: '', apiKey: '' })
  const [newModelModal, setNewModelModal] = useState(false)
  const [newModel, setNewModel] = useState({ providerId: 'groq', modelId: '', displayName: '' })

  // Routing form state
  const [strategy, setStrategy] = useState('free_first')
  const [allowPaidFallback, setAllowPaidFallback] = useState(false)
  const [maxFallbackAttempts, setMaxFallbackAttempts] = useState('5')
  const [defaultTimeoutMs, setDefaultTimeoutMs] = useState('25000')
  const [defaultCooldownMs, setDefaultCooldownMs] = useState('60000')
  const [circuitThreshold, setCircuitThreshold] = useState('3')
  const [enableWebResearch, setEnableWebResearch] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/super-admin/ai/overview')
      setData(res.data)
      const rp = res.data?.routingPolicy
      if (rp) {
        setStrategy(rp.activeStrategy || 'free_first')
        setAllowPaidFallback(Boolean(rp.allowPaidFallback))
        setMaxFallbackAttempts(String(rp.maxFallbackAttempts ?? 5))
        setDefaultTimeoutMs(String(rp.defaultTimeoutMs ?? 25000))
        setDefaultCooldownMs(String(rp.defaultCooldownMs ?? 60000))
        setCircuitThreshold(String(rp.circuitBreakerThreshold ?? 3))
        setEnableWebResearch(rp.enableWebResearchInWorkflow !== false)
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load AI infrastructure overview')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const saveRouting = async () => {
    try {
      await api.put('/super-admin/ai/routing', {
        activeStrategy: strategy,
        allowPaidFallback,
        maxFallbackAttempts: Number(maxFallbackAttempts) || 5,
        defaultTimeoutMs: Number(defaultTimeoutMs) || 25000,
        defaultCooldownMs: Number(defaultCooldownMs) || 60000,
        circuitBreakerThreshold: Number(circuitThreshold) || 3,
        enableWebResearchInWorkflow: enableWebResearch,
      })
      toast.success('AI routing policy updated & audited')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update routing policy')
    }
  }

  const updateProvider = async (providerId: string, patch: Record<string, any>) => {
    try {
      await api.patch(`/super-admin/ai/providers/${providerId}`, patch)
      toast.success(`${providerId} updated`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update provider')
    }
  }

  const testProvider = async (providerId: string) => {
    setTestingId(providerId)
    try {
      const res = await api.post(`/super-admin/ai/providers/${providerId}/test`)
      const r = res.data?.result
      if (r?.ok) toast.success(`${providerId}: ${r.message} (${r.latencyMs}ms)`)
      else toast.error(`${providerId}: ${r?.message || 'Check failed'}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `${providerId} test failed`)
    } finally {
      setTestingId(null)
    }
  }

  const resetCircuit = async (providerId: string) => {
    try {
      await api.post(`/super-admin/ai/providers/${providerId}/reset-circuit`)
      toast.success(`${providerId} circuit reset cleanly`)
      load()
    } catch {
      toast.error('Failed to reset circuit')
    }
  }

  const saveCredentials = async () => {
    if (!credTarget) return
    try {
      await api.post(`/super-admin/ai/providers/${credTarget.providerId}/credentials`, {
        apiKey: credKey,
        ...(credTarget.compositeAccountEnvVar ? { accountId: credAccountId } : {}),
      })
      toast.success(`${credTarget.name} credential updated (AES-256-GCM encrypted)`)
      setCredTarget(null)
      setCredKey('')
      setCredAccountId('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save credential')
    }
  }

  const createCustomProvider = async () => {
    if (!newProv.providerId.trim() || !newProv.name.trim() || !newProv.endpoint.trim()) {
      return toast.error('Provider ID, Name, and Endpoint are required')
    }
    try {
      await api.post('/super-admin/ai/providers', newProv)
      toast.success(`Added provider ${newProv.providerId}`)
      setCustomModalOpen(false)
      setNewProv({ providerId: '', name: '', endpoint: '', apiKey: '' })
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add provider')
    }
  }

  const createModel = async () => {
    if (!newModel.providerId || !newModel.modelId.trim()) return toast.error('Provider and Model ID required')
    try {
      await api.post('/super-admin/ai/models', newModel)
      toast.success(`Model ${newModel.modelId} saved`)
      setNewModelModal(false)
      setNewModel({ providerId: 'groq', modelId: '', displayName: '' })
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add model')
    }
  }

  const toggleModel = async (m: any, patch: Record<string, any>) => {
    try {
      await api.patch(`/super-admin/ai/models/${m._id}`, patch)
      toast.success(`${m.modelId} updated`)
      load()
    } catch {
      toast.error('Failed to update model')
    }
  }

  const s = data?.summary || {}
  const providers: any[] = data?.providers || []
  const models: any[] = data?.models || []
  const tracesByProvider: any[] = data?.tracesByProvider || []
  const agentRuns: any[] = data?.agentRuns || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Cpu className="h-5 w-5 text-primary" /> Multi-Provider AI Infrastructure & Routing Control Center
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage 29 encrypted LLM & search providers, health checks, circuit breakers, free-first routing policies, models & traces.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setNewModelModal(true)}><Plus className="h-3.5 w-3.5 mr-1" /> Add Model</Button>
          <Button size="sm" variant="outline" onClick={() => setCustomModalOpen(true)}><Plus className="h-3.5 w-3.5 mr-1" /> Add Provider</Button>
          <Button size="sm" onClick={load} disabled={loading}><RefreshCw className={`h-3.5 w-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh</Button>
        </div>
      </div>

      {/* Top AI Metrics */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-6">
        {[
          ['Total Providers', s.providersTotal ?? 0],
          ['Enabled Providers', s.providersEnabled ?? 0],
          ['Verified Healthy', s.providersHealthy ?? 0],
          ['Open Circuits', s.providersCircuitOpen ?? 0],
          ['Enabled Models', `${s.modelsEnabled ?? 0} / ${s.modelsTotal ?? 0}`],
          ['Recent Agent Runs', agentRuns.length],
        ].map(([label, val]) => (
          <Card key={String(label)}>
            <CardContent className="p-3 text-center">
              <p className="text-xl font-bold">{val}</p>
              <p className="text-[11px] text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Global Routing Policy */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> Global AI Routing & Fallback Policy</CardTitle>
          <CardDescription className="text-xs">Paid fallback stays strictly OFF unless explicitly authorized here.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs items-end">
          <div className="space-y-1">
            <Label>Strategy</Label>
            <Select value={strategy} onValueChange={setStrategy}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(data?.strategies || ['free_first', 'quality_first', 'lowest_latency', 'highest_reliability', 'capability_based', 'admin_priority']).map((st: string) => (
                  <SelectItem key={st} value={st} className="capitalize">{st.replace(/_/g, ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Max Fallbacks</Label>
            <Input type="number" min={1} max={12} value={maxFallbackAttempts} onChange={(e) => setMaxFallbackAttempts(e.target.value)} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label>Timeout (ms)</Label>
            <Input type="number" min={3000} value={defaultTimeoutMs} onChange={(e) => setDefaultTimeoutMs(e.target.value)} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label>Cooldown (ms)</Label>
            <Input type="number" min={5000} value={defaultCooldownMs} onChange={(e) => setDefaultCooldownMs(e.target.value)} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label>Circuit Threshold</Label>
            <Input type="number" min={1} value={circuitThreshold} onChange={(e) => setCircuitThreshold(e.target.value)} className="h-8 text-xs" />
          </div>
          <div className="flex flex-col gap-2">
            <label className="flex items-center justify-between gap-2">
              <span>Authorize Paid Fallback</span>
              <Switch checked={allowPaidFallback} onCheckedChange={setAllowPaidFallback} />
            </label>
            <Button size="sm" onClick={saveRouting} className="h-8">Save Routing Policy</Button>
          </div>
        </CardContent>
      </Card>

      {/* Providers Grid */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registered AI Providers ({providers.length})</CardTitle>
          <CardDescription className="text-xs">Complete encrypted key masking (`hint`), health probes without burning token quota, priority ordering, and circuit controls.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 text-xs">
          {providers.map((p) => (
            <div key={p.providerId} className="rounded-lg border p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{p.name}</p>
                  <p className="font-mono text-[10px] text-muted-foreground truncate">{p.providerId} · {p.adapterType}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Badge variant={p.healthStatus === 'healthy' ? 'default' : p.circuitState === 'open' ? 'destructive' : 'outline'} className="text-[10px]">
                    {p.circuitState === 'open' ? 'OPEN CIRCUIT' : p.healthStatus}
                  </Badge>
                  <Switch checked={Boolean(p.enabled)} onCheckedChange={(v) => updateProvider(p.providerId, { enabled: v })} />
                </div>
              </div>

              <div className="text-[11px] text-muted-foreground space-y-0.5">
                <p className="truncate">Endpoint: {p.endpoint || 'Requires config'}</p>
                <p>Credential: <strong className="text-foreground">{p.hasCredential ? (p.keyHint || 'Configured') : 'Missing'}</strong> ({p.credentialSource})</p>
                <p>Priority: <strong>{p.priority}</strong> · Tier: <strong>{p.isFreeTier ? 'Free' : 'Paid'}</strong> · Req: {p.stats?.totalRequests ?? 0} (Fail: {p.stats?.failures ?? 0})</p>
                {p.lastError && <p className="text-destructive line-clamp-2">Last error: {p.lastError}</p>}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" disabled={testingId === p.providerId} onClick={() => testProvider(p.providerId)}>
                  <Play className="h-3 w-3" /> {testingId === p.providerId ? 'Testing...' : 'Test Health'}
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => { setCredTarget(p); setCredKey(''); setCredAccountId(''); }}>
                  <KeyRound className="h-3 w-3" /> Rotate Key
                </Button>
                {p.circuitState === 'open' && (
                  <Button size="sm" variant="ghost" className="h-7 text-[11px] gap-1" onClick={() => resetCircuit(p.providerId)}>
                    <RotateCcw className="h-3 w-3" /> Reset
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Models & Traces */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Models Registry ({models.length})</CardTitle></CardHeader>
          <CardContent className="space-y-1.5 text-xs max-h-80 overflow-y-auto">
            {models.map((m) => (
              <div key={m._id} className="flex items-center justify-between border rounded px-2.5 py-1.5 gap-2">
                <div className="min-w-0">
                  <p className="font-mono font-semibold truncate">{m.providerId} / {m.modelId}</p>
                  <p className="text-[10px] text-muted-foreground">{m.displayName} · {m.freeTierEligible ? 'Free' : 'Paid'} {m.isDefault ? '· DEFAULT' : ''}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="ghost" className="h-6 text-[10px]" onClick={() => toggleModel(m, { isDefault: true })}>Set Default</Button>
                  <Switch checked={Boolean(m.enabled)} onCheckedChange={(v) => toggleModel(m, { enabled: v })} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Activity className="h-4 w-4 text-primary" /> Provider Request Distribution & Recent Runs</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-xs max-h-80 overflow-y-auto">
            {tracesByProvider.length === 0 ? (
              <p className="text-muted-foreground">No routed AI traces recorded in window yet.</p>
            ) : (
              tracesByProvider.map((t: any) => (
                <div key={String(t._id)} className="flex justify-between border rounded px-2.5 py-1.5">
                  <span className="font-semibold capitalize">{t._id || 'none'}</span>
                  <span className="font-mono">{t.requests} req · avg {Math.round(t.avgLatencyMs || 0)}ms · {t.tokensIn + t.tokensOut} tok</span>
                </div>
              ))
            )}
            <div className="border-t pt-2 space-y-1.5">
              <p className="font-semibold">Recent Orchestrated Workflow Runs</p>
              {agentRuns.slice(0, 8).map((r: any) => (
                <div key={r.runId} className="border rounded px-2.5 py-1.5 flex justify-between gap-2">
                  <span className="truncate">{r.workflowType} ({(r.platforms || []).join(', ')})</span>
                  <Badge variant={r.status === 'completed' ? 'default' : 'destructive'} className="text-[10px]">{r.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rotate Credential Modal */}
      <Dialog open={Boolean(credTarget)} onOpenChange={(o) => !o && setCredTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Credential — {credTarget?.name}</DialogTitle>
            <DialogDescription>Keys are AES-256-GCM encrypted before storage and never returned in full via API responses. Leave blank to clear DB override and fall back to server `.env`.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="space-y-1"><Label>API Key / Token</Label><Input type="password" value={credKey} onChange={(e) => setCredKey(e.target.value)} placeholder="Paste new API key..." /></div>
            {credTarget?.compositeAccountEnvVar && (
              <div className="space-y-1"><Label>Account ID</Label><Input value={credAccountId} onChange={(e) => setCredAccountId(e.target.value)} placeholder="Cloudflare Account ID" /></div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCredTarget(null)}>Cancel</Button>
            <Button onClick={saveCredentials}>Encrypt &amp; Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Custom Provider Modal */}
      <Dialog open={customModalOpen} onOpenChange={setCustomModalOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Custom OpenAI-Compatible Provider</DialogTitle></DialogHeader>
          <div className="space-y-2.5 text-xs">
            <div className="space-y-1"><Label>Provider ID</Label><Input value={newProv.providerId} onChange={(e) => setNewProv((p) => ({ ...p, providerId: e.target.value }))} placeholder="my_gateway" /></div>
            <div className="space-y-1"><Label>Display Name</Label><Input value={newProv.name} onChange={(e) => setNewProv((p) => ({ ...p, name: e.target.value }))} placeholder="My Custom Gateway" /></div>
            <div className="space-y-1"><Label>Base Endpoint URL</Label><Input value={newProv.endpoint} onChange={(e) => setNewProv((p) => ({ ...p, endpoint: e.target.value }))} placeholder="https://api.example.com/v1" /></div>
            <div className="space-y-1"><Label>API Key (Optional)</Label><Input type="password" value={newProv.apiKey} onChange={(e) => setNewProv((p) => ({ ...p, apiKey: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCustomModalOpen(false)}>Cancel</Button>
            <Button onClick={createCustomProvider}>Create Provider</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Model Modal */}
      <Dialog open={newModelModal} onOpenChange={setNewModelModal}>
        <DialogContent>
          <DialogHeader><DialogTitle>Register AI Model</DialogTitle></DialogHeader>
          <div className="space-y-2.5 text-xs">
            <div className="space-y-1">
              <Label>Provider</Label>
              <Select value={newModel.providerId} onValueChange={(v) => setNewModel((m) => ({ ...m, providerId: v }))}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {providers.map((p) => <SelectItem key={p.providerId} value={p.providerId}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Model ID</Label><Input value={newModel.modelId} onChange={(e) => setNewModel((m) => ({ ...m, modelId: e.target.value }))} placeholder="llama-3.3-70b-versatile" /></div>
            <div className="space-y-1"><Label>Display Name</Label><Input value={newModel.displayName} onChange={(e) => setNewModel((m) => ({ ...m, displayName: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewModelModal(false)}>Cancel</Button>
            <Button onClick={createModel}>Save Model</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
