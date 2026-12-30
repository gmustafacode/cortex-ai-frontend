import { useEffect, useState } from 'react'
import api from '@/lib/api'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'

const PLANS = ['free', 'starter', 'pro', 'business', 'agency', 'enterprise']
const DURATIONS = ['monthly', 'quarterly', 'half_yearly', 'yearly']
const STATUSES = [
  'free',
  'pending_payment',
  'active',
  'trialing',
  'past_due',
  'grace_period',
  'cancelled',
  'expired',
  'suspended',
  'manually_granted',
  'manually_extended',
]
const RENEWAL_MODES = ['manual', 'auto', 'none']

export function SuperAdminSubDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  target: { workspaceOwnerId: string; label: string; current?: any } | null
  onSaved: () => void
}) {
  const [plan, setPlan] = useState('pro')
  const [billingCycle, setBillingCycle] = useState('monthly')
  const [status, setStatus] = useState('manually_granted')
  const [renewalMode, setRenewalMode] = useState('manual')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [graceEndDate, setGraceEndDate] = useState('')
  const [customPricePkr, setCustomPricePkr] = useState('')
  const [unlimitedPosts, setUnlimitedPosts] = useState(false)
  const [unlimitedAi, setUnlimitedAi] = useState(false)
  const [isComplimentary, setIsComplimentary] = useState(true)
  const [manualReason, setManualReason] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (target?.current) {
      const c = target.current
      setPlan(c.plan || 'free')
      setBillingCycle(c.billingCycle || 'monthly')
      setStatus(c.status || (c.plan === 'free' ? 'free' : 'manually_granted'))
      setRenewalMode(c.renewalMode || 'manual')
      setStartDate(c.currentPeriodStart ? new Date(c.currentPeriodStart).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10))
      setEndDate(c.currentPeriodEnd ? new Date(c.currentPeriodEnd).toISOString().slice(0, 10) : '')
      setGraceEndDate(c.gracePeriodEndsAt ? new Date(c.gracePeriodEndsAt).toISOString().slice(0, 10) : '')
      setCustomPricePkr(c.customPricePkr !== null && c.customPricePkr !== undefined ? String(c.customPricePkr) : '')
      setUnlimitedPosts(Boolean(c.unlimitedPosts))
      setUnlimitedAi(Boolean(c.unlimitedAi))
      setIsComplimentary(c.isComplimentary !== undefined ? Boolean(c.isComplimentary) : true)
      setManualReason(c.manualReason || '')
    }
  }, [target])

  const save = async () => {
    if (!target?.workspaceOwnerId) return
    if (!manualReason.trim()) {
      toast.error('Please enter an administrative reason.')
      return
    }
    setSaving(true)
    try {
      await api.patch(`/super-admin/subscriptions/${target.workspaceOwnerId}`, {
        plan,
        billingCycle,
        status,
        renewalMode,
        currentPeriodStart: startDate ? new Date(`${startDate}T00:00:00.000Z`).toISOString() : undefined,
        currentPeriodEnd: endDate ? new Date(`${endDate}T23:59:59.999Z`).toISOString() : undefined,
        gracePeriodEndsAt: graceEndDate ? new Date(`${graceEndDate}T23:59:59.999Z`).toISOString() : null,
        customPricePkr: customPricePkr.trim() ? Number(customPricePkr) : null,
        unlimitedPosts,
        unlimitedAi,
        isComplimentary,
        manualReason: manualReason.trim(),
      })
      toast.success('Subscription updated and audited cleanly.')
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update subscription')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Manage Subscription — {target?.label}</DialogTitle>
          <DialogDescription>
            Assign a typed plan, billing duration, status, grace period, or negotiated PKR price (does not fabricate payment records).
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="space-y-1">
            <Label>Plan</Label>
            <Select value={plan} onValueChange={setPlan}>
              <SelectTrigger className="h-8 text-xs capitalize"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PLANS.map((p) => (
                  <SelectItem key={p} value={p} className="capitalize text-xs">{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Billing Duration</Label>
            <Select value={billingCycle} onValueChange={setBillingCycle}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DURATIONS.map((d) => (
                  <SelectItem key={d} value={d} className="capitalize text-xs">{d.replace('_', ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Subscription Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize text-xs">{s.replace(/_/g, ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Renewal Mode</Label>
            <Select value={renewalMode} onValueChange={setRenewalMode}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {RENEWAL_MODES.map((r) => (
                  <SelectItem key={r} value={r} className="capitalize text-xs">{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Start Date</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label>Expiry Date</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label>Grace Period End (Optional)</Label>
            <Input type="date" value={graceEndDate} onChange={(e) => setGraceEndDate(e.target.value)} className="h-8 text-xs" />
          </div>
          <div className="space-y-1">
            <Label>Custom Price PKR (Optional)</Label>
            <Input
              type="number"
              min={0}
              placeholder="Default plan PKR"
              value={customPricePkr}
              onChange={(e) => setCustomPricePkr(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          <div className="col-span-full space-y-1">
            <Label>Administrative Reason (Required)</Label>
            <Input
              placeholder="e.g., Enterprise agreement, extended partner access..."
              value={manualReason}
              onChange={(e) => setManualReason(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          <div className="col-span-full flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={isComplimentary} onCheckedChange={setIsComplimentary} />
              <span>Manually Granted / Complimentary</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={unlimitedPosts} onCheckedChange={setUnlimitedPosts} />
              <span>Unlimited Posts</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={unlimitedAi} onCheckedChange={setUnlimitedAi} />
              <span>Unlimited AI</span>
            </label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Subscription'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
