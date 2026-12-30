import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  KeyRound,
  Search,
  ShieldAlert,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Upload,
  FileText,
  Send,
  Loader2,
  RefreshCw,
  Info,
  MailCheck,
  ExternalLink,
  MessageSquare,
} from 'lucide-react'
import { toast } from 'sonner'

interface DirectoryPlatform {
  key: string
  label: string
  company: string
  apiGroup: string
  kind: string
  sharedApiNote: string
  availableRoles: string[]
  recommendedPermissions: string[]
  requiredFields: string[]
  optionalFields: string[]
  supportsApiTesterInvite: boolean
}

const DIMENSION_LABELS: Record<string, string> = {
  cortexInternalApproval: '1. CortexAI Internal Approval',
  externalTesterInvitationSent: '2. External Tester Invite Sent',
  externalTesterInvitationAccepted: '3. External Invite Accepted',
  developerAppAccess: '4. Developer App Role Access',
  permissionApproval: '5. Permission Scope Approval',
  businessVerification: '6. Business Verification',
  platformAppReview: '7. Platform App Review',
  productionAccess: '8. Production API Tier',
  adAccountAuthorization: '9. Ad Account Authorization',
}

const STATUS_BADGE_MAP: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { label: 'Pending Review', variant: 'secondary' },
  needs_info: { label: 'Needs Additional Info', variant: 'destructive' },
  approved: { label: 'CortexAI Approved', variant: 'default' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  invitation_sent: { label: 'Invitation Sent', variant: 'default' },
  awaiting_acceptance: { label: 'Awaiting Acceptance', variant: 'outline' },
  external_review_pending: { label: 'External Review Pending', variant: 'secondary' },
  completed: { label: 'Testing Access Active', variant: 'default' },
}

export default function PlatformAccess() {
  const { user, workspace } = useAuth()
  const [directory, setDirectory] = useState<DirectoryPlatform[]>([])
  const [fieldDefs, setFieldDefs] = useState<Record<string, { label: string; placeholder: string }>>({})
  const [distinctions, setDistinctions] = useState<{ testerAccessVsProduction?: string; sharedApisNotice?: string }>({})
  const [requests, setRequests] = useState<any[]>([])
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  // Directory filters
  const [dirSearch, setDirSearch] = useState('')
  const [companyFilter, setCompanyFilter] = useState('all')

  // Tracking filters
  const [trackStatus, setTrackStatus] = useState('all')
  const [trackSearch, setTrackSearch] = useState('')

  // Multi-platform submission state
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [fullName, setFullName] = useState(user?.name || '')
  const [businessName, setBusinessName] = useState(workspace?.name || user?.workspace?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [platformUsername, setPlatformUsername] = useState('')
  const [publicProfileUrl, setPublicProfileUrl] = useState('')
  const [testingPurpose, setTestingPurpose] = useState('')
  const [businessJustification, setBusinessJustification] = useState('')
  const [intendedFeaturesText, setIntendedFeaturesText] = useState('Ad Account Connection, Campaign Creation, Reporting & Conversion Tracking')
  const [expectedTestingPeriod, setExpectedTestingPeriod] = useState('30 days')
  const [perPlatformForm, setPerPlatformForm] = useState<Record<string, { role: string; permissions: string[]; details: Record<string, string> }>>({})
  const [documents, setDocuments] = useState<any[]>([])
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Info response modal for needs_info
  const [respondTarget, setRespondTarget] = useState<any>(null)
  const [respondMessage, setRespondMessage] = useState('')
  const [respondSending, setRespondSending] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (trackStatus !== 'all') qs.set('status', trackStatus)
      if (trackSearch.trim()) qs.set('search', trackSearch.trim())

      const [dirRes, reqRes] = await Promise.all([
        api.get('/platform-access/directory'),
        api.get(`/platform-access/requests?${qs.toString()}`),
      ])
      setDirectory(dirRes.data?.platforms || [])
      setFieldDefs(dirRes.data?.fieldDefinitions || {})
      setDistinctions(dirRes.data?.importantDistinctions || {})
      setRequests(reqRes.data?.requests || [])
      setStatusCounts(reqRes.data?.counts || {})
    } catch {
      toast.error('Failed to load platform access directory')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [trackStatus]) // eslint-disable-line react-hooks/exhaustive-deps

  const companies = useMemo(() => {
    const set = new Set(directory.map((d) => d.company))
    return ['all', ...Array.from(set)]
  }, [directory])

  const filteredDirectory = useMemo(() => {
    const q = dirSearch.trim().toLowerCase()
    return directory.filter((p) => {
      if (companyFilter !== 'all' && p.company !== companyFilter) return false
      if (!q) return true
      return (
        p.label.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        p.company.toLowerCase().includes(q) ||
        p.apiGroup.toLowerCase().includes(q)
      )
    })
  }, [directory, dirSearch, companyFilter])

  const togglePlatformSelection = (entry: DirectoryPlatform) => {
    setSelectedKeys((prev) => {
      if (prev.includes(entry.key)) return prev.filter((k) => k !== entry.key)
      setPerPlatformForm((forms) => ({
        ...forms,
        [entry.key]: forms[entry.key] || {
          role: entry.availableRoles[0] || 'Tester',
          permissions: [...(entry.recommendedPermissions || [])],
          details: {},
        },
      }))
      return [...prev, entry.key]
    })
  }

  const updatePlatformField = (platformKey: string, fieldKey: string, value: string) => {
    setPerPlatformForm((prev) => ({
      ...prev,
      [platformKey]: {
        ...(prev[platformKey] || { role: 'Tester', permissions: [], details: {} }),
        details: {
          ...(prev[platformKey]?.details || {}),
          [fieldKey]: value,
        },
      },
    }))
  }

  const togglePlatformPerm = (platformKey: string, perm: string) => {
    setPerPlatformForm((prev) => {
      const current = prev[platformKey] || { role: 'Tester', permissions: [], details: {} }
      const nextPerms = current.permissions.includes(perm)
        ? current.permissions.filter((p) => p !== perm)
        : [...current.permissions, perm]
      return { ...prev, [platformKey]: { ...current, permissions: nextPerms } }
    })
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingDoc(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('title', file.name)
      const res = await api.post('/platform-access/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      if (res.data?.document) {
        setDocuments((prev) => [...prev, res.data.document])
        toast.success(`Uploaded ${file.name}`)
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Document upload failed')
    } finally {
      setUploadingDoc(false)
      e.target.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedKeys.length === 0) return toast.error('Select at least one platform from the directory.')
    if (!fullName.trim() || !businessName.trim() || !email.trim()) {
      return toast.error('Full name, business name, and email are required.')
    }
    if (!testingPurpose.trim() || !businessJustification.trim()) {
      return toast.error('Testing purpose and business justification are required.')
    }

    const items = selectedKeys.map((key) => {
      const form = perPlatformForm[key] || { role: 'Tester', permissions: [], details: {} }
      return {
        platform: key,
        requestedRole: form.role,
        requestedPermissions: form.permissions,
        platformDetails: form.details,
      }
    })

    setSubmitting(true)
    try {
      const res = await api.post('/platform-access/requests', {
        applicant: {
          fullName: fullName.trim(),
          businessName: businessName.trim(),
          email: email.trim(),
          platformUsername: platformUsername.trim(),
          publicProfileUrl: publicProfileUrl.trim(),
        },
        testingPurpose: testingPurpose.trim(),
        businessJustification: businessJustification.trim(),
        intendedFeatures: intendedFeaturesText.split(',').map((s) => s.trim()).filter(Boolean),
        expectedTestingPeriod,
        documents,
        items,
      })
      toast.success(res.data?.message || 'Access request(s) submitted')
      setSelectedKeys([])
      setTestingPurpose('')
      setBusinessJustification('')
      setDocuments([])
      loadData()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit access request')
    } finally {
      setSubmitting(false)
    }
  }

  const submitInfoResponse = async () => {
    if (!respondTarget || !respondMessage.trim()) return toast.error('Please enter your clarification message.')
    setRespondSending(true)
    try {
      await api.post(`/platform-access/requests/${respondTarget._id}/respond`, {
        message: respondMessage.trim(),
      })
      toast.success('Supplemental details submitted for review')
      setRespondTarget(null)
      setRespondMessage('')
      loadData()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit clarification')
    } finally {
      setRespondSending(false)
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <KeyRound className="h-6 w-6 text-primary" /> Platform Access & Approval
          </h1>
          <p className="text-sm text-muted-foreground">
            Request tester access, permission scopes, advertising account onboarding, and approval assistance across supported networks.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadData} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      {/* Mandatory Education Banner */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-amber-300/80 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 text-xs space-y-1">
          <p className="font-semibold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" /> Tester Access vs Commercial Production Access
          </p>
          <p className="text-muted-foreground">
            {distinctions.testerAccessVsProduction ||
              'Adding 10, 15, or 50 developer testers only enables internal sandbox testing. It does not grant Business Verification, App Review, or public production API access.'}
          </p>
        </div>
        <div className="rounded-lg border border-blue-300/70 bg-blue-50/50 dark:bg-blue-950/20 p-3.5 text-xs space-y-1">
          <p className="font-semibold flex items-center gap-1.5 text-blue-800 dark:text-blue-300">
            <Info className="h-4 w-4 shrink-0" /> Shared Company APIs & Secret Protection
          </p>
          <p className="text-muted-foreground">
            {distinctions.sharedApisNotice ||
              'Meta products share Meta Graph/Marketing APIs; YouTube advertising runs through Google Ads API. Never submit passwords, OTPs, recovery codes, or access tokens.'}
          </p>
        </div>
      </div>

      <Tabs defaultValue="request" className="space-y-4">
        <TabsList>
          <TabsTrigger value="request">Request Platform Access</TabsTrigger>
          <TabsTrigger value="tracking">My Requests & Timeline ({requests.length})</TabsTrigger>
        </TabsList>

        {/* TAB 1: Multi-Platform Request Builder */}
        <TabsContent value="request" className="space-y-6">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">1. Select Platforms ({selectedKeys.length} selected)</CardTitle>
                  <CardDescription className="text-xs">
                    Select one or multiple platforms in a single submission. Each platform creates an independent trackable request approved separately.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                    <Input
                      placeholder="Search platforms..."
                      value={dirSearch}
                      onChange={(e) => setDirSearch(e.target.value)}
                      className="pl-8 w-48 h-8 text-xs"
                    />
                  </div>
                  <Select value={companyFilter} onValueChange={setCompanyFilter}>
                    <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {companies.map((c) => (
                        <SelectItem key={c} value={c}>{c === 'all' ? 'All Companies' : c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 max-h-80 overflow-y-auto pr-1">
              {filteredDirectory.map((p) => {
                const selected = selectedKeys.includes(p.key)
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => togglePlatformSelection(p)}
                    className={`text-left rounded-lg border p-3 transition-all ${
                      selected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-xs">{p.label}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {p.company} · API: <span className="font-mono">{p.apiGroup}</span>
                        </p>
                      </div>
                      <Checkbox checked={selected} />
                    </div>
                  </button>
                )
              })}
            </CardContent>
          </Card>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Dynamic Per-Platform Official Identifiers */}
            {selectedKeys.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold">2. Platform-Specific Official Requirements</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {selectedKeys.map((key) => {
                    const entry = directory.find((d) => d.key === key)
                    if (!entry) return null
                    const form = perPlatformForm[key] || { role: entry.availableRoles[0] || 'Tester', permissions: [], details: {} }
                    const allFields = [...(entry.requiredFields || []), ...(entry.optionalFields || [])]

                    return (
                      <Card key={key} className="border-primary/30">
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between gap-2">
                            <CardTitle className="text-sm">{entry.label}</CardTitle>
                            <Badge variant="outline" className="text-[10px]">{entry.company}</Badge>
                          </div>
                          <CardDescription className="text-[11px]">{entry.sharedApiNote}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3 text-xs">
                          <div>
                            <Label className="text-xs">Requested Role / Access Level</Label>
                            <Select
                              value={form.role}
                              onValueChange={(val) =>
                                setPerPlatformForm((prev) => ({
                                  ...prev,
                                  [key]: { ...(prev[key] || form), role: val },
                                }))
                              }
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {entry.availableRoles.map((r) => (
                                  <SelectItem key={r} value={r}>{r}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {allFields.map((fieldKey) => {
                            const isReq = entry.requiredFields.includes(fieldKey)
                            const meta = fieldDefs[fieldKey] || { label: fieldKey, placeholder: '' }
                            return (
                              <div key={fieldKey}>
                                <Label className="text-xs">
                                  {meta.label} {isReq && <span className="text-destructive">*</span>}
                                </Label>
                                <Input
                                  required={isReq}
                                  placeholder={meta.placeholder}
                                  value={form.details?.[fieldKey] || ''}
                                  onChange={(e) => updatePlatformField(key, fieldKey, e.target.value)}
                                  className="mt-1 h-8 text-xs"
                                />
                              </div>
                            )
                          })}

                          {entry.recommendedPermissions?.length > 0 && (
                            <div className="space-y-1.5">
                              <Label className="text-xs">Required Permissions / Scopes</Label>
                              <div className="flex flex-wrap gap-2">
                                {entry.recommendedPermissions.map((perm) => (
                                  <label key={perm} className="flex items-center gap-1.5 text-[11px] border rounded px-2 py-1 cursor-pointer">
                                    <Checkbox
                                      checked={form.permissions.includes(perm)}
                                      onCheckedChange={() => togglePlatformPerm(key, perm)}
                                    />
                                    <span className="font-mono">{perm}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Applicant & Business Justification */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">3. Business Details, Justification & Verification Documents</CardTitle>
                <CardDescription className="text-xs flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" /> Security Policy: Never submit passwords, 2FA/OTP codes, recovery codes, or raw OAuth tokens.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label className="text-xs">Full Name *</Label>
                    <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs">Business / Organization Name *</Label>
                    <Input required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs">Contact / Platform Account Email *</Label>
                    <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label className="text-xs">Platform Username / Handle (optional)</Label>
                    <Input value={platformUsername} onChange={(e) => setPlatformUsername(e.target.value)} className="mt-1" placeholder="@brandhandle" />
                  </div>
                  <div>
                    <Label className="text-xs">Public Profile / Business URL (optional)</Label>
                    <Input value={publicProfileUrl} onChange={(e) => setPublicProfileUrl(e.target.value)} className="mt-1" placeholder="https://..." />
                  </div>
                  <div>
                    <Label className="text-xs">Expected Testing Period</Label>
                    <Select value={expectedTestingPeriod} onValueChange={setExpectedTestingPeriod}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['14 days', '30 days', '60 days', '90 days', 'Ongoing Production'].map((d) => (
                          <SelectItem key={d} value={d}>{d}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <Label className="text-xs">Testing Purpose *</Label>
                    <Textarea
                      required
                      rows={3}
                      value={testingPurpose}
                      onChange={(e) => setTestingPurpose(e.target.value)}
                      placeholder="Describe the exact testing workflow you need (e.g. verifying Meta ad account selection & campaign read/write APIs)."
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Business Justification *</Label>
                    <Textarea
                      required
                      rows={3}
                      value={businessJustification}
                      onChange={(e) => setBusinessJustification(e.target.value)}
                      placeholder="Explain your commercial use case, client reporting workflow, or active ad operations."
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs">Intended Features (comma separated)</Label>
                  <Input
                    value={intendedFeaturesText}
                    onChange={(e) => setIntendedFeaturesText(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div className="space-y-2 border-t pt-3">
                  <Label className="text-xs">Supporting Screenshots & Verification Documents (PNG, JPG, PDF — Max 10MB)</Label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border rounded-md cursor-pointer hover:bg-muted text-xs font-medium">
                      {uploadingDoc ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      {uploadingDoc ? 'Uploading...' : 'Attach Document / Screenshot'}
                      <input type="file" accept="image/*,.pdf,.txt" className="hidden" onChange={handleFileUpload} disabled={uploadingDoc} />
                    </label>
                    {documents.map((d, idx) => (
                      <Badge key={idx} variant="secondary" className="gap-1.5">
                        <FileText className="h-3 w-3" /> {d.title}
                      </Badge>
                    ))}
                  </div>
                </div>

                <Button type="submit" disabled={submitting || selectedKeys.length === 0} className="gap-2">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Submit Request{selectedKeys.length > 1 ? `s (${selectedKeys.length} Platforms)` : ''}
                </Button>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        {/* TAB 2: User Request Tracking & Status Timeline */}
        <TabsContent value="tracking" className="space-y-4">
          <div className="grid gap-2 grid-cols-2 sm:grid-cols-4 lg:grid-cols-7">
            {[
              ['pending', 'Pending'],
              ['needs_info', 'Needs Info'],
              ['approved', 'Approved'],
              ['awaiting_acceptance', 'Awaiting Invite'],
              ['external_review_pending', 'Ext Review'],
              ['completed', 'Active Testing'],
              ['rejected', 'Rejected'],
            ].map(([key, label]) => (
              <Card
                key={key}
                className={`cursor-pointer transition-colors ${trackStatus === key ? 'border-primary bg-primary/5' : ''}`}
                onClick={() => setTrackStatus(trackStatus === key ? 'all' : key)}
              >
                <CardContent className="p-2.5 text-center">
                  <p className="text-lg font-bold">{statusCounts[key] ?? 0}</p>
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search request code, platform, or business..."
              value={trackSearch}
              onChange={(e) => setTrackSearch(e.target.value)}
              className="w-64 h-8 text-xs"
            />
            <Select value={trackStatus} onValueChange={setTrackStatus}>
              <SelectTrigger className="w-48 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Request Statuses</SelectItem>
                {Object.entries(STATUS_BADGE_MAP).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={loadData} className="h-8 text-xs">Apply</Button>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : requests.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No platform access requests match the selected filter.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {requests.map((r) => {
                const badgeInfo = STATUS_BADGE_MAP[r.status] || { label: r.status, variant: 'secondary' as const }
                return (
                  <Card key={r._id}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <CardTitle className="text-base">{r.platformLabel}</CardTitle>
                            <Badge variant="outline" className="font-mono text-[10px]">{r.requestCode}</Badge>
                            <Badge variant={badgeInfo.variant}>{badgeInfo.label}</Badge>
                          </div>
                          <CardDescription className="text-xs mt-0.5">
                            Batch: <span className="font-mono">{r.submissionBatchId}</span> · Role: {r.requestedRole} · Submitted {new Date(r.createdAt).toLocaleString()}
                          </CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" asChild className="h-8 text-xs gap-1.5">
                            <Link to={`/dashboard/notifications?tab=conversations&requestId=${r._id}&platform=${encodeURIComponent(r.platform)}&code=${encodeURIComponent(r.requestCode)}`}>
                              <MessageSquare className="h-3.5 w-3.5" /> Message Super Admin
                            </Link>
                          </Button>
                          {r.status === 'needs_info' && (
                            <Button size="sm" onClick={() => setRespondTarget(r)} className="h-8 text-xs gap-1.5">
                              <Send className="h-3.5 w-3.5" /> Submit Requested Info
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4 text-xs">
                      {r.userVisibleComment && (
                        <div className="rounded-md bg-muted/50 border p-2.5">
                          <p className="font-semibold text-[11px] mb-0.5">Reviewer Update</p>
                          <p>{r.userVisibleComment}</p>
                        </div>
                      )}

                      {/* 9 Distinct Lifecycle Dimensions */}
                      <div className="grid gap-1.5 sm:grid-cols-3">
                        {Object.entries(DIMENSION_LABELS).map(([k, label]) => (
                          <div key={k} className="border rounded px-2.5 py-1.5 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-muted-foreground">{label}</span>
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {String(r.accessDimensions?.[k] || 'pending').replace(/_/g, ' ')}
                            </Badge>
                          </div>
                        ))}
                      </div>

                      {/* External Invitation Records */}
                      {r.invitationRecords?.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="font-semibold text-[11px] flex items-center gap-1">
                            <MailCheck className="h-3.5 w-3.5 text-primary" /> External Invitation Records
                          </p>
                          {r.invitationRecords.map((inv: any) => (
                            <div key={inv._id} className="border rounded px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 bg-emerald-50/30 dark:bg-emerald-950/10">
                              <span>
                                Ref: <strong className="font-mono">{inv.invitationId || inv.referenceCode}</strong> · Role: {inv.externalRole} · Method: {inv.method}
                              </span>
                              <Badge variant={inv.acceptanceStatus === 'accepted' ? 'default' : 'secondary'} className="text-[10px] capitalize">
                                {inv.acceptanceStatus}{inv.acceptanceVerified ? ' (verified)' : ''}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}

                      {r.documents?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {r.documents.map((doc: any) => (
                            <a
                              key={doc._id}
                              href={doc.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline border rounded px-2 py-1"
                            >
                              <FileText className="h-3 w-3" /> {doc.title} <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          ))}
                        </div>
                      )}

                      {/* Timeline History */}
                      <div className="border-t pt-2.5 space-y-1.5">
                        <p className="font-semibold text-[11px] text-muted-foreground">Status Timeline</p>
                        {(r.history || []).map((h: any, idx: number) => (
                          <div key={idx} className="flex items-start justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5">
                              {h.toStatus === 'rejected' ? (
                                <XCircle className="h-3 w-3 text-destructive shrink-0" />
                              ) : h.toStatus === 'approved' || h.toStatus === 'completed' ? (
                                <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                              ) : (
                                <Clock className="h-3 w-3 text-muted-foreground shrink-0" />
                              )}
                              <span>{h.summary}</span>
                            </div>
                            <span className="text-muted-foreground shrink-0">{new Date(h.createdAt).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Respond to needs_info modal */}
      <Dialog open={Boolean(respondTarget)} onOpenChange={(o) => !o && setRespondTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Provide Requested Information</DialogTitle>
            <DialogDescription>
              {respondTarget?.platformLabel} ({respondTarget?.requestCode})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <Label>Clarification Details</Label>
            <Textarea
              rows={4}
              value={respondMessage}
              onChange={(e) => setRespondMessage(e.target.value)}
              placeholder="Provide the clarifications or official IDs requested by the administrator..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRespondTarget(null)}>Cancel</Button>
            <Button onClick={submitInfoResponse} disabled={respondSending}>
              {respondSending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Submit Clarification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
