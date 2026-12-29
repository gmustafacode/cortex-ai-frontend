import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ShieldCheck, Snowflake, PlayCircle, Infinity as InfinityIcon, Search, RefreshCw, Ban, Trash2, Plus, Sliders } from 'lucide-react'
import { toast } from 'sonner'

export default function SuperAdmin() {
  const { isSuperAdmin } = useAuth()
  const [overview, setOverview] = useState<any>(null)
  const [platforms, setPlatforms] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [plans, setPlans] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [availablePerms, setAvailablePerms] = useState<Record<string, Record<string, string>>>({})
  const [payments, setPayments] = useState<any[]>([])
  const [coupons, setCoupons] = useState<any[]>([])
  const [pubLogs, setPubLogs] = useState<any[]>([])
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [search, setSearch] = useState('')

  // Quota Override Dialog
  const [quotaUser, setQuotaUser] = useState<any>(null)
  const [unlimitedPosts, setUnlimitedPosts] = useState(false)
  const [unlimitedAi, setUnlimitedAi] = useState(false)
  const [postsPerMonth, setPostsPerMonth] = useState('30')
  const [dailyPosts, setDailyPosts] = useState('')
  const [weeklyPosts, setWeeklyPosts] = useState('')
  const [aiCallsPerMonth, setAiCallsPerMonth] = useState('100')
  const [selectedPlan, setSelectedPlan] = useState('free')
  const [complimentary, setComplimentary] = useState(false)

  // New Role Dialog
  const [roleOpen, setRoleOpen] = useState(false)
  const [roleName, setRoleName] = useState('')
  const [roleDesc, setRoleDesc] = useState('')
  const [rolePerms, setRolePerms] = useState<string[]>([])

  // New Coupon
  const [couponCode, setCouponCode] = useState('')
  const [couponValue, setCouponValue] = useState('20')

  const load = () => {
    api.get('/admin/overview').then((r) => setOverview(r.data)).catch(() => {})
    api.get('/admin/platforms').then((r) => setPlatforms(r.data?.platforms || [])).catch(() => {})
    api.get(`/admin/users?limit=50${search ? `&search=${encodeURIComponent(search)}` : ''}`).then((r) => setUsers(r.data?.users || [])).catch(() => {})
    api.get('/admin/plans').then((r) => setPlans(r.data?.plans || [])).catch(() => {})
    api.get('/admin/roles').then((r) => {
      setRoles(r.data?.roles || [])
      setAvailablePerms(r.data?.availablePermissions || {})
    }).catch(() => {})
    api.get('/admin/payments').then((r) => setPayments(r.data?.payments || [])).catch(() => {})
    api.get('/admin/coupons').then((r) => setCoupons(r.data?.coupons || [])).catch(() => {})
    api.get('/admin/publishing-logs').then((r) => setPubLogs(r.data?.logs || [])).catch(() => {})
    api.get('/admin/audit-logs?limit=30').then((r) => setAuditLogs(r.data?.logs || [])).catch(() => {})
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

  const updateUserStatus = async (id: string, status: 'active' | 'suspended' | 'blocked') => {
    try {
      await api.patch(`/admin/users/${id}/status`, { status })
      toast.success(`User marked ${status}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update user')
    }
  }

  const deleteUser = async (id: string, email: string) => {
    if (!confirm(`Delete user ${email}? This cannot be undone.`)) return
    try {
      await api.delete(`/admin/users/${id}`)
      toast.success('User deleted')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete user')
    }
  }

  const openQuotaModal = (u: any) => {
    setQuotaUser(u)
    const sub = u.subscription || {}
    setUnlimitedPosts(Boolean(sub.unlimitedPosts))
    setUnlimitedAi(Boolean(sub.unlimitedAi))
    setPostsPerMonth(String(sub.limits?.postsPerMonth ?? 30))
    setDailyPosts(sub.limits?.dailyPosts != null ? String(sub.limits.dailyPosts) : '')
    setWeeklyPosts(sub.limits?.weeklyPosts != null ? String(sub.limits.weeklyPosts) : '')
    setAiCallsPerMonth(String(sub.limits?.aiCallsPerMonth ?? 100))
    setSelectedPlan(sub.plan || 'free')
    setComplimentary(Boolean(sub.isComplimentary))
  }

  const saveQuotaOverride = async () => {
    if (!quotaUser) return
    try {
      const ownerId = quotaUser.workspace?.owner || quotaUser._id
      await api.patch(`/admin/subscriptions/${ownerId}`, {
        plan: selectedPlan,
        unlimitedPosts,
        unlimitedAi,
        isComplimentary: complimentary,
      })
      await api.patch(`/admin/users/${quotaUser._id}/quota`, {
        unlimitedPosts,
        unlimitedAi,
        isComplimentary: complimentary,
        limits: {
          postsPerMonth: Number(postsPerMonth) || 30,
          dailyPosts: dailyPosts ? Number(dailyPosts) : null,
          weeklyPosts: weeklyPosts ? Number(weeklyPosts) : null,
          aiCallsPerMonth: Number(aiCallsPerMonth) || 100,
        },
      })
      toast.success('Posting limits & subscription updated')
      setQuotaUser(null)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save quota override')
    }
  }

  const resetUserUsage = async (id: string) => {
    try {
      await api.post(`/admin/users/${id}/quota/reset`)
      toast.success('Usage counters reset for current period')
    } catch {
      toast.error('Failed to reset usage')
    }
  }

  const createRole = async () => {
    if (!roleName.trim()) return toast.error('Role name is required')
    try {
      await api.post('/admin/roles', { name: roleName, description: roleDesc, permissions: rolePerms })
      toast.success('Custom role created')
      setRoleOpen(false)
      setRoleName('')
      setRoleDesc('')
      setRolePerms([])
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create role')
    }
  }

  const createCoupon = async () => {
    if (!couponCode.trim()) return
    try {
      await api.post('/admin/coupons', { code: couponCode, discountType: 'percent', discountValue: Number(couponValue) || 20 })
      toast.success('Coupon created')
      setCouponCode('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create coupon')
    }
  }

  const m = overview?.metrics || {}

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" /> CortexAI Super Admin Console
          </h1>
          <p className="text-sm text-muted-foreground">
            Global SaaS governance: users, unlimited posting overrides, plans, RBAC roles, billing, platform freezes, and audit logs.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
        {[
          ['Total Users', m.users ?? 0],
          ['Active Users', m.activeUsers ?? 0],
          ['Workspaces', m.workspaces ?? 0],
          ['Connected Accounts', m.connectedAccounts ?? 0],
          ['Published Posts', m.postsPublished ?? 0],
          ['Failed / Action', m.postsNeedsAction ?? 0],
          ['MRR', `$${((m.mrrCents ?? 0) / 100).toFixed(0)}`],
          ['ARR', `$${((m.arrCents ?? 0) / 100).toFixed(0)}`],
          ['Total Revenue', `$${((m.totalRevenueCents ?? 0) / 100).toFixed(0)}`],
          ['New (30d)', m.newRegistrations30d ?? 0],
          ['DB Status', overview?.health?.database || 'checking'],
          ['Uptime', `${overview?.health?.uptimeSeconds ?? 0}s`],
        ].map(([label, val]) => (
          <Card key={String(label)}>
            <CardContent className="p-3.5 text-center">
              <p className="text-xl font-bold">{val}</p>
              <p className="text-[11px] text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="users">Users & Quotas</TabsTrigger>
          <TabsTrigger value="platforms">Platform Freeze ({platforms.length})</TabsTrigger>
          <TabsTrigger value="plans">Plans ({plans.length})</TabsTrigger>
          <TabsTrigger value="roles">Roles & RBAC</TabsTrigger>
          <TabsTrigger value="billing">Payments & Coupons</TabsTrigger>
          <TabsTrigger value="logs">Publishing & Audit Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle>User & Posting Quota Control</CardTitle>
                <CardDescription>Manage accounts, grant unlimited posts, set custom daily/weekly/monthly limits, or reset usage.</CardDescription>
              </div>
              <div className="flex gap-2">
                <Input placeholder="Search name or email..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-56 h-8 text-xs" />
                <Button size="sm" variant="outline" onClick={load} className="h-8 gap-1"><Search className="h-3.5 w-3.5" /> Filter</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {users.map((u) => (
                <div key={u._id} className="flex flex-wrap items-center justify-between gap-3 border rounded-lg p-3 text-sm">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{u.name}</span>
                      <span className="text-xs text-muted-foreground">{u.email}</span>
                      <Badge variant="outline" className="text-[10px]">{u.role}</Badge>
                      <Badge variant={u.status === 'active' ? 'default' : 'destructive'} className="text-[10px]">{u.status}</Badge>
                      <Badge variant="secondary" className="text-[10px] uppercase">{u.subscription?.plan || 'free'}</Badge>
                      {u.subscription?.unlimitedPosts && (
                        <Badge className="text-[10px] bg-emerald-600 gap-1"><InfinityIcon className="h-3 w-3" /> Unlimited Posts</Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openQuotaModal(u)}>
                      <Sliders className="h-3 w-3" /> Quotas & Plan
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => resetUserUsage(u._id)}>Reset Usage</Button>
                    <Button
                      size="sm"
                      variant={u.status === 'suspended' ? 'default' : 'outline'}
                      className="h-7 text-xs"
                      onClick={() => updateUserStatus(u._id, u.status === 'suspended' ? 'active' : 'suspended')}
                    >
                      {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs text-amber-600"
                      onClick={() => updateUserStatus(u._id, u.status === 'blocked' ? 'active' : 'blocked')}
                    >
                      <Ban className="h-3 w-3 mr-1" /> {u.status === 'blocked' ? 'Unblock' : 'Block'}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => deleteUser(u._id, u.email)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="platforms">
          <Card>
            <CardHeader>
              <CardTitle>Platform Freeze Controls</CardTitle>
              <CardDescription>Freezing a platform immediately blocks publishing inside the backend worker.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {platforms.map((p) => (
                <div key={p.key} className="rounded-md border p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{p.label}</span>
                    <Badge variant={p.status === 'ACTIVE' ? 'default' : 'destructive'}>{p.status}</Badge>
                  </div>
                  <Button size="sm" variant={p.status === 'ACTIVE' ? 'outline' : 'default'} onClick={() => toggleFreeze(p.key, p.status)} className="gap-1.5">
                    {p.status === 'ACTIVE' ? <><Snowflake className="h-3.5 w-3.5" /> Freeze</> : <><PlayCircle className="h-3.5 w-3.5" /> Unfreeze</>}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plans">
          <Card>
            <CardHeader>
              <CardTitle>Subscription Plans</CardTitle>
              <CardDescription>Configurable SaaS tiers and monthly/annual pricing & quota defaults.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((p) => (
                <div key={p.id} className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{p.name}</span>
                    <Badge variant={p.isActive ? 'default' : 'secondary'}>{p.id}</Badge>
                  </div>
                  <p className="text-lg font-bold">${((p.priceMonthlyCents || 0) / 100).toFixed(0)}/mo · ${((p.priceYearlyCents || 0) / 100).toFixed(0)}/yr</p>
                  <div className="text-xs text-muted-foreground space-y-0.5">
                    <p>Posts/mo: {p.limits?.unlimitedPosts ? 'Unlimited' : p.limits?.postsPerMonth}</p>
                    <p>AI calls/mo: {p.limits?.aiCallsPerMonth}</p>
                    <p>Social accounts: {p.limits?.socialAccounts} · Team: {p.limits?.teamMembers}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Custom RBAC Roles & Permissions</CardTitle>
                <CardDescription>Create organization or custom roles with granular permission sets.</CardDescription>
              </div>
              <Button size="sm" onClick={() => setRoleOpen(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> Create Role</Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {roles.length === 0 ? (
                <p className="text-xs text-muted-foreground">No custom roles created yet. Built-in roles (SUPER_ADMIN, ADMIN, ORG_OWNER, MANAGER, EDITOR, APPROVER, VIEWER) are active.</p>
              ) : roles.map((r) => (
                <div key={r._id} className="border rounded-md p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-sm">{r.name} <span className="text-muted-foreground font-normal">({r.slug})</span></p>
                    <p className="text-muted-foreground">{r.permissions?.length || 0} permissions</p>
                  </div>
                  <Badge variant="outline">{r.scope}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Promotional Coupons</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Input placeholder="CODE20" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} className="h-8 text-xs uppercase" />
                  <Input placeholder="% off" type="number" value={couponValue} onChange={(e) => setCouponValue(e.target.value)} className="w-24 h-8 text-xs" />
                  <Button size="sm" onClick={createCoupon} className="h-8">Add</Button>
                </div>
                <div className="space-y-1.5 text-xs">
                  {coupons.map((c) => (
                    <div key={c._id} className="flex justify-between border rounded px-2.5 py-1.5">
                      <span className="font-mono font-semibold">{c.code}</span>
                      <span>{c.discountValue}{c.discountType === 'percent' ? '%' : '¢'} off</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Recent Payments ({payments.length})</CardTitle></CardHeader>
              <CardContent className="space-y-1.5 text-xs">
                {payments.length === 0 ? <p className="text-muted-foreground">No payment transactions recorded yet.</p> : payments.slice(0, 15).map((p) => (
                  <div key={p._id} className="flex justify-between border rounded px-2.5 py-1.5">
                    <span>{p.provider.toUpperCase()} · {p.planId}</span>
                    <Badge variant={p.status === 'paid' ? 'default' : 'destructive'}>{p.status} · ${(p.amountCents / 100).toFixed(2)}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="logs">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Publishing Logs</CardTitle></CardHeader>
              <CardContent className="space-y-1.5 text-xs max-h-80 overflow-auto">
                {pubLogs.length === 0 ? <p className="text-muted-foreground">No publishing logs recorded yet.</p> : pubLogs.map((l) => (
                  <div key={l._id} className="border rounded px-2.5 py-1.5 flex justify-between">
                    <span className="font-medium capitalize">{l.platform}</span>
                    <Badge variant={l.status === 'published' ? 'default' : 'secondary'}>{l.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Security Audit Trail</CardTitle></CardHeader>
              <CardContent className="space-y-1.5 text-xs max-h-80 overflow-auto">
                {auditLogs.map((l) => (
                  <div key={l._id} className="flex items-center justify-between border-b pb-1.5">
                    <span><span className="font-medium">{l.action}</span> — {l.resourceType}</span>
                    <span className="text-muted-foreground">{new Date(l.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Quota & Plan Override Modal */}
      <Dialog open={Boolean(quotaUser)} onOpenChange={(o) => !o && setQuotaUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Posting Quota & Plan Override</DialogTitle>
            <DialogDescription>{quotaUser?.name} ({quotaUser?.email})</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div>
              <Label className="text-xs">Subscription Plan</Label>
              <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['free', 'starter', 'pro', 'business', 'agency', 'enterprise', 'custom'].map((pl) => (
                    <SelectItem key={pl} value={pl}>{pl.toUpperCase()}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <Checkbox checked={unlimitedPosts} onCheckedChange={(v) => setUnlimitedPosts(Boolean(v))} />
                Unlimited Posting
              </label>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <Checkbox checked={unlimitedAi} onCheckedChange={(v) => setUnlimitedAi(Boolean(v))} />
                Unlimited AI
              </label>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <Checkbox checked={complimentary} onCheckedChange={(v) => setComplimentary(Boolean(v))} />
                Complimentary
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Monthly Post Limit</Label>
                <Input type="number" disabled={unlimitedPosts} value={postsPerMonth} onChange={(e) => setPostsPerMonth(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Monthly AI Limit</Label>
                <Input type="number" disabled={unlimitedAi} value={aiCallsPerMonth} onChange={(e) => setAiCallsPerMonth(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Daily Post Cap (optional)</Label>
                <Input type="number" disabled={unlimitedPosts} placeholder="No cap" value={dailyPosts} onChange={(e) => setDailyPosts(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Weekly Post Cap (optional)</Label>
                <Input type="number" disabled={unlimitedPosts} placeholder="No cap" value={weeklyPosts} onChange={(e) => setWeeklyPosts(e.target.value)} className="mt-1" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuotaUser(null)}>Cancel</Button>
            <Button onClick={saveQuotaOverride}>Save Overrides</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Custom Role Modal */}
      <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Create Custom Role</DialogTitle>
            <DialogDescription>Select granular permissions for this role.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div><Label className="text-xs">Role Name</Label><Input value={roleName} onChange={(e) => setRoleName(e.target.value)} className="mt-1" placeholder="e.g. Content Approver" /></div>
            <div><Label className="text-xs">Description</Label><Input value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} className="mt-1" /></div>
            <div className="space-y-2">
              <Label className="text-xs">Permissions</Label>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-auto border rounded p-2">
                {Object.values(availablePerms).flatMap((g) => Object.values(g)).map((perm) => (
                  <label key={perm} className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <Checkbox
                      checked={rolePerms.includes(perm)}
                      onCheckedChange={(chk) => setRolePerms((prev) => chk ? [...prev, perm] : prev.filter((x) => x !== perm))}
                    />
                    {perm}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleOpen(false)}>Cancel</Button>
            <Button onClick={createRole}>Create Role</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
