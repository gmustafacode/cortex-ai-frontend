import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ShieldCheck, Snowflake, PlayCircle } from 'lucide-react'
import { toast } from 'sonner'

export default function SuperAdmin() {
  const { isSuperAdmin } = useAuth()
  const [overview, setOverview] = useState<any>(null)
  const [platforms, setPlatforms] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])

  const load = () => {
    api.get('/admin/overview').then((r) => setOverview(r.data)).catch(() => {})
    api.get('/admin/platforms').then((r) => setPlatforms(r.data?.platforms || [])).catch(() => {})
    api.get('/admin/users?limit=25').then((r) => setUsers(r.data?.users || [])).catch(() => {})
    api.get('/admin/audit-logs?limit=20').then((r) => setLogs(r.data?.logs || [])).catch(() => {})
  }

  useEffect(() => {
    if (isSuperAdmin) load()
  }, [isSuperAdmin])

  if (!isSuperAdmin) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <Card><CardContent className="py-12 text-center text-sm text-destructive">Access denied. Super Admin privileges required.</CardContent></Card>
      </div>
    )
  }

  const toggleFreeze = async (key: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE'
    try {
      await api.patch(`/admin/platforms/${key}/status`, {
        status: nextStatus,
        maintenanceMessage: nextStatus === 'MAINTENANCE' ? 'Frozen by Super Admin' : null,
      })
      toast.success(`${key} set to ${nextStatus}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update platform status')
    }
  }

  const toggleUserStatus = async (id: string, status: string) => {
    const next = status === 'suspended' ? 'active' : 'suspended'
    try {
      await api.patch(`/admin/users/${id}/status`, { status: next })
      toast.success(`User ${next}`)
      load()
    } catch {
      toast.error('Failed to update user')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-primary" /> Super Admin Console</h1>
        <p className="text-sm text-muted-foreground">Global platform controls, freeze switches, tenant overview, and security audit trail.</p>
      </div>

      {overview?.metrics && (
        <div className="grid gap-4 grid-cols-2 md:grid-cols-6">
          {[
            ['Users', overview.metrics.users],
            ['Workspaces', overview.metrics.workspaces],
            ['Accounts', overview.metrics.connectedAccounts],
            ['Published', overview.metrics.postsPublished],
            ['Pending', overview.metrics.postsPending],
            ['Needs Action', overview.metrics.postsNeedsAction],
          ].map(([label, val]) => (
            <Card key={String(label)}>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold">{val ?? 0}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Platform Freeze Controls</CardTitle>
          <CardDescription>Freezing a platform blocks publishing directly inside the backend worker.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {platforms.map((p) => (
            <div key={p.key} className="rounded-md border p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{p.label}</span>
                <Badge variant={p.status === 'ACTIVE' ? 'default' : 'destructive'}>{p.status}</Badge>
              </div>
              <Button size="sm" variant={p.status === 'ACTIVE' ? 'outline' : 'default'} onClick={() => toggleFreeze(p.key, p.status)}>
                {p.status === 'ACTIVE' ? <><Snowflake className="h-3.5 w-3.5 mr-1" /> Freeze</> : <><PlayCircle className="h-3.5 w-3.5 mr-1" /> Unfreeze</>}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Users ({users.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto">
            {users.map((u) => (
              <div key={u._id} className="flex items-center justify-between border rounded p-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-medium truncate">{u.name} <Badge variant="outline" className="ml-1">{u.role}</Badge></p>
                  <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => toggleUserStatus(u._id, u.status)}>
                  {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Recent Audit Logs</CardTitle></CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {logs.length === 0 ? (
              <p className="text-muted-foreground">No audit events recorded yet.</p>
            ) : logs.map((l) => (
              <div key={l._id} className="border rounded p-2">
                <div className="flex justify-between font-medium">
                  <span>{l.action}</span>
                  <span className="text-muted-foreground">{l.outcome}</span>
                </div>
                <p className="text-muted-foreground">{l.actorEmail || l.actorId || 'system'} · {new Date(l.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
