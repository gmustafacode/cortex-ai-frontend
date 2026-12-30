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
  Video,
  BarChart3,
  Users,
  Sparkles,
  RefreshCw,
  ShieldAlert,
  AlertTriangle,
  Plus,
  Loader2,
  Send,
  ShoppingBag,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'

export default function TikTokAdsHub() {
  const [accounts, setAccounts] = useState<any[]>([])
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [capabilities, setCapabilities] = useState<any>(null)
  const [rows, setRows] = useState<any[]>([])
  const [audiences, setAudiences] = useState<any[]>([])
  const [pixels, setPixels] = useState<any[]>([])
  const [catalogs, setCatalogs] = useState<any[]>([])
  const [adReviewList, setAdReviewList] = useState<any[]>([])
  const [level, setLevel] = useState('AUCTION_CAMPAIGN')
  const [loading, setLoading] = useState(true)
  const [apiNotice, setApiNotice] = useState<string | null>(null)

  const [newAudienceName, setNewAudienceName] = useState('')
  const [creatingAudience, setCreatingAudience] = useState(false)

  const [eventPixelCode, setEventPixelCode] = useState('')
  const [eventName, setEventName] = useState('CompletePayment')
  const [testEventCode, setTestEventCode] = useState('')
  const [sendingEvent, setSendingEvent] = useState(false)

  const loadBase = async () => {
    setLoading(true)
    try {
      const [capRes, accRes] = await Promise.all([
        api.get('/ads/tiktok/capabilities'),
        api.get('/ads/accounts?provider=tiktok_ads'),
      ])
      setCapabilities(capRes.data)
      const list = accRes.data?.accounts || []
      setAccounts(list)
      if (list.length > 0 && !selectedAccountId) {
        setSelectedAccountId(list[0]._id)
      }
    } catch {
      toast.error('Failed to load TikTok Ads configuration')
    } finally {
      setLoading(false)
    }
  }

  const syncTikTokData = async (accId: string) => {
    if (!accId) return
    setApiNotice(null)
    const [insRes, audRes, pixRes, revRes, catRes] = await Promise.allSettled([
      api.get(`/ads/tiktok/insights?accountId=${accId}&level=${level}`),
      api.get(`/ads/tiktok/audiences?accountId=${accId}`),
      api.get(`/ads/tiktok/pixels?accountId=${accId}`),
      api.get(`/ads/tiktok/ad-review?accountId=${accId}`),
      api.get(`/ads/tiktok/catalogs?accountId=${accId}`),
    ])

    if (insRes.status === 'fulfilled') setRows(insRes.value.data?.rows || [])
    else setApiNotice((insRes as any).reason?.response?.data?.message || 'TikTok Marketing API insights unavailable')

    if (audRes.status === 'fulfilled') setAudiences(audRes.value.data?.audiences || [])
    if (pixRes.status === 'fulfilled') {
      const pixList = pixRes.value.data?.pixels || []
      setPixels(pixList)
      if (pixList[0]?.pixel_code || pixList[0]?.pixel_id) {
        setEventPixelCode(String(pixList[0].pixel_code || pixList[0].pixel_id))
      }
    }
    if (revRes.status === 'fulfilled') setAdReviewList(revRes.value.data?.ads || [])
    if (catRes.status === 'fulfilled') setCatalogs(catRes.value.data?.catalogs || [])
  }

  useEffect(() => {
    loadBase()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedAccountId) syncTikTokData(selectedAccountId)
  }, [selectedAccountId, level]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreateAudience = async () => {
    if (!selectedAccountId || !newAudienceName.trim()) return toast.error('Audience name is required')
    setCreatingAudience(true)
    try {
      await api.post('/ads/tiktok/audiences', {
        accountId: selectedAccountId,
        name: newAudienceName.trim(),
      })
      toast.success('TikTok DMP Custom Audience created')
      setNewAudienceName('')
      syncTikTokData(selectedAccountId)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create TikTok audience')
    } finally {
      setCreatingAudience(false)
    }
  }

  const handleSendEvent = async () => {
    if (!selectedAccountId || !eventPixelCode.trim()) return toast.error('Pixel code is required')
    setSendingEvent(true)
    try {
      await api.post('/ads/tiktok/events', {
        accountId: selectedAccountId,
        pixelCode: eventPixelCode.trim(),
        eventName,
        testEventCode: testEventCode.trim() || undefined,
      })
      toast.success('TikTok Events API payload sent')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to send Events API payload')
    } finally {
      setSendingEvent(false)
    }
  }

  const selectedAccount = accounts.find((a) => a._id === selectedAccountId)

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Video className="h-6 w-6 text-primary" /> TikTok Ads Manager (Marketing API v1.3)
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage TikTok Advertiser accounts, Business Center assets, In-Feed & Spark Ads, DMP Custom Audiences, Pixels & Events API.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild className="text-xs">
            <Link to="/dashboard/ads/accounts">Connect TikTok Ads</Link>
          </Button>
          <Button size="sm" asChild className="gap-1 text-xs">
            <Link to="/dashboard/ads/campaigns/new"><Plus className="h-3.5 w-3.5" /> Create TikTok Campaign</Link>
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 text-xs space-y-1">
        <p className="font-semibold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> TikTok Marketing API & Spark Ads Policy
        </p>
        <p className="text-muted-foreground">
          {capabilities?.policyNote ||
            'TikTok Marketing API v1.3 operates separately from organic TikTok Login Kit. Spark Ads require an authorized creator item code (tiktokAuthCode); initial launches remain DISABLE (paused) until explicitly enabled.'}
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3 text-xs">
            <ShieldAlert className="h-8 w-8 mx-auto text-amber-600" />
            <p className="font-semibold text-sm">No TikTok Advertiser Account Connected</p>
            <p className="text-muted-foreground max-w-md mx-auto">
              Authorize TikTok For Business Marketing API (`TIKTOK_ADS_APP_ID` & Advertiser OAuth) in Ad Accounts to sync Business Center IDs, Pixels, DMP Audiences, and Integrated Reporting.
            </p>
            <Button size="sm" asChild><Link to="/dashboard/ads/accounts">Connect TikTok Ads Account</Link></Button>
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
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger className="w-48 h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="AUCTION_CAMPAIGN">Campaign Level</SelectItem>
                <SelectItem value="AUCTION_ADGROUP">Ad Group Level</SelectItem>
                <SelectItem value="AUCTION_AD">Ad Creative Level</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={() => syncTikTokData(selectedAccountId)} className="h-9 text-xs gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Report
            </Button>
          </div>

          {apiNotice && (
            <div className="rounded border border-amber-300 bg-amber-50/40 p-3 text-xs text-amber-800">{apiNotice}</div>
          )}

          <Tabs defaultValue="insights" className="space-y-4">
            <TabsList>
              <TabsTrigger value="insights"><BarChart3 className="h-3.5 w-3.5 mr-1" /> Performance & Video ({rows.length})</TabsTrigger>
              <TabsTrigger value="audiences"><Users className="h-3.5 w-3.5 mr-1" /> DMP Audiences ({audiences.length})</TabsTrigger>
              <TabsTrigger value="events"><Send className="h-3.5 w-3.5 mr-1" /> Pixels & Events API ({pixels.length})</TabsTrigger>
              <TabsTrigger value="assets"><Sparkles className="h-3.5 w-3.5 mr-1" /> Spark Ads, Catalogs & Review</TabsTrigger>
            </TabsList>

            <TabsContent value="insights">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">TikTok Integrated Reporting ({selectedAccount?.currency})</CardTitle>
                  <CardDescription className="text-xs">Advertiser ID: {selectedAccount?.externalAccountId} · Timezone: {selectedAccount?.timezone}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {rows.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center">No reporting rows returned by TikTok Marketing API for the last 30 days.</p>
                  ) : (
                    rows.map((r) => (
                      <div key={r.id || r.name} className="border rounded p-3 flex flex-wrap justify-between items-center gap-2">
                        <div>
                          <p className="font-semibold text-sm">{r.name}</p>
                          <p className="text-muted-foreground">ID: {r.id} · 2s Views: {r.video2sViews} · 6s Views: {r.video6sViews}</p>
                        </div>
                        <div className="font-mono text-[11px]">
                          Spend: {r.spend.toFixed(2)} {selectedAccount?.currency} · Impr: {r.impressions} · Clicks: {r.clicks} · Conv: {r.conversions}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="audiences">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">TikTok DMP Custom Audiences</CardTitle>
                  <CardDescription className="text-xs">Create and inspect Custom Audiences scoped to Advertiser {selectedAccount?.externalAccountId}.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="flex flex-wrap gap-2 items-end">
                    <div>
                      <Label>New Audience Name</Label>
                      <Input value={newAudienceName} onChange={(e) => setNewAudienceName(e.target.value)} placeholder="e.g. Video Viewers 75%" className="w-64 h-8 mt-1" />
                    </div>
                    <Button size="sm" onClick={handleCreateAudience} disabled={creatingAudience} className="h-8">
                      {creatingAudience && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                      Create Audience
                    </Button>
                  </div>
                  {audiences.length === 0 ? (
                    <p className="text-muted-foreground">No DMP custom audiences returned for this advertiser.</p>
                  ) : (
                    audiences.map((aud: any) => (
                      <div key={aud.custom_audience_id || aud.name} className="border rounded p-2.5 flex justify-between">
                        <span><strong>{aud.name || aud.custom_audience_name}</strong> ({aud.audience_type || 'CUSTOM'})</span>
                        <Badge variant="outline">{aud.is_valid === false ? 'Pending' : 'Ready'}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="events">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">TikTok Pixels & Events API (v1.3)</CardTitle>
                  <CardDescription className="text-xs">Verify Pixel discovery and test server-side Events API tracking.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                      <Label>Pixel Code</Label>
                      <Input value={eventPixelCode} onChange={(e) => setEventPixelCode(e.target.value)} placeholder="Pixel code or ID" className="h-8 mt-1" />
                    </div>
                    <div>
                      <Label>Event Name</Label>
                      <Select value={eventName} onValueChange={setEventName}>
                        <SelectTrigger className="h-8 mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['CompletePayment', 'SubmitForm', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'CompleteRegistration'].map((ev) => (
                            <SelectItem key={ev} value={ev}>{ev}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Test Event Code (Optional)</Label>
                      <Input value={testEventCode} onChange={(e) => setTestEventCode(e.target.value)} placeholder="e.g. TEST12345" className="h-8 mt-1" />
                    </div>
                  </div>
                  <Button size="sm" onClick={handleSendEvent} disabled={sendingEvent} className="h-8 gap-1.5">
                    {sendingEvent ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Send TikTok Events API Payload
                  </Button>

                  <div className="pt-2 space-y-1.5">
                    {pixels.length === 0 ? (
                      <p className="text-muted-foreground">No TikTok Pixels discovered on this advertiser account.</p>
                    ) : (
                      pixels.map((p: any) => (
                        <div key={p.pixel_id} className="border rounded p-2.5 flex justify-between">
                          <span className="font-semibold">{p.pixel_name || p.pixel_id}</span>
                          <span className="font-mono text-muted-foreground">{p.pixel_code || p.pixel_id}</span>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="assets" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><ShoppingBag className="h-4 w-4 text-primary" /> Business Centers & Catalogs</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {(selectedAccount?.assets?.businessCenterIds || []).map((bc: any) => (
                    <div key={bc.id} className="border rounded p-2.5 flex justify-between">
                      <span><strong>{bc.name}</strong></span>
                      <span className="font-mono text-muted-foreground">BC ID: {bc.id}</span>
                    </div>
                  ))}
                  {catalogs.length === 0 ? (
                    <p className="text-muted-foreground">No TikTok Business Center product catalogs returned.</p>
                  ) : (
                    catalogs.map((cat: any) => (
                      <div key={cat.catalog_id} className="border rounded p-2.5 flex justify-between">
                        <span><strong>{cat.catalog_name}</strong> ({cat.catalog_type})</span>
                        <Badge variant="outline">{cat.catalog_id}</Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Ad Review & Spark Ads Status</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  {adReviewList.length === 0 ? (
                    <p className="text-muted-foreground">No active or paused TikTok ads found in moderation queue.</p>
                  ) : (
                    adReviewList.map((ad: any) => (
                      <div key={ad.adId} className="border rounded p-2.5 flex justify-between items-center">
                        <span>
                          <strong>{ad.adName}</strong> {ad.isSparkAd && <Badge className="ml-1 text-[10px]">Spark Ad</Badge>}
                        </span>
                        <div className="flex gap-1.5">
                          <Badge variant="outline">{ad.operationStatus}</Badge>
                          <Badge variant="secondary">{ad.secondaryStatus}</Badge>
                        </div>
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
