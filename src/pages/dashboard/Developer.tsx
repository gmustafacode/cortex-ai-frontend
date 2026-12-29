import { useEffect, useState } from 'react'
import api, { API_URL } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Webhook, KeyRound, Plus, Trash2, Send } from 'lucide-react'
import { toast } from 'sonner'

export default function Developer() {
  const [webhooks, setWebhooks] = useState<any[]>([])
  const [apiKeys, setApiKeys] = useState<any[]>([])
  const [whName, setWhName] = useState('')
  const [whUrl, setWhUrl] = useState('')
  const [keyName, setKeyName] = useState('')
  const [newPlainKey, setNewPlainKey] = useState<string | null>(null)

  const load = () => {
    api.get('/developer/webhooks').then((r) => setWebhooks(r.data?.webhooks || [])).catch(() => {})
    api.get('/developer/api-keys').then((r) => setApiKeys(r.data?.apiKeys || [])).catch(() => {})
  }

  useEffect(() => { load() }, [])

  const createWebhook = async () => {
    if (!whName.trim() || !whUrl.trim()) return toast.error('Name and URL required')
    try {
      await api.post('/developer/webhooks', { name: whName, url: whUrl, source: 'n8n' })
      toast.success('Webhook created')
      setWhName('')
      setWhUrl('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create webhook')
    }
  }

  const testWebhook = async (id: string) => {
    try {
      const res = await api.post(`/developer/webhooks/${id}/test`)
      toast.success(`Webhook delivered (HTTP ${res.data?.statusCode})`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Webhook delivery failed')
    }
  }

  const createApiKey = async () => {
    try {
      const res = await api.post('/developer/api-keys', { name: keyName || 'Workspace API Key' })
      setNewPlainKey(res.data?.plainTextKey || null)
      setKeyName('')
      toast.success('API Key generated — copy it now!')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to generate key')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Webhook className="h-6 w-6 text-primary" /> Webhooks, n8n & Public API</h1>
        <p className="text-sm text-muted-foreground">Connect n8n, Zapier, Make, or custom automation workflows with Cortex AI.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><KeyRound className="h-4 w-4" /> Public API Keys</CardTitle>
          <CardDescription>Use <code>x-api-key</code> header against <code>POST {API_URL}/developer/public/posts</code>.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input placeholder="Key name (e.g. n8n Production)" value={keyName} onChange={(e) => setKeyName(e.target.value)} />
            <Button onClick={createApiKey} className="gap-1 shrink-0"><Plus className="h-4 w-4" /> Generate Key</Button>
          </div>
          {newPlainKey && (
            <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs">
              <p className="font-semibold text-emerald-900">Copy your API key now (shown once):</p>
              <code className="block mt-1 font-mono break-all text-emerald-800">{newPlainKey}</code>
            </div>
          )}
          <div className="space-y-1.5">
            {apiKeys.map((k) => (
              <div key={k._id} className="flex items-center justify-between border rounded px-3 py-2 text-xs">
                <span><strong>{k.name}</strong> · <code>{k.keyPrefix}...</code></span>
                <Button size="icon" variant="ghost" className="text-destructive h-7 w-7" onClick={async () => { await api.delete(`/developer/api-keys/${k._id}`); load() }}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Outbound Webhooks</CardTitle>
          <CardDescription>Receive signed HMAC-SHA256 events (<code>X-Cortex-Signature</code>) on post events.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <Input placeholder="Webhook name" value={whName} onChange={(e) => setWhName(e.target.value)} />
            <Input placeholder="https://n8n.yourdomain.com/webhook/..." value={whUrl} onChange={(e) => setWhUrl(e.target.value)} />
            <Button onClick={createWebhook} className="gap-1"><Plus className="h-4 w-4" /> Add Webhook</Button>
          </div>
          <div className="space-y-2">
            {webhooks.map((w) => (
              <div key={w._id} className="flex flex-wrap items-center justify-between gap-2 border rounded p-3 text-xs">
                <div>
                  <p className="font-semibold">{w.name} <Badge variant="outline" className="ml-1 text-[10px]">{w.source}</Badge></p>
                  <p className="text-muted-foreground">{w.url}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => testWebhook(w._id)}>
                    <Send className="h-3 w-3" /> Test
                  </Button>
                  <Button size="icon" variant="ghost" className="text-destructive h-7 w-7" onClick={async () => { await api.delete(`/developer/webhooks/${w._id}`); load() }}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
