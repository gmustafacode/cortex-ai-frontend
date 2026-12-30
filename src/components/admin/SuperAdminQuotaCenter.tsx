import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Coins, History, ShieldAlert, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface AdminUserRow {
  _id: string
  name: string
  email: string
  role: string
  subscription?: { plan?: string; status?: string }
}

const CATEGORIES = [
  { value: 'posts', label: 'Publishing Posts' },
  { value: 'ai_credits', label: 'AI Generation Credits' },
  { value: 'api_calls', label: 'Customer Public API Calls' },
  { value: 'social_accounts', label: 'Connected Social Accounts' },
  { value: 'team_seats', label: 'Team Seats' },
]

const PERIODS = [
  { value: 'daily', label: 'Daily Window' },
  { value: 'weekly', label: 'Weekly Window' },
  { value: 'monthly', label: 'Monthly Window' },
  { value: 'yearly', label: 'Yearly Window' },
  { value: 'custom', label: 'Custom / Global Entitlement' },
]

const ADJUSTMENT_TYPES = [
  { value: 'increase', label: 'Increase Quota (+)' },
  { value: 'decrease', label: 'Decrease Quota (-)' },
  { value: 'set_limit', label: 'Set Explicit Limit (=)' },
  { value: 'temporary_grant', label: 'Temporary Grant (+ with Expiry)' },
]

export function SuperAdminQuotaCenter({
  users,
  preselectedUserId,
  onApplied,
}: {
  users: AdminUserRow[]
  preselectedUserId?: string
  onApplied?: () => void
}) {
  const [userSearch, setUserSearch] = useState('')
  const [selectedUserId, setSelectedUserId] = useState(preselectedUserId || '')
  const [category, setCategory] = useState('posts')
  const [period, setPeriod] = useState('monthly')
  const [adjustmentType, setAdjustmentType] = useState('increase')
  const [amount, setAmount] = useState('10')
  const [startsAt, setStartsAt] = useState(() => new Date().toISOString().slice(0, 10))
  const [expiresAt, setExpiresAt] = useState('')
  const [reason, setReason] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [entitlements, setEntitlements] = useState<any>(null)
  const [adjustments, setAdjustments] = useState<any[]>([])
  const [loadingTarget, setLoadingTarget] = useState(false)

  useEffect(() => {
    if (preselectedUserId) {
      setSelectedUserId(preselectedUserId)
    } else if (!selectedUserId && users.length > 0) {
      setSelectedUserId(users[0]._id)
    }
  }, [preselectedUserId, users, selectedUserId])

  const loadUserAdjustments = async (uid: string) => {
    if (!uid) return
    setLoadingTarget(true)
    try {
      const res = await api.get(`/super-admin/users/${uid}/adjustments`)
      setEntitlements(res.data?.entitlements || null)
      setAdjustments(res.data?.adjustments || [])
    } catch {
      setEntitlements(null)
      setAdjustments([])
    } finally {
      setLoadingTarget(false)
    }
  }

  useEffect(() => {
    if (selectedUserId) {
      loadUserAdjustments(selectedUserId)
    }
  }, [selectedUserId])

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase()
    if (!q) return true
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u._id.toLowerCase().includes(q)
    )
  })

  const selectedUser = users.find((u) => u._id === selectedUserId)

  const handleOpenConfirm = () => {
    if (!selectedUserId) {
      toast.error('Please select a target user / workspace.')
      return
    }
    const num = Number(amount)
    if (!Number.isFinite(num) || num < 0) {
      toast.error('Please enter a valid non-negative numeric amount.')
      return
    }
    if (!reason.trim() || reason.trim().length < 4) {
      toast.error('A clear administrative reason (at least 4 characters) is required.')
      return
    }
    if (adjustmentType === 'temporary_grant' && !expiresAt) {
      toast.error('Temporary grants require an expiry date.')
      return
    }
    setConfirmOpen(true)
  }

  const handleApplyAdjustment = async () => {
    setSubmitting(true)
    try {
      await api.post(`/super-admin/users/${selectedUserId}/adjustments`, {
        category,
        period,
        adjustmentType,
        amount: Number(amount),
        startsAt: startsAt ? new Date(`${startsAt}T00:00:00.000Z`).toISOString() : undefined,
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59.999Z`).toISOString() : null,
        reason: reason.trim(),
      })
      toast.success('Manual quota adjustment saved and audited.')
      setConfirmOpen(false)
      setReason('')
      await loadUserAdjustments(selectedUserId)
      onApplied?.()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to apply quota adjustment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRevoke = async (adjId: string) => {
    try {
      await api.delete(`/super-admin/adjustments/${adjId}`, {
        data: { reason: 'Revoked via Manual Quota Center by Super Admin' },
      })
      toast.success('Quota grant revoked.')
      await loadUserAdjustments(selectedUserId)
      onApplied?.()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to revoke adjustment')
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Coins className="h-4 w-4 text-primary" /> Manual Quota Adjustment Form
            </CardTitle>
            <CardDescription>
              Modify quotas independently from payment-driven subscriptions without erasing historical usage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <Label>Filter Target User / Workspace</Label>
              <Input
                placeholder="Search by name, email, or user ID..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="h-8 text-xs"
              />
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Select workspace owner..." />
                </SelectTrigger>
                <SelectContent>
                  {filteredUsers.slice(0, 60).map((u) => (
                    <SelectItem key={u._id} value={u._id} className="text-xs">
                      {u.name} ({u.email}) — {u.subscription?.plan || 'free'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Quota Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-xs">{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Period Window</Label>
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PERIODS.map((p) => (
                      <SelectItem key={p.value} value={p.value} className="text-xs">{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Adjustment Type</Label>
                <Select value={adjustmentType} onValueChange={setAdjustmentType}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ADJUSTMENT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value} className="text-xs">{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Numeric Amount</Label>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="h-9 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label>Expiry Date {adjustmentType === 'temporary_grant' ? '(Required)' : '(Optional)'}</Label>
                <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="h-9 text-xs" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Required Administrative Reason</Label>
              <Input
                placeholder="e.g., Enterprise onboarding bonus, support resolution, custom SLA..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <Button onClick={handleOpenConfirm} className="w-full" disabled={!selectedUserId}>
              Review & Confirm Quota Adjustment
            </Button>
          </CardContent>
        </Card>

        {/* Live Effective Entitlements Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Effective Entitlements Snapshot</CardTitle>
            <CardDescription>
              {selectedUser ? `${selectedUser.name} (${selectedUser.email})` : 'Select a workspace to inspect limits'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {loadingTarget ? (
              <p className="text-muted-foreground py-8 text-center">Loading effective entitlements...</p>
            ) : !entitlements ? (
              <p className="text-muted-foreground py-8 text-center">No workspace entitlement loaded.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border p-2.5 bg-muted/20">
                  <p className="text-muted-foreground">Effective Posts</p>
                  <p className="font-mono font-semibold text-foreground mt-1">
                    {entitlements.effectiveLimits?.dailyPosts}/d · {entitlements.effectiveLimits?.weeklyPosts}/w · {entitlements.effectiveLimits?.postsPerMonth}/m · {entitlements.effectiveLimits?.yearlyPosts}/y
                  </p>
                </div>
                <div className="rounded-lg border p-2.5 bg-muted/20">
                  <p className="text-muted-foreground">Effective AI Credits</p>
                  <p className="font-mono font-semibold text-foreground mt-1">
                    {entitlements.effectiveLimits?.dailyAiCredits}/d · {entitlements.effectiveLimits?.weeklyAiCredits}/w · {entitlements.effectiveLimits?.aiCallsPerMonth}/m · {entitlements.effectiveLimits?.yearlyAiCredits}/y
                  </p>
                </div>
                <div className="rounded-lg border p-2.5 bg-muted/20">
                  <p className="text-muted-foreground">Effective Public API</p>
                  <p className="font-mono font-semibold text-foreground mt-1">
                    {entitlements.effectiveLimits?.dailyApiCalls}/d · {entitlements.effectiveLimits?.monthlyApiCalls}/m
                  </p>
                </div>
                <div className="rounded-lg border p-2.5 bg-muted/20">
                  <p className="text-muted-foreground">Capacity</p>
                  <p className="font-mono font-semibold text-foreground mt-1">
                    {entitlements.effectiveLimits?.socialAccounts} Accounts · {entitlements.effectiveLimits?.teamMembers} Team Seats
                  </p>
                </div>
              </div>
            )}

            <div className="pt-2 space-y-2">
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <History className="h-3.5 w-3.5 text-primary" /> Adjustment Ledger ({adjustments.length})
              </p>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {adjustments.length === 0 ? (
                  <p className="text-muted-foreground py-4 text-center">No manual quota adjustments yet.</p>
                ) : (
                  adjustments.map((adj) => (
                    <div key={adj._id} className="rounded-lg border p-2.5 flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant={adj.isActive ? 'default' : 'secondary'} className="text-[10px]">
                            {adj.isActive ? 'Active' : 'Revoked/Expired'}
                          </Badge>
                          <span className="font-semibold capitalize">
                            {adj.category} · {adj.adjustmentType.replace(/_/g, ' ')} ({adj.period})
                          </span>
                          <span className="font-mono font-bold text-primary">{adj.amount}</span>
                        </div>
                        <p className="text-muted-foreground truncate">{adj.reason}</p>
                        <p className="text-[10px] text-muted-foreground">
                          Prev: {adj.previousEntitlement ?? '—'} → New: {adj.newEntitlement ?? '—'} · By {adj.actingAdminEmail || 'admin'}
                          {adj.expiresAt ? ` · Expires ${new Date(adj.expiresAt).toLocaleDateString()}` : ''}
                        </p>
                      </div>
                      {adj.isActive && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-destructive hover:text-destructive shrink-0"
                          onClick={() => handleRevoke(adj._id)}
                          title="Revoke Adjustment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Explicit Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-500" /> Confirm Manual Quota Adjustment
            </DialogTitle>
            <DialogDescription>
              This action writes an immutable entry to the QuotaAdjustment ledger and AuditLog without modifying billing history.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-1">
            <p><strong>Target:</strong> {selectedUser?.name} ({selectedUser?.email})</p>
            <p><strong>Category / Period:</strong> {category} / {period}</p>
            <p><strong>Operation / Amount:</strong> {adjustmentType} ({amount})</p>
            <p><strong>Window:</strong> {startsAt} {expiresAt ? `→ ${expiresAt}` : '(No expiry)'}</p>
            <p><strong>Reason:</strong> {reason}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button onClick={handleApplyAdjustment} disabled={submitting}>
              {submitting ? 'Applying...' : 'Confirm & Record Adjustment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
