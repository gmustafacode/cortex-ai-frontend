import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Megaphone, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface Campaign {
  _id: string
  name: string
  objective: string
  status: string
  platforms: string[]
  stats: { total: number; published: number; scheduled: number; failed: number }
}

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [name, setName] = useState('')
  const [objective, setObjective] = useState('')

  const load = () => {
    api.get('/campaigns').then((r) => setCampaigns(r.data?.campaigns || [])).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const create = async () => {
    if (!name.trim()) return toast.error('Campaign name required')
    try {
      await api.post('/campaigns', { name, objective, status: 'active' })
      setName(''); setObjective('')
      toast.success('Campaign created')
      load()
    } catch {
      toast.error('Failed to create campaign')
    }
  }

  const remove = async (id: string) => {
    try {
      await api.delete(`/campaigns/${id}`)
      setCampaigns((prev) => prev.filter((c) => c._id !== id))
      toast.success('Campaign deleted')
    } catch {
      toast.error('Delete failed')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Megaphone className="h-6 w-6 text-primary" /> Campaigns</h1>
        <p className="text-sm text-muted-foreground">Organize marketing initiatives and track real post-execution rollups.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>New Campaign</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder="Campaign name" value={name} onChange={(e) => setName(e.target.value)} />
          <Textarea placeholder="Objective and target outcome..." value={objective} onChange={(e) => setObjective(e.target.value)} />
          <Button onClick={create}><Plus className="h-4 w-4 mr-1" /> Create Campaign</Button>
        </CardContent>
      </Card>

      {campaigns.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No campaigns yet.</CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {campaigns.map((c) => (
            <Card key={c._id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle>{c.name}</CardTitle>
                  <CardDescription>{c.objective || 'No objective set'}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{c.status}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => remove(c._id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded border p-2"><p className="font-bold text-base">{c.stats?.total || 0}</p><p className="text-muted-foreground">Total</p></div>
                <div className="rounded border p-2"><p className="font-bold text-base">{c.stats?.published || 0}</p><p className="text-muted-foreground">Published</p></div>
                <div className="rounded border p-2"><p className="font-bold text-base">{c.stats?.scheduled || 0}</p><p className="text-muted-foreground">Scheduled</p></div>
                <div className="rounded border p-2"><p className="font-bold text-base">{c.stats?.failed || 0}</p><p className="text-muted-foreground">Failed</p></div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
