import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Loader2, Trash2, Plus, Copy } from 'lucide-react'
import { toast } from 'sonner'

interface Template {
  _id: string
  name: string
  category: string
  platform: string
  promptTemplate: string
  tone: string
}

export default function AIStudio() {
  const [topic, setTopic] = useState('')
  const [platform, setPlatform] = useState('linkedin')
  const [tone, setTone] = useState('Professional')
  const [generating, setGenerating] = useState(false)
  const [output, setOutput] = useState('')
  const [templates, setTemplates] = useState<Template[]>([])
  const [tplName, setTplName] = useState('')
  const [tplPrompt, setTplPrompt] = useState('')

  const loadTemplates = () => {
    api.get('/templates').then((r) => setTemplates(r.data?.templates || [])).catch(() => {})
  }
  useEffect(() => { loadTemplates() }, [])

  const generate = async () => {
    if (!topic.trim()) return toast.error('Enter a topic first')
    setGenerating(true)
    try {
      const res = await api.post('/ai/generate', { topic, platform, tone })
      setOutput(res.data?.content || res.data?.post || res.data?.text || JSON.stringify(res.data))
      toast.success('Content generated')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Generation failed')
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
            <CardDescription>Uses your configured AI provider chain (Groq / OpenAI / Gemini)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="Topic or campaign angle..." value={topic} onChange={(e) => setTopic(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <select className="border rounded-md px-3 py-2 text-sm bg-background" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                {['linkedin', 'facebook', 'instagram', 'x', 'tiktok', 'youtube', 'threads'].map((p) => (
                  <option key={p} value={p}>{p.toUpperCase()}</option>
                ))}
              </select>
              <Input placeholder="Tone (e.g. Professional)" value={tone} onChange={(e) => setTone(e.target.value)} />
            </div>
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              Generate Draft
            </Button>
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
    </div>
  )
}
