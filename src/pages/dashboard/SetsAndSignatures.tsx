import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Checkbox } from '@/components/ui/checkbox'
import { Layers, FileSignature, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

export default function SetsAndSignatures() {
  const [sets, setSets] = useState<any[]>([])
  const [signatures, setSignatures] = useState<any[]>([])

  const [setName, setSetName] = useState('')
  const [setContent, setSetContent] = useState('')

  const [sigName, setSigName] = useState('')
  const [sigContent, setSigContent] = useState('')
  const [sigDefault, setSigDefault] = useState(false)

  const load = () => {
    api.get('/content-tools/sets').then((r) => setSets(r.data?.sets || [])).catch(() => {})
    api.get('/content-tools/signatures').then((r) => setSignatures(r.data?.signatures || [])).catch(() => {})
  }

  useEffect(() => { load() }, [])

  const createSet = async () => {
    if (!setName.trim()) return toast.error('Set name is required')
    try {
      await api.post('/content-tools/sets', { name: setName, content: setContent, isEvergreen: true })
      toast.success('Content Set saved')
      setSetName('')
      setSetContent('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save set')
    }
  }

  const deleteSet = async (id: string) => {
    await api.delete(`/content-tools/sets/${id}`)
    toast.success('Set deleted')
    load()
  }

  const createSignature = async () => {
    if (!sigName.trim() || !sigContent.trim()) return toast.error('Name and content required')
    try {
      await api.post('/content-tools/signatures', { name: sigName, content: sigContent, isDefault: sigDefault })
      toast.success('Signature saved')
      setSigName('')
      setSigContent('')
      setSigDefault(false)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save signature')
    }
  }

  const deleteSignature = async (id: string) => {
    await api.delete(`/content-tools/signatures/${id}`)
    toast.success('Signature deleted')
    load()
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Layers className="h-6 w-6 text-primary" /> Content Sets & Signatures</h1>
        <p className="text-sm text-muted-foreground">Manage reusable evergreen content collections and post signatures.</p>
      </div>

      <Tabs defaultValue="sets" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sets">Content Sets ({sets.length})</TabsTrigger>
          <TabsTrigger value="signatures">Signatures ({signatures.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="sets" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">New Content Set</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="Set name (e.g. Weekly Product Tips)" value={setName} onChange={(e) => setSetName(e.target.value)} />
              <Textarea placeholder="Reusable post copy or prompts..." value={setContent} onChange={(e) => setSetContent(e.target.value)} />
              <Button size="sm" onClick={createSet} className="gap-1.5"><Plus className="h-4 w-4" /> Save Content Set</Button>
            </CardContent>
          </Card>
          <div className="grid gap-3 md:grid-cols-2">
            {sets.map((s) => (
              <Card key={s._id}>
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm">{s.name}</CardTitle>
                    <CardDescription className="text-xs">{s.isEvergreen ? 'Evergreen' : 'One-time'}</CardDescription>
                  </div>
                  <Button size="icon" variant="ghost" className="text-destructive h-7 w-7" onClick={() => deleteSet(s._id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground whitespace-pre-wrap">{s.content || '—'}</CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="signatures" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><FileSignature className="h-4 w-4" /> New Post Signature</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="Signature name (e.g. Newsletter CTA)" value={sigName} onChange={(e) => setSigName(e.target.value)} />
              <Textarea placeholder="e.g. Follow @cortexai for daily AI workflows." value={sigContent} onChange={(e) => setSigContent(e.target.value)} />
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox checked={sigDefault} onCheckedChange={(v) => setSigDefault(Boolean(v))} />
                Set as workspace default signature
              </label>
              <Button size="sm" onClick={createSignature} className="gap-1.5"><Plus className="h-4 w-4" /> Save Signature</Button>
            </CardContent>
          </Card>
          <div className="grid gap-3 md:grid-cols-2">
            {signatures.map((sig) => (
              <Card key={sig._id}>
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm">{sig.name}</CardTitle>
                    {sig.isDefault && <Badge className="text-[10px]">Default</Badge>}
                  </div>
                  <Button size="icon" variant="ghost" className="text-destructive h-7 w-7" onClick={() => deleteSignature(sig._id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground whitespace-pre-wrap">{sig.content}</CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
