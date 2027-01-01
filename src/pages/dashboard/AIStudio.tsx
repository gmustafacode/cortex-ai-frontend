import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getPlatformLabel, UNIVERSAL_PLATFORM_IDS } from '@/lib/platforms'
import { Sparkles, Loader2, Trash2, Plus, Copy, RefreshCw, Activity } from 'lucide-react'
import { toast } from 'sonner'

interface Template {
  _id: string
  name: string
  category: string
  platform: string
  promptTemplate: string
  tone: string
}

interface AiOptionModel {
  id: string
  providerId: string
  displayName: string
}

interface AiAgentRun {
  _id: string
  workflowName: string
  status: string
  selectedProvider?: string
  selectedModel?: string
  fallbackCount?: number
  latencyMs?: number
  error?: string
  createdAt: string
}

export default function AIStudio() {
  const [topic, setTopic] = useState('')
  const [platform, setPlatform] = useState('linkedin')
  const [tone, setTone] = useState('Professional')
  const [preferredModel, setPreferredModel] = useState('auto')
  const [outputLength, setOutputLength] = useState('medium')
  const [language, setLanguage] = useState('English')
  const [models, setModels] = useState<AiOptionModel[]>([])
  const [runs, setRuns] = useState<AiAgentRun[]>([])
  const [statusNote, setStatusNote] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [output, setOutput] = useState('')
  const [templates, setTemplates] = useState<Template[]>([])
  const [tplName, setTplName] = useState('')
  const [tplPrompt, setTplPrompt] = useState('')

  const loadTemplates = () => {
    api.get('/templates').then((r) => setTemplates(r.data?.templates || [])).catch(() => {})
  }
  const loadAiWorkspaceData = () => {
    api.get('/ai/options')
      .then((r) => {
        if (Array.isArray(r.data?.models)) setModels(r.data.models)
        const prefs = r.data?.preferences
        if (prefs?.preferredAiModel) setPreferredModel(prefs.preferredAiModel)
        if (prefs?.aiOutputLength) setOutputLength(prefs.aiOutputLength)
        if (prefs?.aiLanguage) setLanguage(prefs.aiLanguage)
        if (prefs?.contentTone) setTone(prefs.contentTone)
      })
      .catch(() => {})
    api.get('/ai/runs?limit=8')
      .then((r) => { if (Array.isArray(r.data?.runs)) setRuns(r.data.runs) })
      .catch(() => {})
  }
  useEffect(() => {
    loadTemplates()
    loadAiWorkspaceData()
  }, [])

  const generate = async () => {
    if (!topic.trim()) return toast.error('Enter a topic first')
    setGenerating(true)
    setStatusNote('Routing request through centralized AI router…')
    try {
      const res = await api.post('/ai/generate', {
        topic,
        platform,
        tone,
        outputLength,
        language,
        preferredModel: preferredModel !== 'auto' ? preferredModel : undefined,
      })
      setOutput(res.data?.content || res.data?.post || res.data?.text || JSON.stringify(res.data))
      setStatusNote(
        res.data?.statusMessage ||
        `Completed via ${res.data?.provider || 'AI router'} (${res.data?.model || 'auto'})${res.data?.fallbackUsed ? ' — automatic fallback used' : ''}`
      )
      loadAiWorkspaceData()
      toast.success('Content generated')
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Generation failed'
      setStatusNote(msg)
      toast.error(msg)
    } finally {
      setGenerating(false)
    }
  }

  const saveTemplate = async () => {
    if (!tplName.trim() || !tplPrompt.trim()) return toast.error('Name and prompt required')
    try {
      await api.post('/templates', { name: tplName, promptTemplate: tplPrompt, platform, tone, category: 'post' })
      setTplName(''); setTplPrompt('')
      toast.success('Template saved')
      loadTemplates()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save template')
    }
  }

  const removeTemplate = async (id: string) => {
    try {
      await api.delete(`/templates/${id}`)
      setTemplates((prev) => prev.filter((t) => t._id !== id))
      toast.success('Template removed')
    } catch {
      toast.error('Failed to delete template')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" /> AI Studio
        </h1>
        <p className="text-muted-foreground text-sm">Generate platform-adapted content and manage reusable prompt templates. All AI output requires human approval before publishing.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Content Generator</CardTitle>
            <CardDescription>Routes across Cortex AI&apos;s centralized multi-provider model router with automatic fallback.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="Topic or campaign angle..." value={topic} onChange={(e) => setTopic(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <select className="border rounded-md px-3 py-2 text-sm bg-background" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                {UNIVERSAL_PLATFORM_IDS.map((p) => (
                  <option key={p} value={p}>{getPlatformLabel(p)}</option>
                ))}
              </select>
              <Input placeholder="Tone (e.g. Professional)" value={tone} onChange={(e) => setTone(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Select value={preferredModel} onValueChange={setPreferredModel}>
                <SelectTrigger className="h-9 text-xs bg-background"><SelectValue placeholder="Model" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Automatic Router</SelectItem>
                  {models.slice(0, 20).map((m) => (
                    <SelectItem key={`${m.providerId}:${m.id}`} value={m.id}>
                      {m.displayName || m.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={outputLength} onValueChange={setOutputLength}>
                <SelectTrigger className="h-9 text-xs bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="short">Short</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="long">Long</SelectItem>
                </SelectContent>
              </Select>
              <Input className="h-9 text-xs" placeholder="Language" value={language} onChange={(e) => setLanguage(e.target.value)} />
            </div>
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              Generate Draft
            </Button>
            {statusNote && (
              <p className="text-xs text-muted-foreground rounded-md border bg-muted/40 px-3 py-2">{statusNote}</p>
            )}
            {output && (
              <div className="space-y-2">
                <Textarea rows={8} value={output} onChange={(e) => setOutput(e.target.value)} />
                <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(output); toast.success('Copied') }}>
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Prompt Templates</CardTitle>
            <CardDescription>Save repeatable prompts for your workspace</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 border-b pb-4">
              <Input placeholder="Template name" value={tplName} onChange={(e) => setTplName(e.target.value)} />
              <Textarea rows={3} placeholder="Prompt instructions..." value={tplPrompt} onChange={(e) => setTplPrompt(e.target.value)} />
              <Button size="sm" onClick={saveTemplate}><Plus className="h-4 w-4 mr-1" /> Save Template</Button>
            </div>
            {templates.length === 0 ? (
              <p className="text-sm text-muted-foreground">No templates yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {templates.map((t) => (
                  <div key={t._id} className="flex items-start justify-between rounded-md border p-3 gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm truncate">{t.name}</p>
                        <Badge variant="outline">{t.platform}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{t.promptTemplate}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="sm" onClick={() => setTopic(t.promptTemplate)}>Use</Button>
                      <Button variant="ghost" size="sm" onClick={() => removeTemplate(t._id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent AI Workflow & Agent Execution History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> Recent AI Generation &amp; Workflow Runs
            </CardTitle>
            <CardDescription>Live persisted records of orchestrated content and SEO runs in your workspace.</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={loadAiWorkspaceData}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <p className="text-xs text-muted-foreground">No AI workflow runs recorded yet in this workspace.</p>
          ) : (
            <div className="space-y-2">
              {runs.map((r) => (
                <div key={r._id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Badge variant={r.status === 'completed' ? 'secondary' : r.status === 'failed' ? 'destructive' : 'outline'}>
                      {r.status}
                    </Badge>
                    <span className="font-medium truncate">{r.workflowName}</span>
                    {r.selectedModel && <span className="text-muted-foreground font-mono">{r.selectedModel}</span>}
                    {typeof r.fallbackCount === 'number' && r.fallbackCount > 0 && (
                      <Badge variant="outline" className="text-[10px]">Fallback x{r.fallbackCount}</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    {typeof r.latencyMs === 'number' && <span>{r.latencyMs} ms</span>}
                    <span>{new Date(r.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
