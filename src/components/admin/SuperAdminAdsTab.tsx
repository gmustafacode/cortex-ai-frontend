import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { KeyRound, Loader2, PlayCircle, RefreshCw, Snowflake, Stethoscope } from 'lucide-react'
import { toast } from 'sonner'

export function SuperAdminAdsTab() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [credTarget, setCredTarget] = useState<any>(null)
  const [credValues, setCredValues] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [testingKey, setTestingKey] = useState<string | null>(null)
  const [diag, setDiag] = useState<any>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/super-admin/ads/overview')
      setData(res.data)
    } catch {
      toast.error('Failed to load Super Admin Ads Governance')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const saveCredentials = async () => {
    if (!credTarget) return
    setSaving(true)
    try {
      await api.put(`/super-admin/ads/providers/${credTarget.key}/credentials`, { credentials: credValues })
      toast.success(`${credTarget.label}: Encrypted credentials stored`)
      setCredTarget(null)
      setCredValues({})
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save credentials')
    } finally {
      setSaving(false)
    }
  }

  const testProvider = async (p: any) => {
    setTestingKey(p.key)
    try {
      const res = await api.post(`/super-admin/ads/providers/${p.key}/test`)
      setDiag(res.data?.diagnostic || null)
      toast.success(`${p.label} diagnostics completed`)
      load()
    } catch {
      toast.error('Diagnostics failed')
    } finally {
      setTestingKey(null)
    }
  }

  const toggleFreeze = async (p: any) => {
    const freeze = p.status !== 'MAINTENANCE' && p.isEnabled !== false
    try {
      await api.post(`/super-admin/ads/providers/${p.key}/freeze`, { frozen: freeze })
      toast.success(`${p.label} ${freeze ? 'frozen' : 'resumed'}`)
      load()
    } catch {
      toast.error('Failed to toggle Ads provider freeze')
    }
  }

  if (loading) return <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>

  const s = data?.summary || {}
  const providers = data?.providers || []
  const logs = data?.recentAuditLogs || []

  return (
    <div className="space-y-4">
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        {[
          ['Ad Connections', s.activeConnections ?? 0],
          ['Ad Accounts', s.totalAccounts ?? 0],
          ['Ad Campaigns', s.totalCampaigns ?? 0],
          ['Configured Providers', `${s.configuredProvidersCount ?? 0} / ${providers.length}`],
        ].map(([label, val]) => (
          <Card key={String(label)}>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{val}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {diag && (
        <div className="rounded-lg border bg-muted/40 p-3 text-xs flex justify-between items-center gap-2">
          <span>
            <strong>{diag.label}:</strong> {diag.message} (Connected Accounts: {diag.connectedAccounts})
          </span>
          <Button size="sm" variant="ghost" className="h-6 text-[11px]" onClick={() => setDiag(null)}>Dismiss</Button>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Paid Advertising Providers &amp; Encrypted Credentials (9 Networks)</CardTitle>
            <CardDescription className="text-xs">Manage Marketing API keys, readiness tests &amp; emergency freezes independently of organic social.</CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={load} className="h-8 text-xs gap-1">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 text-xs">
          {providers.map((p: any) => (
            <div key={p.key} className="border rounded-lg p-3.5 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{p.label}</p>
                    <p className="text-[11px] text-muted-foreground font-mono">{p.key} · {p.apiVersion}</p>
                  </div>
                  <Badge variant={p.status === 'MAINTENANCE' || !p.isEnabled ? 'destructive' : p.configured ? 'default' : 'outline'} className="text-[10px]">
                    {p.status === 'MAINTENANCE' || !p.isEnabled ? 'FROZEN' : p.configured ? 'READY' : 'KEYS REQ'}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-2">{p.approvalRequirements}</p>
                <p className="text-[10px] font-mono text-muted-foreground truncate">Env: {(p.envVars || []).join(', ')}</p>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => testProvider(p)} disabled={testingKey === p.key}>
                  <Stethoscope className="h-3 w-3" /> Test
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => { setCredTarget(p); setCredValues({}) }}>
                  <KeyRound className="h-3 w-3" /> Keys
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => toggleFreeze(p)}>
                  {p.status === 'MAINTENANCE' || !p.isEnabled ? <><PlayCircle className="h-3 w-3" /> Resume</> : <><Snowflake className="h-3 w-3" /> Freeze</>}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Global Advertising Audit Trail ({logs.length})</CardTitle></CardHeader>
        <CardContent className="space-y-1.5 text-xs max-h-72 overflow-auto">
          {logs.map((l: any) => (
            <div key={l._id} className="border-b pb-1.5 flex justify-between gap-2">
              <span className="font-mono">
                <strong>{l.action}</strong> ({l.provider || 'global'}) · Workspace {l.workspaceOwnerId}
              </span>
              <span className="text-muted-foreground">{l.actorEmail || l.actorUserId} · {new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={Boolean(credTarget)} onOpenChange={(o) => !o && setCredTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configure {credTarget?.label} Credentials</DialogTitle>
            <DialogDescription>Values are encrypted with AES-256-GCM before storage and masked on read.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            {(credTarget?.envVars || []).map((rawVar: string) => {
              const cleanKey = rawVar.split(' ')[0]
              return (
                <div key={cleanKey} className="space-y-1">
                  <div className="flex justify-between">
                    <Label className="font-mono text-[11px]">{cleanKey}</Label>
                    {credTarget?.credentialHints?.[cleanKey] && (
                      <span className="text-[10px] text-emerald-600 font-mono">Stored: {credTarget.credentialHints[cleanKey]}</span>
                    )}
                  </div>
                  <Input
                    type={/SECRET|TOKEN|KEY/i.test(cleanKey) ? 'password' : 'text'}
                    placeholder={`Enter ${cleanKey}`}
                    value={credValues[cleanKey] || ''}
                    onChange={(e) => setCredValues((prev) => ({ ...prev, [cleanKey]: e.target.value }))}
                    className="h-8 text-xs font-mono"
                  />
                </div>
              )
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCredTarget(null)}>Cancel</Button>
            <Button onClick={saveCredentials} disabled={saving}>{saving ? 'Saving…' : 'Encrypt & Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
