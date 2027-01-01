import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Megaphone,
  Plus,
  RefreshCw,
  Copy,
  Rocket,
  Pause,
  Play,
  Trash2,
  CheckCircle2,
  Loader2,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'

export default function AdCampaigns() {
  const location = useLocation()
  const initialTab = location.pathname.includes('/ad-groups')
    ? 'ad-groups'
    : location.pathname.includes('/creatives')
      ? 'creatives'
      : location.pathname.includes('/settings')
        ? 'audit'
        : 'campaigns'

  const [tab, setTab] = useState(initialTab)
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [adGroups, setAdGroups] = useState<any[]>([])
  const [ads, setAds] = useState<any[]>([])
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [providerFilter, setProviderFilter] = useState('all')
  const [search, setSearch] = useState('')

  // Launch confirmation & bulk/edit state
  const [launchTarget, setLaunchTarget] = useState<any>(null)
  const [spendConfirmed, setSpendConfirmed] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [editTarget, setEditTarget] = useState<any>(null)
  const [editName, setEditName] = useState('')
  const [editBudget, setEditBudget] = useState('')

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  const load = async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (statusFilter !== 'all') qs.set('status', statusFilter)
      if (providerFilter !== 'all') qs.set('provider', providerFilter)
      if (search.trim()) qs.set('search', search.trim())

      const [cRes, gRes, aRes, lRes] = await Promise.all([
        api.get(`/ads/campaigns?${qs.toString()}`),
        api.get('/ads/ad-groups'),
        api.get('/ads/ads'),
        api.get('/ads/audit-logs'),
      ])
      setCampaigns(cRes.data?.campaigns || [])
      setAdGroups(gRes.data?.adGroups || [])
      setAds(aRes.data?.ads || [])
      setAuditLogs(lRes.data?.logs || [])
    } catch {
      toast.error('Failed to load advertising campaigns')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter, providerFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  const approveCampaign = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await api.post(`/ads/campaigns/${id}/approve`, { decision })
      toast.success(`Campaign ${decision}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Approval update failed')
    }
  }

  const duplicateCampaign = async (id: string) => {
    try {
      const res = await api.post(`/ads/campaigns/${id}/duplicate`)
      toast.success('Campaign duplicated as draft')
      if (res.data?.adaptationWarnings?.length) {
        toast.info(res.data.adaptationWarnings.join(' '))
      }
      load()
    } catch {
      toast.error('Failed to duplicate campaign')
    }
  }

  const togglePauseResume = async (camp: any) => {
    try {
      const action = camp.status === 'active' ? 'pause' : 'resume'
      await api.post(`/ads/campaigns/${camp._id}/${action}`)
      toast.success(`Campaign ${action}d`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Action blocked by provider requirement')
    }
  }

  const deleteCampaign = async (id: string, name: string) => {
    if (!confirm(`Delete local campaign "${name}" and its ad groups/ads?`)) return
    try {
      await api.delete(`/ads/campaigns/${id}`)
      toast.success('Campaign deleted')
      load()
    } catch {
      toast.error('Failed to delete campaign')
    }
  }

  const confirmAndLaunch = async () => {
    if (!launchTarget || !spendConfirmed) return
    setLaunching(true)
    try {
      await api.post(`/ads/campaigns/${launchTarget._id}/launch`, {
        spendConfirmed: true,
        confirmedBudgetAmount: launchTarget.budgetAmount,
        confirmedCurrency: launchTarget.currency,
      })
      toast.success('Campaign launched to provider')
      setLaunchTarget(null)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Provider launch failed')
      setLaunchTarget(null)
      load()
    } finally {
      setLaunching(false)
    }
  }

  const runBulkAction = async (action: 'pause' | 'resume' | 'delete') => {
    if (selectedIds.length === 0) return
    if (action === 'delete' && !confirm(`Delete ${selectedIds.length} selected campaign(s)?`)) return
    try {
      const res = await api.post('/ads/campaigns/bulk-action', { campaignIds: selectedIds, action })
      const okCount = (res.data?.results || []).filter((r: any) => r.ok).length
      toast.success(`Bulk ${action}: ${okCount}/${selectedIds.length} succeeded`)
      setSelectedIds([])
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Bulk action failed')
    }
  }

  const syncCampaignStatus = async (id: string) => {
    try {
      await api.post(`/ads/campaigns/${id}/sync-status`)
      toast.success('Synced live campaign state from provider')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Live status sync unavailable')
    }
  }

  const saveEditCampaign = async () => {
    if (!editTarget) return
    try {
      await api.patch(`/ads/campaigns/${editTarget._id}`, {
        name: editName.trim(),
        budgetAmount: Number(editBudget) || editTarget.budgetAmount,
      })
      toast.success('Campaign updated')
      setEditTarget(null)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Update failed')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-primary" /> Advertising Campaigns Manager
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage multi-network campaigns, Ad Sets / Ad Groups, Creatives, workspace approvals, and launch confirmations.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} className="gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button size="sm" asChild className="gap-1.5 text-xs">
            <Link to="/dashboard/ads/campaigns/new">
              <Plus className="h-3.5 w-3.5" /> Create Campaign
            </Link>
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="campaigns">Campaigns ({campaigns.length})</TabsTrigger>
          <TabsTrigger value="ad-groups">Ad Groups & Ad Sets ({adGroups.length})</TabsTrigger>
          <TabsTrigger value="creatives">Ads & Creatives ({ads.length})</TabsTrigger>
          <TabsTrigger value="audit">Financial & Launch Audit ({auditLogs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="campaigns" className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input placeholder="Search campaign name..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-52 h-8 text-xs" />
            <Select value={providerFilter} onValueChange={setProviderFilter}>
              <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Providers</SelectItem>
                {['meta_ads', 'google_ads', 'tiktok_ads', 'linkedin_ads', 'x_ads', 'pinterest_ads', 'snapchat_ads', 'microsoft_ads', 'reddit_ads'].map((p) => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {['draft', 'awaiting_approval', 'approved', 'in_review', 'active', 'paused', 'rejected', 'error'].map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={load} className="h-8 text-xs">Apply</Button>
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-1.5 ml-auto border rounded-md px-2 py-1 bg-muted/40 text-xs">
                <span className="font-medium">{selectedIds.length} selected</span>
                <Button size="sm" variant="outline" className="h-6 text-[11px]" onClick={() => runBulkAction('pause')}>Pause</Button>
                <Button size="sm" variant="outline" className="h-6 text-[11px]" onClick={() => runBulkAction('resume')}>Resume</Button>
                <Button size="sm" variant="destructive" className="h-6 text-[11px]" onClick={() => runBulkAction('delete')}>Delete</Button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : campaigns.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-xs text-muted-foreground">No advertising campaigns match the filter.</CardContent></Card>
          ) : (
            <div className="space-y-3">
              {campaigns.map((camp) => (
                <Card key={camp._id}>
                  <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2.5">
                      <Checkbox
                        checked={selectedIds.includes(camp._id)}
                        onCheckedChange={(chk) =>
                          setSelectedIds((prev) => chk ? [...prev, camp._id] : prev.filter((x) => x !== camp._id))
                        }
                        className="mt-1"
                      />
                      <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">{camp.name}</span>
                        <Badge variant="outline" className="font-mono text-[10px]">{camp.provider}</Badge>
                        <Badge variant={camp.status === 'active' ? 'default' : camp.status === 'rejected' || camp.status === 'error' ? 'destructive' : 'secondary'} className="text-[10px]">
                          {camp.status}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">Sync: {camp.providerSyncStatus}</Badge>
                        {camp.externalCampaignId && (
                          <Badge className="bg-emerald-600 text-[10px] gap-1"><CheckCircle2 className="h-3 w-3" /> {camp.externalCampaignId}</Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground">
                        Account: {camp.advertisingAccountId?.accountName || camp.externalAccountId} · Objective: {camp.objective} · Budget: <strong>{camp.budgetAmount} {camp.currency}</strong> ({camp.budgetType})
                      </p>
                      {camp.lastProviderError && (
                        <p className="text-destructive text-[11px] flex items-center gap-1">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" /> {camp.lastProviderError}
                        </p>
                      )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {camp.externalCampaignId && (
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => syncCampaignStatus(camp._id)}>
                          Sync Status
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => { setEditTarget(camp); setEditName(camp.name); setEditBudget(String(camp.budgetAmount)) }}
                      >
                        Edit
                      </Button>
                      {camp.approvalStatus === 'pending' && (
                        <Button size="sm" variant="default" className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => approveCampaign(camp._id, 'approved')}>
                          Approve
                        </Button>
                      )}
                      {!camp.externalCampaignId && camp.approvalStatus !== 'pending' && (
                        <Button
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => {
                            setSpendConfirmed(false)
                            setLaunchTarget(camp)
                          }}
                        >
                          <Rocket className="h-3 w-3" /> Launch
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => togglePauseResume(camp)}>
                        {camp.status === 'active' ? <><Pause className="h-3 w-3" /> Pause</> : <><Play className="h-3 w-3" /> Resume</>}
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => duplicateCampaign(camp._id)}>
                        <Copy className="h-3 w-3" /> Duplicate
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => deleteCampaign(camp._id, camp.name)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="ad-groups" className="space-y-3">
          {adGroups.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-xs text-muted-foreground">No ad groups / ad sets yet.</CardContent></Card>
          ) : (
            adGroups.map((g) => (
              <Card key={g._id}>
                <CardContent className="p-4 flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-sm">{g.name}</p>
                    <p className="text-muted-foreground">
                      Campaign: {g.campaignId?.name || g.campaignId} · Provider: {g.provider} · Age {g.targeting?.ageMin ?? 18}–{g.targeting?.ageMax ?? 65}
                    </p>
                  </div>
                  <Badge variant="outline">{g.status}</Badge>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="creatives" className="space-y-3">
          {ads.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-xs text-muted-foreground">No ads / creatives configured yet.</CardContent></Card>
          ) : (
            ads.map((ad) => (
              <Card key={ad._id}>
                <CardContent className="p-4 flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-sm">{ad.name} <Badge variant="outline" className="ml-1 text-[10px]">{ad.format}</Badge></p>
                    <p className="text-muted-foreground">{ad.creative?.headline} — {ad.creative?.primaryText?.slice(0, 90)}</p>
                  </div>
                  <Badge variant="secondary">{ad.status}</Badge>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Financial & Campaign Audit Trail</CardTitle>
              <CardDescription className="text-xs">Logs every spend confirmation, approval, launch attempt, and status change.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              {auditLogs.map((l) => (
                <div key={l._id} className="border-b pb-1.5 flex justify-between gap-2">
                  <span>
                    <strong>{l.action}</strong> ({l.provider})
                    {l.confirmedBudgetAmount ? ` · ${l.confirmedBudgetAmount} ${l.currency}` : ''}
                  </span>
                  <span className="text-muted-foreground">{l.actorEmail} · {new Date(l.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(launchTarget)} onOpenChange={(o) => !o && setLaunchTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Spend Before Launching Campaign</DialogTitle>
            <DialogDescription>Explicit confirmation required for financial-impacting campaign activation.</DialogDescription>
          </DialogHeader>
          {launchTarget && (
            <div className="space-y-3 text-xs">
              <div className="border rounded p-3 bg-muted/30 space-y-1">
                <p><strong>Campaign:</strong> {launchTarget.name}</p>
                <p><strong>Provider:</strong> {launchTarget.provider}</p>
                <p><strong>Budget:</strong> {launchTarget.budgetAmount} {launchTarget.currency} ({launchTarget.budgetType})</p>
              </div>
              <label className="flex items-start gap-2 cursor-pointer">
                <Checkbox checked={spendConfirmed} onCheckedChange={(v) => setSpendConfirmed(Boolean(v))} />
                <span>I confirm the budget ({launchTarget.budgetAmount} {launchTarget.currency}) and authorize submitting this campaign to the ad network.</span>
              </label>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLaunchTarget(null)}>Cancel</Button>
            <Button onClick={confirmAndLaunch} disabled={!spendConfirmed || launching}>
              {launching && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Confirm & Launch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Campaign Configuration</DialogTitle>
            <DialogDescription>Updates local draft/sync configuration ({editTarget?.provider}).</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <span className="font-medium">Campaign Name</span>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <span className="font-medium">Budget Amount ({editTarget?.currency})</span>
              <Input type="number" value={editBudget} onChange={(e) => setEditBudget(e.target.value)} className="h-8 text-xs" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button onClick={saveEditCampaign}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
