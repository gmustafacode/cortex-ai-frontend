import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'

export function SuperAdminUserInspectDialog({
  open,
  onOpenChange,
  detail,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  detail: any
}) {
  if (!detail) return null
  const u = detail.user || {}
  const sub = detail.subscription || {}
  const usage = detail.usage || {}

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 flex-wrap">
            <span>{u.name}</span>
            <Badge variant="outline">{u.role}</Badge>
            <Badge variant={u.status === 'active' ? 'default' : 'destructive'}>{u.status || 'active'}</Badge>
          </DialogTitle>
          <DialogDescription>
            {u.email} · Workspace Owner ID: {detail.workspaceOwnerId} · OAuth tokens and secrets are never displayed.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="summary" className="space-y-4">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="summary" className="text-xs">Profile & Subscription</TabsTrigger>
            <TabsTrigger value="quotas" className="text-xs">Quotas & Usage</TabsTrigger>
            <TabsTrigger value="billing" className="text-xs">Payments & Invoices</TabsTrigger>
            <TabsTrigger value="accounts" className="text-xs">Accounts ({detail.accounts?.length || 0})</TabsTrigger>
            <TabsTrigger value="team" className="text-xs">Team ({detail.teamMembers?.length || 0})</TabsTrigger>
            <TabsTrigger value="logs" className="text-xs">Audit History ({detail.activityHistory?.length || 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="summary" className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border p-3 space-y-1">
              <p className="font-semibold text-foreground">Account Identity</p>
              <p>User ID: <span className="font-mono">{u._id}</span></p>
              <p>System Role: <strong>{u.role}</strong></p>
              <p>Workspace Role: <strong>{u.workspaceRole || 'owner'}</strong></p>
              <p>Joined: {u.createdAt ? new Date(u.createdAt).toLocaleString() : '—'}</p>
            </div>
            <div className="rounded-lg border p-3 space-y-1">
              <p className="font-semibold text-foreground">Subscription</p>
              <p>Plan: <strong className="capitalize">{sub.plan || 'free'}</strong></p>
              <p>Status: <strong className="capitalize">{sub.status || 'free'}</strong></p>
              <p>Duration: <strong>{sub.billingCycle || 'monthly'}</strong> · Renewal: {sub.renewalMode || 'manual'}</p>
              <p>Period End: {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : '—'}</p>
              {sub.manualReason && <p className="text-muted-foreground">Note: {sub.manualReason}</p>}
            </div>
          </TabsContent>

          <TabsContent value="quotas" className="space-y-3 text-xs">
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border p-2.5">
                <p className="text-muted-foreground">Posts (Monthly)</p>
                <p className="font-mono font-semibold text-sm">
                  {usage?.buckets?.posts?.monthly?.consumed ?? 0} / {usage?.unlimitedPosts ? 'Unlimited' : usage?.buckets?.posts?.monthly?.limit ?? '—'}
                </p>
              </div>
              <div className="rounded-lg border p-2.5">
                <p className="text-muted-foreground">AI Credits (Monthly)</p>
                <p className="font-mono font-semibold text-sm">
                  {usage?.buckets?.aiCredits?.monthly?.consumed ?? 0} / {usage?.unlimitedAi ? 'Unlimited' : usage?.buckets?.aiCredits?.monthly?.limit ?? '—'}
                </p>
              </div>
              <div className="rounded-lg border p-2.5">
                <p className="text-muted-foreground">API Calls (Monthly)</p>
                <p className="font-mono font-semibold text-sm">
                  {usage?.buckets?.apiCalls?.monthly?.consumed ?? 0} / {usage?.buckets?.apiCalls?.monthly?.limit ?? '—'}
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold">Manual Adjustments ({detail.adjustments?.length || 0})</p>
              {(detail.adjustments || []).map((a: any) => (
                <div key={a._id} className="rounded border p-2 flex justify-between">
                  <span>{a.category} · {a.adjustmentType} ({a.period}) — {a.reason}</span>
                  <Badge variant={a.isActive ? 'default' : 'secondary'}>{a.amount}</Badge>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="billing" className="space-y-3 text-xs">
            <div>
              <p className="font-semibold mb-1.5">Payments ({detail.payments?.length || 0})</p>
              {(detail.payments || []).length === 0 ? (
                <p className="text-muted-foreground">No payments recorded.</p>
              ) : (
                (detail.payments || []).map((p: any) => (
                  <div key={p._id} className="rounded border p-2 mb-1 flex justify-between">
                    <span>{p.provider?.toUpperCase()} · {p.planId} ({p.billingCycle || 'monthly'})</span>
                    <Badge variant={p.status === 'paid' ? 'default' : 'secondary'}>
                      {p.status} · Rs. {(p.amountPkr ?? Math.round((p.amountCents || 0) / 100)).toLocaleString()}
                    </Badge>
                  </div>
                ))
              )}
            </div>
            <div>
              <p className="font-semibold mb-1.5">Invoices ({detail.invoices?.length || 0})</p>
              {(detail.invoices || []).length === 0 ? (
                <p className="text-muted-foreground">No invoices generated.</p>
              ) : (
                (detail.invoices || []).map((inv: any) => (
                  <div key={inv._id} className="rounded border p-2 mb-1 flex justify-between">
                    <span>{inv.invoiceNumber} · {inv.planId}</span>
                    <span>{inv.status} · Rs. {(inv.finalAmountPkr ?? inv.totalPkr ?? 0).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="accounts" className="space-y-2 text-xs">
            {(detail.accounts || []).length === 0 ? (
              <p className="text-muted-foreground">No connected social accounts.</p>
            ) : (
              (detail.accounts || []).map((acc: any) => (
                <div key={acc._id} className="rounded border p-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-semibold capitalize">{acc.platform} · {acc.name || acc.platformUsername}</p>
                    <p className="text-muted-foreground">Platform ID: {acc.platformUserId}</p>
                  </div>
                  <Badge variant={acc.isConnected ? 'default' : 'secondary'}>{acc.status || (acc.isConnected ? 'active' : 'disconnected')}</Badge>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="team" className="space-y-2 text-xs">
            {(detail.teamMembers || []).length === 0 ? (
              <p className="text-muted-foreground">Owner solo workspace (no invited members).</p>
            ) : (
              (detail.teamMembers || []).map((m: any) => (
                <div key={m._id} className="rounded border p-2 flex justify-between">
                  <span>{m.email} ({m.role})</span>
                  <Badge variant="outline">{m.status}</Badge>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="logs" className="space-y-1.5 text-xs">
            {(detail.activityHistory || []).length === 0 ? (
              <p className="text-muted-foreground">No recent activity logs.</p>
            ) : (
              (detail.activityHistory || []).map((log: any) => (
                <div key={log._id} className="rounded border p-2 flex justify-between gap-2">
                  <span className="font-mono">{log.action}</span>
                  <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
