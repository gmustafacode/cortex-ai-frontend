import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Users, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

export default function Competitors() {
  const [competitors, setCompetitors] = useState<any[]>([])
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [platform, setPlatform] = useState('linkedin')
  const [followers, setFollowers] = useState('')

  const load = () => {
    api.get('/competitors').then((r) => setCompetitors(r.data?.competitors || [])).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const add = async () => {
    if (!name.trim() || !handle.trim()) return toast.error('Name and handle required')
    try {
      await api.post('/competitors', {
        name: name.trim(),
        handle: handle.trim(),
        platform,
        followers: followers ? Number(followers) : null,
      })
      setName(''); setHandle(''); setFollowers('')
      toast.success('Competitor added')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add competitor')
    }
  }

  const remove = async (id: string) => {
    try {
      await api.delete(`/competitors/${id}`)
      setCompetitors((prev) => prev.filter((c) => c._id !== id))
      toast.success('Competitor removed')
    } catch {
      toast.error('Delete failed')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Users className="h-6 w-6 text-primary" /> Competitor Tracking</h1>
        <p className="text-sm text-muted-foreground">Benchmark competitor handles and snapshots honestly (manual snapshots recorded until external listening APIs are connected).</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Track Competitor</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-5">
          <Input placeholder="Brand name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="@handle" value={handle} onChange={(e) => setHandle(e.target.value)} />
          <select className="border rounded-md px-3 py-2 text-sm bg-background" value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {['linkedin', 'instagram', 'facebook', 'x', 'tiktok', 'youtube', 'threads'].map((p) => (
              <option key={p} value={p}>{p.toUpperCase()}</option>
            ))}
          </select>
          <Input type="number" placeholder="Followers (optional)" value={followers} onChange={(e) => setFollowers(e.target.value)} />
          <Button onClick={add}><Plus className="h-4 w-4 mr-1" /> Add</Button>
        </CardContent>
      </Card>

      {competitors.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No competitors tracked yet.</CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {competitors.map((c) => {
            const latest = c.snapshots?.[c.snapshots.length - 1]
            return (
              <Card key={c._id}>
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <CardTitle>{c.name}</CardTitle>
                    <CardDescription>{c.handle} · <Badge variant="outline" className="ml-1">{c.platform}</Badge></CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => remove(c._id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {latest ? (
                    <div className="flex gap-4">
                      <span>Followers: <strong className="text-foreground">{latest.followers ?? '—'}</strong></span>
                      <span>Source: <Badge variant="outline">{latest.source}</Badge></span>
                    </div>
                  ) : (
                    <span>No snapshots recorded yet.</span>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
