import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Users, Trash2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'

interface Member {
  id: string
  name: string
  email: string
  role: string
  isOwner: boolean
  status: string
}

export default function Team() {
  const [members, setMembers] = useState<Member[]>([])
  const [email, setEmail] = useState('')

  const load = () => {
    api.get('/team/members').then((r) => setMembers(r.data?.members || [])).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const invite = async () => {
    if (!email.trim()) return toast.error('Email required')
    try {
      await api.post('/team/invite', { email, role: 'ADMIN' })
      setEmail('')
      toast.success('Member invited to workspace')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Invite failed')
    }
  }

  const remove = async (id: string) => {
    try {
      await api.delete(`/team/members/${id}`)
      setMembers((prev) => prev.filter((m) => m.id !== id))
      toast.success('Member removed')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Remove failed')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Users className="h-6 w-6 text-primary" /> Team Management</h1>
        <p className="text-sm text-muted-foreground">Invite workspace admins strictly scoped to your own organization data.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invite Member</CardTitle>
          <CardDescription>Added members can manage content and connected accounts in this workspace only.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Input placeholder="colleague@company.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button onClick={invite}><UserPlus className="h-4 w-4 mr-1.5" /> Invite</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Workspace Members ({members.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-md border p-3">
              <div>
                <p className="text-sm font-medium">{m.name} {m.isOwner && <Badge variant="outline" className="ml-1">Owner</Badge>}</p>
                <p className="text-xs text-muted-foreground">{m.email} · {m.status}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{m.role}</Badge>
                {!m.isOwner && (
                  <Button variant="ghost" size="sm" onClick={() => remove(m.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
