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
  Youtube,
  BarChart3,
  RefreshCw,
  ShieldAlert,
  AlertTriangle,
  Plus,
  Loader2,
  Target,
  Info,
} from 'lucide-react'
import { toast } from 'sonner'

export default function GoogleAdsHub() {
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [capabilities, setCapabilities] = useState<any>(null)
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [conversions, setConversions] = useState<any[]>([])
  const [dateRange, setDateRange] = useState('LAST_30_DAYS')
  const [loading, setLoading] = useState(true)
  const [apiNotice, setApiNotice] = useState<string | null>(null)

  const [newConvName, setNewConvName] = useState('')
  const [newConvCategory, setNewConvCategory] = useState('LEAD')
  const [creatingConv, setCreatingConv] = useState(false)

  const loadBase = async () => {
    setLoading(true)
    try {
      const [capRes, accRes] = await Promise.all([
        api.get('/ads/google/capabilities'),
        api.get('/ads/accounts?provider=google_ads'),
      ])
      setCapabilities(capRes.data)
      const list = accRes.data?.accounts || []
      setAccounts(list)
      if (list.length > 0 && !selectedAccountId) {
        setSelectedAccountId(list[0]._id)
      }
    } catch {
      toast.error('Failed to load Google Ads & YouTube configuration')
    } finally {
      setLoading(false)
    }
  }

  const syncGoogleData = async (accId: string) => {
    if (!accId) return
    setApiNotice(null)
    const [insRes, convRes] = await Promise.allSettled([
      api.get(`/ads/google/insights?accountId=${accId}&dateRange=${dateRange}`),
      api.get(`/ads/google/conversions?accountId=${accId}`),
    ])
    if (insRes.status === 'fulfilled') setCampaigns(insRes.value.data?.campaigns || [])
    else setApiNotice((insRes as any).reason?.response?.data?.message || 'Google Ads insights unavailable')

    if (convRes.status === 'fulfilled') setConversions(convRes.value.data?.conversionActions || [])
  }

  useEffect(() => {
    loadBase()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedAccountId) syncGoogleData(selectedAccountId)
  }, [selectedAccountId, dateRange]) // eslint-disable-line react-hooks/exhaustive-deps

  const createConversion = async () => {
    if (!selectedAccountId || !newConvName.trim()) return toast.error('Conversion action name is required')
    setCreatingConv(true)
    try {
      await api.post('/ads/google/conversions', {
        accountId: selectedAccountId,
        name: newConvName.trim(),
        category: newConvCategory,
      })
      toast.success('Google Ads conversion action created')
      setNewConvName('')
      syncGoogleData(selectedAccountId)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create conversion action')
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
            <Youtube className="h-6 w-6 text-red-600" /> Google Ads & YouTube Advertising
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage Google Search, Display, Performance Max, Shopping, and YouTube Demand Gen campaigns via Google Ads API.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild className="text-xs">
            <Link to="/dashboard/ads/accounts">Connect Google Ads</Link>
          </Button>
          <Button size="sm" asChild className="gap-1 text-xs">
            <Link to="/dashboard/ads/campaigns/new"><Plus className="h-3.5 w-3.5" /> Create Google / YouTube Campaign</Link>
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 text-xs space-y-1">
        <p className="font-semibold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> Official Google Ads API & YouTube Limitation Notice
        </p>
        <p className="text-muted-foreground">
          {capabilities?.youtubeAdvertisingPolicy?.legacyVideoApiLimitation ||
            'YouTube paid advertising uses Google Ads API Demand Gen campaigns for programmatic creation. Legacy Google Ads VIDEO campaigns are read/report and pause/resume only in Google Ads API.'}
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3 text-xs">
            <ShieldAlert className="h-8 w-8 mx-auto text-amber-600" />
            <p className="font-semibold text-sm">No Google Ads Customer Account Connected</p>
            <p className="text-muted-foreground max-w-md mx-auto">
              Authorize Google Ads (`adwords` scope + Developer Token) in Ad Accounts to retrieve GAQL campaign performance, YouTube Demand Gen campaigns, linked YouTube channels, and conversion actions.
            </p>
            <Button size="sm" asChild><Link to="/dashboard/ads/accounts">Connect Google Ads Account</Link></Button>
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
                    {a.accountName} ({a.externalAccountId}) {a.isSandboxOrTest ? '[Test]' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-44 h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="TODAY">Today</SelectItem>
                <SelectItem value="YESTERDAY">Yesterday</SelectItem>
                <SelectItem value="LAST_7_DAYS">Last 7 Days</SelectItem>
                <SelectItem value="LAST_30_DAYS">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={() => syncGoogleData(selectedAccountId)} className="h-9 text-xs gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh GAQL
            </Button>
          </div>

          {apiNotice && (
            <div className="rounded border border-amber-300 bg-amber-50/40 p-3 text-xs text-amber-800">{apiNotice}</div>
          )}

          <Tabs defaultValue="campaigns" className="space-y-4">
            <TabsList>
              <TabsTrigger value="campaigns"><BarChart3 className="h-3.5 w-3.5 mr-1" /> Campaigns & YouTube Insights ({campaigns.length})</TabsTrigger>
              <TabsTrigger value="conversions"><Target className="h-3.5 w-3.5 mr-1" /> Conversion Actions ({conversions.length})</TabsTrigger>
              <TabsTrigger value="youtube-assets">Linked YouTube Channels</TabsTrigger>
            </TabsList>

            <TabsContent value="campaigns">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Google Ads GAQL Performance ({selectedAccount?.currency})</CardTitle>
                  <CardDescription className="text-xs">Account ID: {selectedAccount?.externalAccountId} · Timezone: {selectedAccount?.timezone}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {campaigns.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center">No campaign rows returned by Google Ads GAQL for this date window.</p>
                  ) : (
                    campaigns.map((c) => (
                      <div key={c.campaignId} className="border rounded p-3 flex flex-wrap justify-between items-center gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm">{c.campaignName}</span>
                            <Badge variant="outline" className="text-[10px]">{c.channelType}</Badge>
                            <Badge variant="secondary" className="text-[10px]">{c.status}</Badge>
                            {c.isLegacyVideoReadOnly && (
                              <Badge variant="outline" className="text-[10px] border-amber-500 text-amber-700">
                                Legacy VIDEO (Read/Pause Only)
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="font-mono text-[11px]">
                          Spend: {c.spend.toFixed(2)} {selectedAccount?.currency} · Impr: {c.impressions} · Clicks: {c.clicks} · Conv: {c.conversions}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="conversions">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Google Ads Conversion Actions</CardTitle>
                  <CardDescription className="text-xs">Create or inspect conversion actions synced to your Google Ads customer account.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="flex flex-wrap gap-2 items-end">
                    <div>
                      <Label>New Conversion Action Name</Label>
                      <Input value={newConvName} onChange={(e) => setNewConvName(e.target.value)} placeholder="e.g. Website Demo Signup" className="w-64 h-8 mt-1" />
                    </div>
                    <div>
                      <Label>Category</Label>
                      <Select value={newConvCategory} onValueChange={setNewConvCategory}>
                        <SelectTrigger className="w-40 h-8 mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['LEAD', 'PURCHASE', 'SIGNUP', 'PAGE_VIEW', 'ADD_TO_CART'].map((cat) => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button size="sm" onClick={createConversion} disabled={creatingConv} className="h-8">
                      {creatingConv && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                      Create Conversion Action
                    </Button>
                  </div>

                  {conversions.length === 0 ? (
                    <p className="text-muted-foreground">No conversion actions returned for this customer account.</p>
                  ) : (
                    conversions.map((ca) => (
                      <div key={ca.id} className="border rounded p-2.5 flex justify-between">
                        <span><strong>{ca.name}</strong> ({ca.category} · {ca.type})</span>
                        <Badge variant="outline">{ca.status}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="youtube-assets">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Info className="h-4 w-4 text-primary" /> Linked YouTube Channels</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {(selectedAccount?.assets?.youtubeChannels || []).length === 0 ? (
                    <p className="text-muted-foreground">No YouTube channels discovered under this OAuth identity yet.</p>
                  ) : (
                    selectedAccount.assets.youtubeChannels.map((ch: any) => (
                      <div key={ch.id} className="border rounded p-2.5 flex justify-between">
                        <span className="font-semibold">{ch.title}</span>
                        <span className="font-mono text-muted-foreground">{ch.id}</span>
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
