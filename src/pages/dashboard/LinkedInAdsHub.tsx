import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Briefcase,
  BarChart3,
  FolderKanban,
  Users,
  Target,
  RefreshCw,
  ShieldAlert,
  AlertTriangle,
  Plus,
  Loader2,
  FileText,
} from 'lucide-react'
import { toast } from 'sonner'

export default function LinkedInAdsHub() {
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [capabilities, setCapabilities] = useState<any>(null)
  const [rows, setRows] = useState<any[]>([])
  const [campaignGroups, setCampaignGroups] = useState<any[]>([])
  const [audiences, setAudiences] = useState<any[]>([])
  const [conversions, setConversions] = useState<any[]>([])
  const [leadForms, setLeadForms] = useState<any[]>([])
  const [pivot, setPivot] = useState('CAMPAIGN')
  const [loading, setLoading] = useState(true)
  const [apiNotice, setApiNotice] = useState<string | null>(null)

  const [newGroupName, setNewGroupName] = useState('')
  const [newGroupBudget, setNewGroupBudget] = useState('')
  const [creatingGroup, setCreatingGroup] = useState(false)

  const [newConvName, setNewConvName] = useState('')
  const [newConvType, setNewConvType] = useState('LEAD')
  const [creatingConv, setCreatingConv] = useState(false)

  const loadBase = async () => {
    setLoading(true)
    try {
      const [capRes, accRes] = await Promise.all([
        api.get('/ads/linkedin/capabilities'),
        api.get('/ads/accounts?provider=linkedin_ads'),
      ])
      setCapabilities(capRes.data)
      const list = accRes.data?.accounts || []
      setAccounts(list)
      if (list.length > 0 && !selectedAccountId) {
        setSelectedAccountId(list[0]._id)
      }
    } catch {
      toast.error('Failed to load LinkedIn Advertising configuration')
    } finally {
      setLoading(false)
    }
  }

  const syncLinkedInData = async (accId: string) => {
    if (!accId) return
    setApiNotice(null)
    const [insRes, grpRes, audRes, convRes, formRes] = await Promise.allSettled([
      api.get(`/ads/linkedin/insights?accountId=${accId}&pivot=${pivot}`),
      api.get(`/ads/linkedin/campaign-groups?accountId=${accId}`),
      api.get(`/ads/linkedin/audiences?accountId=${accId}`),
      api.get(`/ads/linkedin/conversions?accountId=${accId}`),
      api.get(`/ads/linkedin/lead-forms?accountId=${accId}`),
    ])

    if (insRes.status === 'fulfilled') setRows(insRes.value.data?.rows || [])
    else setApiNotice((insRes as any).reason?.response?.data?.message || 'LinkedIn Advertising analytics unavailable')

    if (grpRes.status === 'fulfilled') setCampaignGroups(grpRes.value.data?.campaignGroups || [])
    if (audRes.status === 'fulfilled') setAudiences(audRes.value.data?.audiences || [])
    if (convRes.status === 'fulfilled') setConversions(convRes.value.data?.conversions || [])
    if (formRes.status === 'fulfilled') setLeadForms(formRes.value.data?.forms || [])
  }

  useEffect(() => {
    loadBase()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedAccountId) syncLinkedInData(selectedAccountId)
  }, [selectedAccountId, pivot]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreateGroup = async () => {
    if (!selectedAccountId || !newGroupName.trim()) return toast.error('Campaign group name is required')
    setCreatingGroup(true)
    try {
      await api.post('/ads/linkedin/campaign-groups', {
        accountId: selectedAccountId,
        name: newGroupName.trim(),
        totalBudgetAmount: newGroupBudget ? Number(newGroupBudget) : null,
      })
      toast.success('LinkedIn Campaign Group created')
      setNewGroupName('')
      setNewGroupBudget('')
      syncLinkedInData(selectedAccountId)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create LinkedIn Campaign Group')
    } finally {
      setCreatingGroup(false)
    }
  }

  const handleCreateConversion = async () => {
    if (!selectedAccountId || !newConvName.trim()) return toast.error('Conversion rule name is required')
    setCreatingConv(true)
    try {
      await api.post('/ads/linkedin/conversions', {
        accountId: selectedAccountId,
        name: newConvName.trim(),
        type: newConvType,
      })
      toast.success('LinkedIn Conversion Rule created')
      setNewConvName('')
      syncLinkedInData(selectedAccountId)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create LinkedIn Conversion Rule')
    } finally {
      setCreatingConv(false)
    }
  }

  const selectedAccount = accounts.find((a) => a._id === selectedAccountId)

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-primary" /> LinkedIn Ads Manager (REST {capabilities?.apiVersion || '202611'})
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage LinkedIn Sponsored Content, Campaign Groups, Matched Audiences, Insight Tag Conversions & Lead Gen Forms.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild className="text-xs">
            <Link to="/dashboard/ads/accounts">Connect LinkedIn Ads</Link>
          </Button>
          <Button size="sm" asChild className="gap-1 text-xs">
            <Link to="/dashboard/ads/campaigns/new"><Plus className="h-3.5 w-3.5" /> Create LinkedIn Campaign</Link>
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 text-xs space-y-1">
        <p className="font-semibold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> LinkedIn Marketing Developer Platform Vetting Notice
        </p>
        <p className="text-muted-foreground">
          {capabilities?.policyNote ||
            'LinkedIn Advertising API (`r_ads`, `rw_ads`, `r_ads_reporting`) requires Marketing Developer Platform tier approval separate from organic LinkedIn Sign-In & Share APIs.'}
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3 text-xs">
            <ShieldAlert className="h-8 w-8 mx-auto text-amber-600" />
            <p className="font-semibold text-sm">No LinkedIn Advertising Account Connected</p>
            <p className="text-muted-foreground max-w-md mx-auto">
              Authorize LinkedIn Marketing Developer Platform (`LINKEDIN_ADS_CLIENT_ID` & `r_ads`/`rw_ads` scopes) in Ad Accounts to sync Sponsored Accounts, Campaign Groups, Matched Audiences, and B2B Conversion Tracking.
            </p>
            <Button size="sm" asChild><Link to="/dashboard/ads/accounts">Connect LinkedIn Ads Account</Link></Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
              <SelectTrigger className="w-72 h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a._id} value={a._id}>
                    {a.accountName} ({a.externalAccountId})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={pivot} onValueChange={setPivot}>
              <SelectTrigger className="w-44 h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CAMPAIGN">Campaign Pivot</SelectItem>
                <SelectItem value="CAMPAIGN_GROUP">Campaign Group</SelectItem>
                <SelectItem value="CREATIVE">Creative Pivot</SelectItem>
                <SelectItem value="ACCOUNT">Account Summary</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={() => syncLinkedInData(selectedAccountId)} className="h-9 text-xs gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh LinkedIn Data
            </Button>
          </div>

          {apiNotice && (
            <div className="rounded border border-amber-300 bg-amber-50/40 p-3 text-xs text-amber-800">{apiNotice}</div>
          )}

          <Tabs defaultValue="analytics" className="space-y-4">
            <TabsList>
              <TabsTrigger value="analytics"><BarChart3 className="h-3.5 w-3.5 mr-1" /> Analytics ({rows.length})</TabsTrigger>
              <TabsTrigger value="groups"><FolderKanban className="h-3.5 w-3.5 mr-1" /> Campaign Groups ({campaignGroups.length})</TabsTrigger>
              <TabsTrigger value="audiences"><Users className="h-3.5 w-3.5 mr-1" /> Matched Audiences ({audiences.length})</TabsTrigger>
              <TabsTrigger value="conversions"><Target className="h-3.5 w-3.5 mr-1" /> Conversions & Lead Forms</TabsTrigger>
            </TabsList>

            <TabsContent value="analytics">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">LinkedIn Ad Analytics ({selectedAccount?.currency})</CardTitle>
                  <CardDescription className="text-xs">Account URN: urn:li:sponsoredAccount:{selectedAccount?.externalAccountId}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {rows.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center">No analytics rows returned for the last 30 days.</p>
                  ) : (
                    rows.map((r, idx) => (
                      <div key={r.pivotValue || idx} className="border rounded p-3 flex flex-wrap justify-between items-center gap-2">
                        <span className="font-mono">{r.pivotValue || `Row ${idx + 1}`}</span>
                        <div className="font-mono text-[11px]">
                          Spend: {r.spend.toFixed(2)} {selectedAccount?.currency} · Impr: {r.impressions} · Clicks: {r.clicks} · Leads: {r.leads} · Conv: {r.conversions}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="groups">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">LinkedIn Campaign Groups</CardTitle>
                  <CardDescription className="text-xs">Organize B2B budgets and schedules under Sponsored Account groups.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="flex flex-wrap gap-2 items-end">
                    <div>
                      <Label>New Campaign Group Name</Label>
                      <Input value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="e.g. Q1 Enterprise SaaS" className="w-60 h-8 mt-1" />
                    </div>
                    <div>
                      <Label>Total Budget ({selectedAccount?.currency}, optional)</Label>
                      <Input type="number" value={newGroupBudget} onChange={(e) => setNewGroupBudget(e.target.value)} placeholder="Optional" className="w-40 h-8 mt-1" />
                    </div>
                    <Button size="sm" onClick={handleCreateGroup} disabled={creatingGroup} className="h-8">
                      {creatingGroup && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                      Create Group
                    </Button>
                  </div>
                  {campaignGroups.length === 0 ? (
                    <p className="text-muted-foreground">No campaign groups returned.</p>
                  ) : (
                    campaignGroups.map((g: any) => (
                      <div key={g.id} className="border rounded p-2.5 flex justify-between">
                        <span><strong>{g.name}</strong> ({g.id})</span>
                        <Badge variant="outline">{g.status}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="audiences">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Matched Audiences (Company / Contact / Website Lists)</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {audiences.length === 0 ? (
                    <p className="text-muted-foreground">No LinkedIn Matched Audiences returned for this ad account.</p>
                  ) : (
                    audiences.map((aud: any) => (
                      <div key={aud.id} className="border rounded p-2.5 flex justify-between">
                        <span><strong>{aud.name || aud.id}</strong> ({aud.type || 'SEGMENT'})</span>
                        <Badge variant="outline">{aud.status || 'READY'}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="conversions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Insight Tag & Conversions API Rules</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="flex flex-wrap gap-2 items-end">
                    <div>
                      <Label>New Conversion Name</Label>
                      <Input value={newConvName} onChange={(e) => setNewConvName(e.target.value)} placeholder="e.g. Demo Request Submitted" className="w-60 h-8 mt-1" />
                    </div>
                    <div>
                      <Label>Type</Label>
                      <Select value={newConvType} onValueChange={setNewConvType}>
                        <SelectTrigger className="w-40 h-8 mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['LEAD', 'PURCHASE', 'SIGN_UP', 'ADD_TO_CART', 'DOWNLOAD', 'KEY_PAGE_VIEW'].map((t) => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button size="sm" onClick={handleCreateConversion} disabled={creatingConv} className="h-8">
                      {creatingConv && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                      Create Conversion Rule
                    </Button>
                  </div>

                  {conversions.length === 0 ? (
                    <p className="text-muted-foreground">No conversion rules configured on this LinkedIn Ad Account.</p>
                  ) : (
                    conversions.map((c: any) => (
                      <div key={c.id} className="border rounded p-2.5 flex justify-between">
                        <span><strong>{c.name}</strong> ({c.type})</span>
                        <Badge variant="outline">{c.enabled ? 'ENABLED' : 'DISABLED'}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> LinkedIn Lead Gen Forms</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {leadForms.length === 0 ? (
                    <p className="text-muted-foreground">No LinkedIn Lead Gen Forms discovered.</p>
                  ) : (
                    leadForms.map((f: any) => (
                      <div key={f.id} className="border rounded p-2.5 flex justify-between">
                        <span><strong>{f.name || f.id}</strong></span>
                        <Badge variant="secondary">{f.state || 'ACTIVE'}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}
