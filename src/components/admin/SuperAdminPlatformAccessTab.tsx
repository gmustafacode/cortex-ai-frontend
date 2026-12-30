import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  KeyRound,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  MailCheck,
  FileText,
  ExternalLink,
  AlertTriangle,
  Lock,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'

const DIMENSION_OPTIONS: Record<string, string[]> = {
  cortexInternalApproval: ['pending', 'approved', 'rejected', 'needs_info'],
  externalTesterInvitationSent: ['not_sent', 'sent_manual_verified', 'sent_api_verified'],
  externalTesterInvitationAccepted: ['pending', 'accepted', 'declined', 'unverified'],
  developerAppAccess: ['not_granted', 'tester', 'developer', 'admin'],
  permissionApproval: ['not_requested', 'pending', 'approved', 'rejected'],
  businessVerification: ['not_started', 'pending', 'verified', 'failed'],
  platformAppReview: ['not_submitted', 'in_review', 'approved', 'rejected'],
  productionAccess: ['sandbox_only', 'standard_access', 'advanced_production'],
  adAccountAuthorization: ['not_connected', 'authorized', 'revoked'],
}

export function SuperAdminPlatformAccessTab() {
  const [requests, setRequests] = useState<any[]>([])
  const [reviewers, setReviewers] = useState<any[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [platformFilter, setPlatformFilter] = useState('all')
  const [search, setSearch] = useState('')

  // Selected request review dialog
  const [activeReq, setActiveReq] = useState<any>(null)
  const [reviewComment, setReviewComment] = useState('')
  const [internalNoteInput, setInternalNoteInput] = useState('')
  const [dims, setDims] = useState<Record<string, string>>({})
  const [submittingReview, setSubmittingReview] = useState(false)

  // External invitation recorder state
  const [inviteMode, setInviteMode] = useState<'manual_verified' | 'provider_api'>('manual_verified')
  const [inviteRef, setInviteRef] = useState('')
  const [inviteRole, setInviteRole] = useState('Tester')
  const [inviteMetaUserId, setInviteMetaUserId] = useState('')
  const [inviteNote, setInviteNote] = useState('')
  const [sendingInvite, setSendingInvite] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams({ limit: '100' })
      if (statusFilter !== 'all') qs.set('status', statusFilter)
      if (platformFilter !== 'all') qs.set('platform', platformFilter)
      if (search.trim()) qs.set('search', search.trim())
      const res = await api.get(`/super-admin/platform-access/requests?${qs.toString()}`)
      setRequests(res.data?.requests || [])
      setReviewers(res.data?.reviewers || [])
      setCounts(res.data?.counts || {})
    } catch {
      toast.error('Failed to load platform access requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter, platformFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  const openInspector = async (id: string) => {
    try {
      const res = await api.get(`/super-admin/platform-access/requests/${id}`)
      const reqDoc = res.data?.request
      setActiveReq(reqDoc)
      setReviewComment(reqDoc?.userVisibleComment || '')
      setInternalNoteInput('')
      setDims({ ...(reqDoc?.accessDimensions || {}) })
      setInviteRole(reqDoc?.requestedRole || 'Tester')
      setInviteRef('')
      setInviteMetaUserId('')
      setInviteNote('')
      setInviteMode('manual_verified')
    } catch {
      toast.error('Failed to load request details')
    }
  }

  const assignReviewer = async (reviewerId: string) => {
    if (!activeReq) return
    try {
      const res = await api.patch(`/super-admin/platform-access/requests/${activeReq._id}/assign`, { reviewerId })
      setActiveReq(res.data?.request)
      toast.success('Reviewer assigned')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to assign reviewer')
    }
  }

  const handleReviewDecision = async (status: string) => {
    if (!activeReq) return
    if ((status === 'rejected' || status === 'needs_info') && !reviewComment.trim()) {
      return toast.error('Provide a user-visible comment explaining the decision or requested information.')
    }
    setSubmittingReview(true)
    try {
      const res = await api.patch(`/super-admin/platform-access/requests/${activeReq._id}/review`, {
        status,
        userVisibleComment: reviewComment.trim(),
        internalNote: internalNoteInput.trim() || undefined,
        accessDimensions: dims,
      })
      setActiveReq(res.data?.request)
      setInternalNoteInput('')
      toast.success(`${activeReq.requestCode} marked ${status}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to review request')
    } finally {
      setSubmittingReview(false)
    }
  }

  const saveInternalNoteOnly = async () => {
    if (!activeReq || !internalNoteInput.trim()) return
    try {
      const res = await api.post(`/super-admin/platform-access/requests/${activeReq._id}/internal-notes`, {
        note: internalNoteInput.trim(),
      })
      setActiveReq(res.data?.request)
      setInternalNoteInput('')
      toast.success('Internal reviewer note saved (hidden from user)')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add internal note')
    }
  }

  const recordExternalInvitation = async () => {
    if (!activeReq) return
    setSendingInvite(true)
    try {
      const res = await api.post(`/super-admin/platform-access/requests/${activeReq._id}/external-invitation`, {
        mode: inviteMode,
        externalRole: inviteRole,
        referenceCode: inviteRef.trim() || undefined,
        invitationId: inviteRef.trim() || undefined,
        metaUserId: inviteMetaUserId.trim() || undefined,
        note: inviteNote.trim() || undefined,
      })
      setActiveReq(res.data?.request)
      setInviteRef('')
      setInviteNote('')
      setInviteMetaUserId('')
      toast.success('External invitation recorded')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to record external invitation')
    } finally {
      setSendingInvite(false)
    }
  }

  const verifyInvitationAcceptance = async (recordId: string, acceptanceStatus: 'accepted' | 'declined', markCompleted = false) => {
    if (!activeReq) return
    try {
      const res = await api.patch(`/super-admin/platform-access/requests/${activeReq._id}/external-invitation/${recordId}`, {
        acceptanceStatus,
        acceptanceVerified: acceptanceStatus === 'accepted',
        verificationSource: 'Super Admin Portal Check',
        markCompleted,
      })
      setActiveReq(res.data?.request)
      toast.success(`Invitation marked ${acceptanceStatus}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update acceptance status')
    }
  }

  const isMetaFamily = activeReq && ['facebook', 'instagram', 'messenger', 'whatsapp_business', 'threads'].includes(activeReq.platform)

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-300/70 bg-amber-50/50 dark:bg-amber-950/20 p-3 text-xs flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-800 dark:text-amber-300">Governance Policy Reminder</p>
          <p className="text-muted-foreground">
            Every platform request in a multi-platform submission is reviewed independently (partial approval supported). Issuing tester invitations enables sandbox/test-role testing only — it does NOT unlock public App Review or commercial production access. Never mark an external invitation sent without a verified provider response or portal reference.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-indigo-600" /> Platform Access & Approval Center
            </CardTitle>
            <CardDescription>
              Review workspace onboarding requests, assign reviewers, record verified external invitations, and manage approval states.
            </CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={load} className="gap-1.5 h-8 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh ({counts.pending ?? 0} pending)
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
              <Input
                placeholder="Search code, user, business..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 w-56 h-8 text-xs"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending ({counts.pending ?? 0})</SelectItem>
                <SelectItem value="needs_info">Needs Info ({counts.needs_info ?? 0})</SelectItem>
                <SelectItem value="approved">Approved ({counts.approved ?? 0})</SelectItem>
                <SelectItem value="awaiting_acceptance">Awaiting Acceptance ({counts.awaiting_acceptance ?? 0})</SelectItem>
                <SelectItem value="external_review_pending">External Review ({counts.external_review_pending ?? 0})</SelectItem>
                <SelectItem value="completed">Completed ({counts.completed ?? 0})</SelectItem>
                <SelectItem value="rejected">Rejected ({counts.rejected ?? 0})</SelectItem>
              </SelectContent>
            </Select>
            <Select value={platformFilter} onValueChange={setPlatformFilter}>
              <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Platforms</SelectItem>
                {[
                  'facebook',
                  'instagram',
                  'messenger',
                  'whatsapp_business',
                  'threads',
                  'google_ads',
                  'youtube_ads',
                  'google_conversions',
                  'tiktok_ads',
                  'linkedin_ads',
                  'x_ads',
                  'pinterest_ads',
                  'snapchat_ads',
                  'microsoft_ads',
                  'reddit_ads',
                ].map((p) => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={load} className="h-8 text-xs">Filter</Button>
          </div>

          {loading ? (
            <div className="py-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : requests.length === 0 ? (
            <p className="text-xs text-muted-foreground py-8 text-center">No platform access requests found.</p>
          ) : (
            <div className="space-y-2">
              {requests.map((r) => (
                <div key={r._id} className="border rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-semibold text-indigo-600">{r.requestCode}</span>
                      <span className="font-semibold text-sm">{r.platformLabel}</span>
                      <Badge variant={r.status === 'rejected' || r.status === 'needs_info' ? 'destructive' : r.status === 'completed' || r.status === 'approved' ? 'default' : 'secondary'}>
                        {r.status}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">Ext Invite: {r.accessDimensions?.externalTesterInvitationSent || 'not_sent'}</Badge>
                    </div>
                    <p className="text-muted-foreground">
                      {r.applicant?.businessName} ({r.applicant?.fullName} · {r.applicant?.email}) · Batch: <span className="font-mono">{r.submissionBatchId}</span>
                      {r.assignedReviewerEmail ? ` · Reviewer: ${r.assignedReviewerEmail}` : ''}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openInspector(r._id)} className="h-8 text-xs">
                    Review & Manage
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Super Admin Request Review Modal */}
      <Dialog open={Boolean(activeReq)} onOpenChange={(o) => !o && setActiveReq(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>{activeReq?.platformLabel}</span>
              <Badge variant="outline" className="font-mono text-xs">{activeReq?.requestCode}</Badge>
            </DialogTitle>
            <DialogDescription>
              Independent platform approval item (Batch {activeReq?.submissionBatchId}) — approving or rejecting affects ONLY this platform request.
            </DialogDescription>
          </DialogHeader>

          {activeReq && (
            <div className="space-y-5 text-xs">
              {/* Applicant & Official IDs */}
              <div className="grid gap-3 md:grid-cols-2 border rounded-lg p-3 bg-muted/30">
                <div className="space-y-1">
                  <p className="font-semibold">Applicant & Business</p>
                  <p>Name: {activeReq.applicant?.fullName}</p>
                  <p>Business: {activeReq.applicant?.businessName}</p>
                  <p>Email: {activeReq.applicant?.email}</p>
                  <p>Role: {activeReq.requestedRole}</p>
                  {activeReq.applicant?.platformUsername && <p>Handle: {activeReq.applicant.platformUsername}</p>}
                </div>
                <div className="space-y-1">
                  <p className="font-semibold">Submitted Official IDs</p>
                  {Object.entries(activeReq.platformDetails || {})
                    .filter(([, v]) => Boolean(v))
                    .map(([k, v]) => (
                      <p key={k}><span className="text-muted-foreground">{k}:</span> <span className="font-mono">{String(v)}</span></p>
                    ))}
                  <p className="pt-1 text-muted-foreground">Permissions: {(activeReq.requestedPermissions || []).join(', ') || 'None'}</p>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="border rounded p-2.5">
                  <p className="font-semibold mb-1">Testing Purpose</p>
                  <p className="text-muted-foreground whitespace-pre-wrap">{activeReq.testingPurpose}</p>
                </div>
                <div className="border rounded p-2.5">
                  <p className="font-semibold mb-1">Business Justification</p>
                  <p className="text-muted-foreground whitespace-pre-wrap">{activeReq.businessJustification}</p>
                </div>
              </div>

              {activeReq.documents?.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold">Uploaded Supporting Documents</p>
                  <div className="flex flex-wrap gap-2">
                    {activeReq.documents.map((doc: any) => (
                      <a key={doc._id} href={doc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border rounded px-2 py-1 text-primary hover:underline">
                        <FileText className="h-3 w-3" /> {doc.title} <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviewer Assignment */}
              <div className="flex flex-wrap items-center gap-3 border-t pt-3">
                <Label className="text-xs font-semibold">Assign Reviewer:</Label>
                <Select value={activeReq.assignedReviewerId || ''} onValueChange={assignReviewer}>
                  <SelectTrigger className="w-64 h-8 text-xs"><SelectValue placeholder="Select Super Admin reviewer" /></SelectTrigger>
                  <SelectContent>
                    {reviewers.map((rev) => (
                      <SelectItem key={rev._id} value={rev._id}>{rev.name} ({rev.email})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 9 Access Distinctions Editor */}
              <div className="space-y-2 border-t pt-3">
                <p className="font-semibold">9-Stage Access Lifecycle Controls</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {Object.entries(DIMENSION_OPTIONS).map(([dimKey, options]) => (
                    <div key={dimKey}>
                      <Label className="text-[11px] text-muted-foreground">{dimKey}</Label>
                      <Select value={dims[dimKey] || options[0]} onValueChange={(v) => setDims((prev) => ({ ...prev, [dimKey]: v }))}>
                        <SelectTrigger className="h-7 text-[11px] mt-0.5"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {options.map((opt) => (
                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Review Decision & Comments */}
              <div className="space-y-3 border-t pt-3">
                <div>
                  <Label className="text-xs">User-Visible Reviewer Comment / Guidance</Label>
                  <Textarea rows={2} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} className="mt-1" placeholder="Visible to the workspace admin..." />
                </div>

                <div>
                  <Label className="text-xs flex items-center gap-1.5">
                    <Lock className="h-3 w-3 text-amber-600" /> Internal Super Admin Note (Never visible to workspace users)
                  </Label>
                  <div className="flex gap-2 mt-1">
                    <Input value={internalNoteInput} onChange={(e) => setInternalNoteInput(e.target.value)} placeholder="Private review check or compliance remark..." />
                    <Button type="button" size="sm" variant="outline" onClick={saveInternalNoteOnly} className="shrink-0">Add Internal Note</Button>
                  </div>
                  {activeReq.internalNotes?.length > 0 && (
                    <div className="mt-2 space-y-1 bg-amber-50/40 dark:bg-amber-950/20 border rounded p-2">
                      {activeReq.internalNotes.map((n: any) => (
                        <p key={n._id} className="text-[11px]">
                          <strong>{n.authorEmail || 'Admin'}:</strong> {n.note}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={submittingReview} onClick={() => handleReviewDecision('approved')} className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve Request
                  </Button>
                  <Button size="sm" variant="outline" disabled={submittingReview} onClick={() => handleReviewDecision('needs_info')} className="gap-1">
                    <HelpCircle className="h-3.5 w-3.5" /> Request More Info
                  </Button>
                  <Button size="sm" variant="outline" disabled={submittingReview} onClick={() => handleReviewDecision('external_review_pending')}>
                    Mark External Review Pending
                  </Button>
                  <Button size="sm" variant="outline" disabled={submittingReview} onClick={() => handleReviewDecision('completed')}>
                    Complete Testing Access
                  </Button>
                  <Button size="sm" variant="destructive" disabled={submittingReview} onClick={() => handleReviewDecision('rejected')} className="gap-1">
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              </div>

              {/* External Invitation Workflow */}
              <div className="space-y-3 border-t pt-3">
                <p className="font-semibold flex items-center gap-1.5">
                  <MailCheck className="h-4 w-4 text-primary" /> External Tester / Portal Invitation Record
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <Label className="text-[11px]">Invitation Method</Label>
                    <Select value={inviteMode} onValueChange={(v: any) => setInviteMode(v)}>
                      <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="manual_verified">Manual Portal Invite (Verified Reference)</SelectItem>
                        {isMetaFamily && <SelectItem value="provider_api">Meta App Roles API (`/{'{appId}'}/roles`)</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">External Role Granted</Label>
                    <Input value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="h-8 text-xs mt-1" />
                  </div>
                </div>

                {inviteMode === 'provider_api' ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <Label className="text-[11px]">Target Meta App-Scoped User ID / Handle *</Label>
                      <Input value={inviteMetaUserId} onChange={(e) => setInviteMetaUserId(e.target.value)} placeholder="e.g. Meta developer user ID" className="h-8 text-xs mt-1" />
                    </div>
                    <div>
                      <Label className="text-[11px]">Reference Note (optional)</Label>
                      <Input value={inviteNote} onChange={(e) => setInviteNote(e.target.value)} placeholder="App roles API execution note" className="h-8 text-xs mt-1" />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <Label className="text-[11px]">External Invitation / Reference ID *</Label>
                      <Input value={inviteRef} onChange={(e) => setInviteRef(e.target.value)} placeholder="e.g. BM-INV-88341 or MCC Link ID" className="h-8 text-xs mt-1" />
                    </div>
                    <div>
                      <Label className="text-[11px]">Portal Action Confirmation Note</Label>
                      <Input value={inviteNote} onChange={(e) => setInviteNote(e.target.value)} placeholder="Invited in Meta Business Portfolio..." className="h-8 text-xs mt-1" />
                    </div>
                  </div>
                )}

                <Button size="sm" variant="outline" disabled={sendingInvite} onClick={recordExternalInvitation} className="gap-1.5">
                  {sendingInvite && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {inviteMode === 'provider_api' ? 'Send Authorized Meta Role Invite' : 'Record Verified Manual Invitation'}
                </Button>

                {activeReq.invitationRecords?.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {activeReq.invitationRecords.map((rec: any) => (
                      <div key={rec._id} className="border rounded p-2 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold">{rec.invitationId || rec.referenceCode}</span> · {rec.method} · Role: {rec.externalRole}
                          <Badge variant="outline" className="ml-2 text-[10px]">{rec.acceptanceStatus}</Badge>
                        </div>
                        <div className="flex gap-1.5">
                          <Button size="sm" variant="outline" className="h-6 text-[11px]" onClick={() => verifyInvitationAcceptance(rec._id, 'accepted', true)}>
                            Mark Accepted & Active
                          </Button>
                          <Button size="sm" variant="ghost" className="h-6 text-[11px] text-destructive" onClick={() => verifyInvitationAcceptance(rec._id, 'declined', false)}>
                            Declined
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* History */}
              <div className="border-t pt-3 space-y-1">
                <p className="font-semibold">Audit & Approval Timeline</p>
                {(activeReq.history || []).map((h: any, idx: number) => (
                  <div key={idx} className="flex justify-between text-[11px] border-b pb-1">
                    <span><strong>{h.actorEmail || 'System'}:</strong> {h.summary}</span>
                    <span className="text-muted-foreground">{new Date(h.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setActiveReq(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
