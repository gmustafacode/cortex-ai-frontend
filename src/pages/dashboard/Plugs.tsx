import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plug, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

export default function Plugs() {
  const [plugs, setPlugs] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [name, setName] = useState('')
  const [platform, setPlatform] = useState('x')
  const [plugType, setPlugType] = useState('add_first_comment')
  const [triggerMetric, setTriggerMetric] = useState('likes')
  const [threshold, setThreshold] = useState('10')
  const [actionContent, setActionContent] = useState('')

  const load = () => {
    api.get('/plugs').then((r) => setPlugs(r.data?.plugs || [])).catch(() => {})
    api.get('/social/accounts').then((r) => setAccounts(Array.isArray(r.data) ? r.data : [])).catch(() => {})
  }

  useEffect(() => { load() }, [])

  const createPlug = async () => {
    if (!name.trim()) return toast.error('Plug name is required')
    try {
      await api.post('/plugs', {
        name,
        platform,
        plugType,
        triggerMetric,
        threshold: Number(threshold) || 0,
        actionContent,
      })
      toast.success('Engagement Plug created')
      setName('')
      setActionContent('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create plug')
    }
  }

  const toggleActive = async (id: string, current: boolean) => {
    await api.patch(`/plugs/${id}`, { isActive: !current })
    load()
  }

  const remove = async (id: string) => {
    await api.delete(`/plugs/${id}`)
    toast.success('Plug removed')
    load()
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Plug className="h-6 w-6 text-primary" /> Engagement Plugs &amp; Triggers
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure automatic follow-up actions (first comments, promo plugs, auto-reposts) when your published posts reach engagement milestones.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create Engagement Plug</CardTitle>
          <CardDescription>Works across connected channels ({accounts.length} active).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label className="text-xs">Plug Name</Label>
              <Input placeholder="e.g. Newsletter CTA Plug" value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['x', 'linkedin', 'facebook', 'instagram', 'threads', 'youtube', 'bluesky'].map((p) => (
                    <SelectItem key={p} value={p}>{p.toUpperCase()}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Action Type</Label>
              <Select value={plugType} onValueChange={setPlugType}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="add_first_comment">Add First Comment</SelectItem>
                  <SelectItem value="auto_reply">Auto-Reply Follow-Up</SelectItem>
                  <SelectItem value="auto_repost">Auto-Repost</SelectItem>
                  <SelectItem value="auto_dm">Keyword DM Reply</SelectItem>
                  <SelectItem value="engagement_boost">Engagement Boost</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Trigger</Label>
                <Select value={triggerMetric} onValueChange={setTriggerMetric}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="likes">Likes</SelectItem>
                    <SelectItem value="comments">Comments</SelectItem>
                    <SelectItem value="reposts">Reposts</SelectItem>
                    <SelectItem value="views">Views</SelectItem>
                    <SelectItem value="immediate">Immediate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Threshold</Label>
                <Input type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} className="mt-1" />
              </div>
            </div>
          </div>

          <div>
            <Label className="text-xs">Plug Message / Comment Body</Label>
            <Textarea
              placeholder="e.g. Subscribe to our weekly digest: https://..."
              value={actionContent}
              onChange={(e) => setActionContent(e.target.value)}
              className="mt-1"
            />
          </div>

          <Button size="sm" onClick={createPlug} className="gap-1.5">
            <Plus className="h-4 w-4" /> Create Plug
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {plugs.length === 0 ? (
          <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No engagement plugs configured yet.</CardContent></Card>
        ) : plugs.map((plug) => (
          <Card key={plug._id}>
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{plug.name}</span>
                  <Badge variant="outline" className="uppercase text-[10px]">{plug.platform}</Badge>
                  <Badge variant="secondary" className="text-[10px]">{plug.plugType.replace(/_/g, ' ')}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Trigger: {plug.triggerMetric === 'immediate' ? 'Immediate after publish' : `When ${plug.triggerMetric} ≥ ${plug.threshold}`} · {plug.actionContent || 'No body text'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={Boolean(plug.isActive)} onCheckedChange={() => toggleActive(plug._id, Boolean(plug.isActive))} />
                <Button size="icon" variant="ghost" className="text-destructive h-8 w-8" onClick={() => remove(plug._id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
