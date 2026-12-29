import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Rss, RefreshCw, Plus, Trash2, Pause, Play } from 'lucide-react'
import { toast } from 'sonner'

export default function Autopost() {
  const [feeds, setFeeds] = useState<any[]>([])
  const [name, setName] = useState('')
  const [feedUrl, setFeedUrl] = useState('')
  const [platforms, setPlatforms] = useState('linkedin,x')
  const [syncingId, setSyncingId] = useState<string | null>(null)

  const load = () => {
    api.get('/autopost').then((r) => setFeeds(r.data?.feeds || [])).catch(() => {})
  }

  useEffect(() => { load() }, [])

  const createFeed = async () => {
    if (!name.trim() || !feedUrl.trim()) return toast.error('Name and RSS URL are required')
    try {
      await api.post('/autopost', {
        name,
        feedUrl,
        platforms: platforms.split(',').map((p) => p.trim().toLowerCase()).filter(Boolean),
      })
      toast.success('RSS Autopost feed added')
      setName('')
      setFeedUrl('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add feed')
    }
  }

  const syncFeed = async (id: string) => {
    setSyncingId(id)
    try {
      const res = await api.post(`/autopost/${id}/sync`)
      toast.success(`Imported ${res.data?.createdCount || 0} item(s) for approval`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Feed sync failed')
    } finally {
      setSyncingId(null)
    }
  }

  const toggleActive = async (id: string, active: boolean) => {
    await api.post(`/autopost/${id}/active`, { active: !active })
    load()
  }

  const remove = async (id: string) => {
    await api.delete(`/autopost/${id}`)
    toast.success('Feed removed')
    load()
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Rss className="h-6 w-6 text-primary" /> RSS & Blog Autopost</h1>
        <p className="text-sm text-muted-foreground">
          Monitor RSS/Atom feeds and convert new articles into approval-gated drafts in your Queue.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add RSS / Atom Feed</CardTitle>
          <CardDescription>All imported items enter Awaiting Approval so nothing publishes without human review.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <Input placeholder="Feed name (e.g. Engineering Blog)" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="https://example.com/rss.xml" value={feedUrl} onChange={(e) => setFeedUrl(e.target.value)} />
          <div className="flex gap-2">
            <Input placeholder="linkedin,x" value={platforms} onChange={(e) => setPlatforms(e.target.value)} />
            <Button onClick={createFeed} className="gap-1 shrink-0"><Plus className="h-4 w-4" /> Add</Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {feeds.map((f) => (
          <Card key={f._id}>
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{f.name}</span>
                  <Badge variant={f.isActive ? 'default' : 'secondary'}>{f.isActive ? 'Active' : 'Paused'}</Badge>
                  <Badge variant="outline" className="text-[10px]">{f.itemsImported || 0} imported</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{f.feedUrl}</p>
                {f.lastError && <p className="text-xs text-destructive">{f.lastError}</p>}
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => syncFeed(f._id)} disabled={syncingId === f._id} className="gap-1 text-xs">
                  <RefreshCw className={`h-3.5 w-3.5 ${syncingId === f._id ? 'animate-spin' : ''}`} /> Sync Now
                </Button>
                <Button size="sm" variant="ghost" onClick={() => toggleActive(f._id, f.isActive)}>
                  {f.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(f._id)}>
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
