import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Users, Trash2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'

interface Member {
  id: string
  name: string
  email: string
  role: string
  workspaceRole?: string
  isOwner: boolean
  status: string
}

const WORKSPACE_ROLE_OPTIONS = [
  'ORG_OWNER',
  'ORG_ADMIN',
  'AGENCY_ADMIN',
  'AD_MANAGER',
  'CREATIVE_DIRECTOR',
  'CLIENT_APPROVER',
  'MANAGER',
  'TEAM_LEAD',
  'EDITOR',
  'CONTRIBUTOR',
  'APPROVER',
  'ANALYST',
  'VIEWER',
]

export default function Team() {
  const [members, setMembers] = useState<Member[]>([])
  const [email, setEmail] = useState('')
  const [workspaceRole, setWorkspaceRole] = useState('EDITOR')

  const load = () => {
    api.get('/team/members').then((r) => setMembers(r.data?.members || [])).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const invite = async () => {
    if (!email.trim()) return toast.error('Email required')
    try {
      await api.post('/team/invite', { email, role: 'ADMIN', workspaceRole })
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
        <h1 className="text-2xl font-bold flex items-center gap-2"><Users className="h-6 w-6 text-primary" /> Team &amp; Role Management</h1>
        <p className="text-sm text-muted-foreground">Invite team members with workspace-scoped RBAC roles strictly isolated to your organization.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Invite Team Member</CardTitle>
          <CardDescription>Added members can only access data inside this workspace.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Input placeholder="colleague@company.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="flex-1 min-w-[200px]" />
          <Select value={workspaceRole} onValueChange={setWorkspaceRole}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              {WORKSPACE_ROLE_OPTIONS.map((r) => (
                <SelectItem key={r} value={r}>{r.replace(/_/g, ' ')}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={invite}><UserPlus className="h-4 w-4 mr-1.5" /> Invite</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Workspace Members ({members.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-md border p-3">
              <div>
                <p className="text-sm font-medium">{m.name} {m.isOwner && <Badge variant="outline" className="ml-1">Owner</Badge>}</p>
                <p className="text-xs text-muted-foreground">{m.email} · {m.status}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{m.workspaceRole || m.role}</Badge>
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
