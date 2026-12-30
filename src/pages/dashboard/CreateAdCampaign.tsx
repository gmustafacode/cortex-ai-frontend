import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Wand2,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Image as ImageIcon,
  ShieldAlert,
  Loader2,
  Rocket,
  Save,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'

const PLATFORM_CARDS = [
  { key: 'meta_ads', label: 'Meta Ads (Facebook, IG, Messenger, WhatsApp)', backendProvider: 'meta_ads', badge: 'Meta Marketing API' },
  { key: 'google_ads', label: 'Google Ads (Search, Display, PMax, Shopping)', backendProvider: 'google_ads', badge: 'Google Ads API' },
  { key: 'youtube_ads', label: 'YouTube Advertising (Demand Gen / Video)', backendProvider: 'google_ads', defaultCampaignType: 'DEMAND_GEN', badge: 'Via Google Ads API' },
  { key: 'tiktok_ads', label: 'TikTok Ads (In-Feed & Spark Ads)', backendProvider: 'tiktok_ads', badge: 'TikTok Marketing API' },
  { key: 'linkedin_ads', label: 'LinkedIn Ads (Sponsored Content & Leads)', backendProvider: 'linkedin_ads', badge: 'LinkedIn Ads API' },
  { key: 'x_ads', label: 'X Ads (Promoted Posts & Reach)', backendProvider: 'x_ads', badge: 'X Ads API v12' },
  { key: 'pinterest_ads', label: 'Pinterest Ads (Promoted & Shopping Pins)', backendProvider: 'pinterest_ads', badge: 'Pinterest API v5' },
  { key: 'snapchat_ads', label: 'Snapchat Ads (Snap & Story Ads)', backendProvider: 'snapchat_ads', badge: 'Snapchat API' },
  { key: 'microsoft_ads', label: 'Microsoft Advertising (Bing & Audience)', backendProvider: 'microsoft_ads', badge: 'Microsoft Ads API' },
  { key: 'reddit_ads', label: 'Reddit Ads (Feed & Conversation)', backendProvider: 'reddit_ads', badge: 'Reddit Ads API v3' },
]

const STEPS = [
  '1. Platform',
  '2. Ad Account',
  '3. Objective',
  '4. Details',
  '5. Audience',
  '6. Budget & Bid',
  '7. Ad Format',
  '8. Creative',
  '9. Tracking',
  '10. Preview',
  '11. Launch / Save',
]

export default function CreateAdCampaign() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [specs, setSpecs] = useState<Record<string, any>>({})
  const [accounts, setAccounts] = useState<any[]>([])
  const [mediaAssets, setMediaAssets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Step 1-2
  const [selectedUiPlatform, setSelectedUiPlatform] = useState('meta_ads')
  const [selectedAccountId, setSelectedAccountId] = useState('')

  // Step 3-4
  const [objective, setObjective] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [campaignType, setCampaignType] = useState('')
  const [buyingType, setBuyingType] = useState('AUCTION')
  const [specialCategory, setSpecialCategory] = useState('NONE')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [attributionSetting, setAttributionSetting] = useState('7d_click_1d_view')

  // Step 5
  const [adGroupName, setAdGroupName] = useState('')
  const [countriesText, setCountriesText] = useState('US, GB, CA')
  const [ageMin, setAgeMin] = useState('18')
  const [ageMax, setAgeMax] = useState('65')
  const [gender, setGender] = useState<'all' | 'male' | 'female'>('all')
  const [languagesText, setLanguagesText] = useState('en')
  const [interestsText, setInterestsText] = useState('')
  const [keywordsText, setKeywordsText] = useState('')
  const [negativeKeywordsText, setNegativeKeywordsText] = useState('')
  const [selectedPlacements, setSelectedPlacements] = useState<string[]>([])
  const [audienceExpansion, setAudienceExpansion] = useState(false)

  // Step 6
  const [budgetScope, setBudgetScope] = useState<'campaign' | 'ad_group'>('campaign')
  const [budgetType, setBudgetType] = useState('daily')
  const [budgetAmount, setBudgetAmount] = useState('25')
  const [bidStrategy, setBidStrategy] = useState('')
  const [bidCap, setBidCap] = useState('')
  const [targetCpa, setTargetCpa] = useState('')
  const [targetRoas, setTargetRoas] = useState('')
  const [optimizationGoal, setOptimizationGoal] = useState('')

  // Step 7-8
  const [adName, setAdName] = useState('')
  const [adFormat, setAdFormat] = useState('')
  const [primaryText, setPrimaryText] = useState('')
  const [headline, setHeadline] = useState('')
  const [description, setDescription] = useState('')
  const [cta, setCta] = useState('LEARN_MORE')
  const [destinationUrl, setDestinationUrl] = useState('https://')
  const [utmParams, setUtmParams] = useState('utm_source=cortexai&utm_medium=paid')
  const [tiktokAuthCode, setTiktokAuthCode] = useState('')
  const [selectedMediaUrls, setSelectedMediaUrls] = useState<any[]>([])
  const [aiCopyLoading, setAiCopyLoading] = useState(false)

  // Step 9
  const [pixelId, setPixelId] = useState('')
  const [conversionActionId, setConversionActionId] = useState('')
  const [capiEnabled, setCapiEnabled] = useState(false)

  // Step 11 Spend confirmation & submission
  const [submitting, setSubmitting] = useState(false)
  const [launchModalOpen, setLaunchModalOpen] = useState(false)
  const [spendConfirmed, setSpendConfirmed] = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([api.get('/ads/specs'), api.get('/ads/accounts?selectedOnly=true'), api.get('/media-library?limit=30')])
      .then(([specRes, accRes, mediaRes]) => {
        setSpecs(specRes.data?.specs || {})
        setAccounts(accRes.data?.accounts || [])
        setMediaAssets(mediaRes.data?.assets || [])
      })
      .catch(() => toast.error('Failed to load Ads Manager configuration'))
      .finally(() => setLoading(false))
  }, [])

  const uiChoice = PLATFORM_CARDS.find((p) => p.key === selectedUiPlatform) || PLATFORM_CARDS[0]
  const backendProvider = uiChoice.backendProvider
  const currentSpec = specs[backendProvider] || null

  const matchingAccounts = useMemo(
    () => accounts.filter((a) => a.provider === backendProvider && a.status === 'active'),
    [accounts, backendProvider]
  )

  const selectedAccount = useMemo(
    () => matchingAccounts.find((a) => a._id === selectedAccountId) || matchingAccounts[0] || null,
    [matchingAccounts, selectedAccountId]
  )

  // Sync spec defaults whenever platform changes
  useEffect(() => {
    if (!currentSpec) return
    setObjective(currentSpec.objectives?.[0]?.value || '')
    setCampaignType(uiChoice.defaultCampaignType || currentSpec.campaignTypes?.[0] || '')
    setBuyingType(currentSpec.buyingTypes?.[0] || 'AUCTION')
    setBudgetType(currentSpec.budgetTypes?.[0] || 'daily')
    setBidStrategy(currentSpec.bidStrategies?.[0] || '')
    setOptimizationGoal(currentSpec.optimizationGoals?.[0] || '')
    setAdFormat(currentSpec.formats?.[0]?.value || '')
    setCta(currentSpec.ctas?.[0] || 'LEARN_MORE')
    setSelectedPlacements(currentSpec.placements?.slice(0, 2) || [])
    if (matchingAccounts.length > 0 && !matchingAccounts.some((a) => a._id === selectedAccountId)) {
      setSelectedAccountId(matchingAccounts[0]._id)
    } else if (matchingAccounts.length === 0) {
      setSelectedAccountId('')
    }
  }, [selectedUiPlatform, specs]) // eslint-disable-line react-hooks/exhaustive-deps

  const accountCurrency = selectedAccount?.currency || 'USD'
  const accountTimezone = selectedAccount?.timezone || 'UTC'

  const generateAiAdCopy = async () => {
    setAiCopyLoading(true)
    try {
      const res = await api.post('/ai/generate', {
        topic: `${campaignName || 'Product promotion'} on ${currentSpec?.label || backendProvider}`,
        platform: backendProvider.replace('_ads', ''),
        tone: 'persuasive',
      })
      const text = res.data?.content || res.data?.post?.content || ''
      if (text) {
        setPrimaryText(text.slice(0, currentSpec?.textLimits?.primaryTextMax || 500))
        if (!headline) setHeadline((campaignName || 'Discover More').slice(0, currentSpec?.textLimits?.headlineMax || 60))
        toast.success('AI draft copy generated (editable)')
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'AI provider not configured or unavailable')
    } finally {
      setAiCopyLoading(false)
    }
  }

  const toggleMediaAsset = (asset: any) => {
    setSelectedMediaUrls((prev) => {
      const exists = prev.some((m) => m.url === asset.url)
      if (exists) return prev.filter((m) => m.url !== asset.url)
      return [...prev, { url: asset.url, resourceType: asset.resourceType || 'image', width: asset.width, height: asset.height }]
    })
  }

  const buildPayload = (submitForApproval: boolean) => ({
    advertisingAccountId: selectedAccount?._id,
    provider: backendProvider,
    submitForApproval,
    campaign: {
      name: campaignName.trim() || `${uiChoice.label} Campaign`,
      campaignType,
      objective,
      buyingType,
      specialAdCategories: specialCategory === 'NONE' ? [] : [specialCategory],
      budgetScope,
      budgetType,
      budgetAmount: Number(budgetAmount) || 0,
      currency: accountCurrency,
      timezone: accountTimezone,
      bidStrategy,
      bidCap: bidCap ? Number(bidCap) : null,
      targetCpa: targetCpa ? Number(targetCpa) : null,
      targetRoas: targetRoas ? Number(targetRoas) : null,
      optimizationGoal,
      attributionSetting,
      startDate: startDate || null,
      endDate: endDate || null,
      tracking: {
        pixelId: pixelId.trim() || null,
        conversionActionId: conversionActionId.trim() || null,
        capiEnabled,
        utmParameters: utmParams.trim(),
      },
    },
    adGroup: {
      name: adGroupName.trim() || `${campaignName.trim() || 'Ad Set'} 1`,
      targeting: {
        locations: countriesText.split(',').map((c) => ({ country: c.trim().toUpperCase() })).filter((l) => l.country),
        ageMin: Number(ageMin) || 18,
        ageMax: Number(ageMax) || 65,
        genders: [gender],
        languages: languagesText.split(',').map((l) => l.trim()).filter(Boolean),
        interests: interestsText.split(',').map((i) => i.trim()).filter(Boolean),
        keywords: keywordsText.split(',').map((k) => ({ text: k.trim(), matchType: 'BROAD' })).filter((k) => k.text),
        negativeKeywords: negativeKeywordsText.split(',').map((k) => k.trim()).filter(Boolean),
        placements: selectedPlacements,
        audienceExpansion,
      },
    },
    ad: {
      name: adName.trim() || `${campaignName.trim() || 'Creative'} 1`,
      format: adFormat,
      creative: {
        primaryText,
        headline,
        description,
        callToAction: cta,
        destinationUrl,
        utmParameters: utmParams,
        tiktokAuthCode: tiktokAuthCode.trim() || undefined,
        mediaUrls: selectedMediaUrls,
      },
    },
  })

  const saveCampaign = async (submitForApproval: boolean) => {
    if (!selectedAccount) {
      return toast.error('Connect and select an authorized advertising account in Step 2 first.')
    }
    setSubmitting(true)
    try {
      const res = await api.post('/ads/campaigns', buildPayload(submitForApproval))
      toast.success(submitForApproval ? 'Campaign submitted for workspace approval' : 'Campaign draft saved')
      navigate(`/dashboard/ads/campaigns`)
      return res.data?.campaign
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Campaign validation failed')
      return null
    } finally {
      setSubmitting(false)
    }
  }

  const launchNowWithConfirmation = async () => {
    if (!selectedAccount) return toast.error('Connect an authorized Ad Account first.')
    if (!spendConfirmed) return toast.error('Please check the explicit spend confirmation box.')
    setSubmitting(true)
    try {
      const createdRes = await api.post('/ads/campaigns', buildPayload(false))
      const created = createdRes.data?.campaign
      const launchRes = await api.post(`/ads/campaigns/${created._id}/launch`, {
        spendConfirmed: true,
        confirmedBudgetAmount: Number(budgetAmount),
        confirmedCurrency: accountCurrency,
      })
      toast.success(`Launched on ${uiChoice.label}! Provider ID: ${launchRes.data?.campaign?.externalCampaignId}`)
      setLaunchModalOpen(false)
      navigate('/dashboard/ads/campaigns')
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Provider launch blocked or failed.'
      toast.error(msg)
      // If draft was saved but provider isn't configured yet, keep user informed honestly
      setLaunchModalOpen(false)
    } finally {
      setSubmitting(false)
    }
  }

  const localValidationIssues = useMemo(() => {
    const errs: string[] = []
    if (!selectedAccount) errs.push('No active authorized Ad Account connected for this network.')
    if (!campaignName.trim()) errs.push('Campaign name is blank.')
    if (!(Number(budgetAmount) > 0)) errs.push('Budget amount must be greater than 0.')
    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) errs.push('End date must be after start date.')
    if (!pixelId.trim() && !conversionActionId.trim()) errs.push('Warning: No conversion tracking ID configured.')
    return errs
  }, [selectedAccount, campaignName, budgetAmount, startDate, endDate, pixelId, conversionActionId])

  if (loading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wand2 className="h-6 w-6 text-primary" /> Create Advertising Campaign
          </h1>
          <p className="text-sm text-muted-foreground">
            11-step self-service campaign builder dynamically adapted to {currentSpec?.label || uiChoice.label}.
          </p>
        </div>
        <Button variant="outline" size="sm" asChild className="text-xs">
          <Link to="/dashboard/ads/campaigns">Back to Campaigns</Link>
        </Button>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap gap-1.5">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
              step === idx
                ? 'bg-primary text-primary-foreground border-primary'
                : idx < step
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'bg-muted/40 text-muted-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{STEPS[step]}</CardTitle>
          <CardDescription className="text-xs">
            Provider: <strong>{uiChoice.label}</strong>
            {selectedAccount ? ` · Account: ${selectedAccount.accountName} (${selectedAccount.currency}, ${selectedAccount.timezone})` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          {/* STEP 1 */}
          {step === 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {PLATFORM_CARDS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSelectedUiPlatform(p.key)}
                  className={`text-left border rounded-lg p-3 transition-all ${
                    selectedUiPlatform === p.key ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/40'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-semibold text-sm">{p.label}</span>
                    <Badge variant="outline" className="text-[10px] shrink-0">{p.badge}</Badge>
                  </div>
                </button>
              ))}
              {currentSpec?.youtubeLimitationNote && (
                <div className="sm:col-span-2 rounded-md border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-3 text-amber-800 dark:text-amber-300">
                  {currentSpec.youtubeLimitationNote}
                </div>
              )}
            </div>
          )}

          {/* STEP 2 */}
          {step === 1 && (
            <div className="space-y-3">
              {matchingAccounts.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center space-y-3">
                  <ShieldAlert className="h-7 w-7 mx-auto text-amber-600" />
                  <p className="font-semibold text-sm">No Connected {uiChoice.badge} Ad Account Found</p>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Launching requires a connected & authorized advertising account with active OAuth permissions.
                  </p>
                  <div className="flex justify-center gap-2">
                    <Button size="sm" asChild><Link to="/dashboard/ads/accounts">Connect Ad Account</Link></Button>
                    <Button size="sm" variant="outline" asChild><Link to="/dashboard/platform-access">Request Platform Access</Link></Button>
                  </div>
                </div>
              ) : (
                matchingAccounts.map((acc) => (
                  <button
                    key={acc._id}
                    type="button"
                    onClick={() => setSelectedAccountId(acc._id)}
                    className={`w-full text-left border rounded-lg p-3 flex items-center justify-between ${
                      selectedAccount?._id === acc._id ? 'border-primary bg-primary/5' : ''
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-sm">{acc.accountName}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {acc.externalAccountId} · {acc.currency} · {acc.timezone}
                      </p>
                    </div>
                    <Badge>{acc.status}</Badge>
                  </button>
                ))
              )}
            </div>
          )}

          {/* STEP 3 */}
          {step === 2 && currentSpec && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {currentSpec.objectives.map((obj: any) => (
                <button
                  key={obj.value}
                  type="button"
                  onClick={() => setObjective(obj.value)}
                  className={`text-left border rounded-lg p-3 ${objective === obj.value ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/40'}`}
                >
                  <p className="font-semibold text-sm">{obj.label}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">{obj.value}</p>
                </button>
              ))}
            </div>
          )}

          {/* STEP 4 */}
          {step === 3 && currentSpec && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Campaign Name *</Label>
                  <Input value={campaignName} onChange={(e) => setCampaignName(e.target.value)} placeholder="e.g. Q1 Product Launch" className="mt-1" />
                </div>
                <div>
                  <Label>Campaign Type</Label>
                  <Select value={campaignType} onValueChange={setCampaignType}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {currentSpec.campaignTypes.map((t: string) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Buying Type</Label>
                  <Select value={buyingType} onValueChange={setBuyingType}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {currentSpec.buyingTypes.map((b: string) => (
                        <SelectItem key={b} value={b}>{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Special Ad Category</Label>
                  <Select value={specialCategory} onValueChange={setSpecialCategory}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {currentSpec.specialAdCategories.map((c: string) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Start Date (optional)</Label>
                  <Input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>End Date (optional)</Label>
                  <Input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1" />
                </div>
              </div>
              <div>
                <Label>Attribution Setting</Label>
                <Input value={attributionSetting} onChange={(e) => setAttributionSetting(e.target.value)} className="mt-1" />
              </div>
            </div>
          )}

          {/* STEP 5 */}
          {step === 4 && currentSpec && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Ad Set / Ad Group Name</Label>
                  <Input value={adGroupName} onChange={(e) => setAdGroupName(e.target.value)} placeholder="Core Audience Ad Set" className="mt-1" />
                </div>
                <div>
                  <Label>Countries / Locations (ISO comma-separated)</Label>
                  <Input value={countriesText} onChange={(e) => setCountriesText(e.target.value)} placeholder="US, GB, CA" className="mt-1" />
                </div>
                {currentSpec.targetingCapabilities?.ageRange && (
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label>Age Min</Label><Input type="number" value={ageMin} onChange={(e) => setAgeMin(e.target.value)} className="mt-1" /></div>
                    <div><Label>Age Max</Label><Input type="number" value={ageMax} onChange={(e) => setAgeMax(e.target.value)} className="mt-1" /></div>
                  </div>
                )}
                {currentSpec.targetingCapabilities?.gender && (
                  <div>
                    <Label>Gender</Label>
                    <Select value={gender} onValueChange={(v: any) => setGender(v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div>
                  <Label>Languages (comma-separated)</Label>
                  <Input value={languagesText} onChange={(e) => setLanguagesText(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Interests / Professional Attributes</Label>
                  <Input value={interestsText} onChange={(e) => setInterestsText(e.target.value)} placeholder="SaaS, Marketing, B2B" className="mt-1" />
                </div>
              </div>
              {currentSpec.targetingCapabilities?.keywords && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Target Keywords (comma-separated)</Label>
                    <Input value={keywordsText} onChange={(e) => setKeywordsText(e.target.value)} placeholder="social media scheduler, marketing platform" className="mt-1" />
                  </div>
                  <div>
                    <Label>Negative Keywords (Exclusions)</Label>
                    <Input value={negativeKeywordsText} onChange={(e) => setNegativeKeywordsText(e.target.value)} placeholder="free download, crack" className="mt-1" />
                  </div>
                </div>
              )}
              <div>
                <Label>Supported Placements</Label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {currentSpec.placements.map((pl: string) => (
                    <label key={pl} className="flex items-center gap-1.5 border rounded px-2 py-1 cursor-pointer">
                      <Checkbox
                        checked={selectedPlacements.includes(pl)}
                        onCheckedChange={(chk) =>
                          setSelectedPlacements((prev) => (chk ? [...prev, pl] : prev.filter((x) => x !== pl)))
                        }
                      />
                      <span className="font-mono text-[11px]">{pl}</span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={audienceExpansion} onCheckedChange={(v) => setAudienceExpansion(Boolean(v))} />
                Enable provider audience expansion where permitted
              </label>
            </div>
          )}

          {/* STEP 6 */}
          {step === 5 && currentSpec && (
            <div className="space-y-3">
              <div className="rounded bg-muted/50 border p-2.5 flex justify-between items-center">
                <span>Account Currency & Timezone (Locked — zero silent currency conversion)</span>
                <Badge>{accountCurrency} · {accountTimezone}</Badge>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label>Budget Scope</Label>
                  <Select value={budgetScope} onValueChange={(v: any) => setBudgetScope(v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="campaign">Campaign Budget</SelectItem>
                      <SelectItem value="ad_group">Ad Set / Ad Group Budget</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Budget Type</Label>
                  <Select value={budgetType} onValueChange={setBudgetType}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {currentSpec.budgetTypes.map((bt: string) => (
                        <SelectItem key={bt} value={bt}>{bt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Budget ({accountCurrency}) * (min ~{currentSpec.minDailyBudgetUsd})</Label>
                  <Input type="number" min="1" value={budgetAmount} onChange={(e) => setBudgetAmount(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Bid Strategy</Label>
                  <Select value={bidStrategy} onValueChange={setBidStrategy}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {currentSpec.bidStrategies.map((bs: string) => (
                        <SelectItem key={bs} value={bs}>{bs}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Optimization Goal</Label>
                  <Select value={optimizationGoal} onValueChange={setOptimizationGoal}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {currentSpec.optimizationGoals.map((og: string) => (
                        <SelectItem key={og} value={og}>{og}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Bid / Cost Cap ({accountCurrency}, optional)</Label>
                  <Input type="number" value={bidCap} onChange={(e) => setBidCap(e.target.value)} placeholder="Optional cap" className="mt-1" />
                </div>
                <div>
                  <Label>Target CPA ({accountCurrency}, optional)</Label>
                  <Input type="number" value={targetCpa} onChange={(e) => setTargetCpa(e.target.value)} placeholder="Optional" className="mt-1" />
                </div>
                <div>
                  <Label>Target ROAS (optional)</Label>
                  <Input type="number" step="0.1" value={targetRoas} onChange={(e) => setTargetRoas(e.target.value)} placeholder="e.g. 2.5" className="mt-1" />
                </div>
              </div>
            </div>
          )}

          {/* STEP 7 */}
          {step === 6 && currentSpec && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {currentSpec.formats.map((f: any) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setAdFormat(f.value)}
                  className={`text-left border rounded-lg p-3 ${adFormat === f.value ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/40'}`}
                >
                  <p className="font-semibold text-sm">{f.label}</p>
                  <p className="text-[11px] text-muted-foreground">Media requirement: {f.requiresMedia}</p>
                </button>
              ))}
            </div>
          )}

          {/* STEP 8 */}
          {step === 7 && currentSpec && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Creative Copy (Max primary: {currentSpec.textLimits.primaryTextMax} · headline: {currentSpec.textLimits.headlineMax})</Label>
                <Button type="button" size="sm" variant="outline" onClick={generateAiAdCopy} disabled={aiCopyLoading} className="h-7 text-xs gap-1">
                  {aiCopyLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  Generate AI Ad Copy
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Ad Name</Label>
                  <Input value={adName} onChange={(e) => setAdName(e.target.value)} placeholder="Creative Variant A" className="mt-1" />
                </div>
                <div>
                  <Label>Call To Action</Label>
                  <Select value={cta} onValueChange={setCta}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {currentSpec.ctas.map((c: string) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Primary Text</Label>
                <Textarea rows={3} value={primaryText} onChange={(e) => setPrimaryText(e.target.value)} className="mt-1" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Headline</Label>
                  <Input value={headline} onChange={(e) => setHeadline(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Input value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Destination URL</Label>
                  <Input value={destinationUrl} onChange={(e) => setDestinationUrl(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Tracking UTM Parameters</Label>
                  <Input value={utmParams} onChange={(e) => setUtmParams(e.target.value)} className="mt-1" />
                </div>
              </div>
              {adFormat === 'spark_ads' && (
                <div>
                  <Label>TikTok Spark Ads Authorization Code (item_id / Auth Code) *</Label>
                  <Input
                    value={tiktokAuthCode}
                    onChange={(e) => setTiktokAuthCode(e.target.value)}
                    placeholder="Paste authorized TikTok post item code generated from TikTok app"
                    className="mt-1 font-mono"
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5"><ImageIcon className="h-3.5 w-3.5" /> Select Media Library Assets ({selectedMediaUrls.length} selected)</Label>
                {mediaAssets.length === 0 ? (
                  <p className="text-muted-foreground">No saved assets in Media Library yet. Upload creatives in Media Library anytime.</p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto">
                    {mediaAssets.map((asset) => {
                      const active = selectedMediaUrls.some((m) => m.url === asset.url)
                      return (
                        <button
                          key={asset._id}
                          type="button"
                          onClick={() => toggleMediaAsset(asset)}
                          className={`border rounded p-1 text-left ${active ? 'border-primary ring-2 ring-primary' : ''}`}
                        >
                          <img src={asset.thumbnailUrl || asset.url} alt={asset.title || 'Media'} className="h-14 w-full object-cover rounded" />
                          <p className="text-[10px] truncate mt-0.5">{asset.title || asset.format || 'Asset'}</p>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 9 */}
          {step === 8 && currentSpec && (
            <div className="space-y-3">
              <div className="rounded border border-amber-300 bg-amber-50/40 dark:bg-amber-950/20 p-3 text-amber-800 dark:text-amber-300">
                Conversion events must be configured & verified on your destination website/pixel before attributing real conversions.
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Pixel / Tag ID ({currentSpec.trackingType})</Label>
                  <Input value={pixelId} onChange={(e) => setPixelId(e.target.value)} placeholder="Select or enter Pixel ID" className="mt-1" />
                </div>
                <div>
                  <Label>Conversion Action / Event ID</Label>
                  <Input value={conversionActionId} onChange={(e) => setConversionActionId(e.target.value)} placeholder="e.g. Purchase / Lead" className="mt-1" />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={capiEnabled} onCheckedChange={(v) => setCapiEnabled(Boolean(v))} />
                Use Conversions API (CAPI / Server Events) where configured
              </label>
            </div>
          )}

          {/* STEP 10 */}
          {step === 9 && (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="border rounded p-3 space-y-1">
                  <p className="font-semibold text-sm">Campaign Configuration</p>
                  <p>Platform: <strong>{uiChoice.label}</strong></p>
                  <p>Account: {selectedAccount ? `${selectedAccount.accountName} (${selectedAccount.externalAccountId})` : 'Not connected'}</p>
                  <p>Objective: {objective}</p>
                  <p>Budget: {budgetAmount} {accountCurrency} ({budgetType}) · Bid: {bidStrategy}</p>
                </div>
                <div className="border rounded p-3 space-y-1">
                  <p className="font-semibold text-sm">Creative & Tracking Preview</p>
                  <p>Format: {adFormat} · CTA: {cta}</p>
                  <p>Headline: {headline || '(none)'}</p>
                  <p className="line-clamp-2 text-muted-foreground">{primaryText || '(no primary text)'}</p>
                  <p>Tracking: {pixelId || conversionActionId || 'None configured'}</p>
                </div>
              </div>
              {localValidationIssues.length > 0 ? (
                <div className="rounded border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-3 space-y-1">
                  <p className="font-semibold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4" /> Validation Notices
                  </p>
                  {localValidationIssues.map((msg, i) => (
                    <p key={i} className="text-[11px]">{msg}</p>
                  ))}
                </div>
              ) : (
                <div className="rounded border border-emerald-300 bg-emerald-50/40 p-3 flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> All local validations passed cleanly.
                </div>
              )}
            </div>
          )}

          {/* STEP 11 */}
          {step === 10 && (
            <div className="space-y-4">
              <p className="text-sm">Choose how to persist or launch this advertising campaign:</p>
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" disabled={submitting} onClick={() => saveCampaign(false)} className="gap-1.5">
                  <Save className="h-4 w-4" /> Save Draft
                </Button>
                <Button variant="secondary" disabled={submitting} onClick={() => saveCampaign(true)} className="gap-1.5">
                  <Send className="h-4 w-4" /> Submit for Workspace Approval
                </Button>
                <Button
                  disabled={submitting || !selectedAccount}
                  onClick={() => {
                    setSpendConfirmed(false)
                    setLaunchModalOpen(true)
                  }}
                  className="gap-1.5"
                >
                  <Rocket className="h-4 w-4" /> Launch Campaign Now
                </Button>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-4 border-t">
            <Button variant="outline" size="sm" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))} className="gap-1">
              <ArrowLeft className="h-3.5 w-3.5" /> Previous
            </Button>
            {step < STEPS.length - 1 && (
              <Button size="sm" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))} className="gap-1">
                Next <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mandatory Financial Spend Confirmation Dialog */}
      <Dialog open={launchModalOpen} onOpenChange={setLaunchModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Paid Campaign Spend & Launch</DialogTitle>
            <DialogDescription>
              Paid campaigns spend money directly through your authorized {uiChoice.label} ad account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-xs border rounded p-3 bg-muted/30">
            <p><strong>Platform:</strong> {uiChoice.label}</p>
            <p><strong>Ad Account:</strong> {selectedAccount?.accountName} ({selectedAccount?.externalAccountId})</p>
            <p><strong>Budget:</strong> {budgetAmount} {accountCurrency} ({budgetType})</p>
            <p><strong>Schedule:</strong> {startDate || 'Immediate upon review'} → {endDate || 'Ongoing'}</p>
          </div>
          <label className="flex items-start gap-2 text-xs cursor-pointer">
            <Checkbox checked={spendConfirmed} onCheckedChange={(v) => setSpendConfirmed(Boolean(v))} />
            <span>I confirm the ad account, budget ({budgetAmount} {accountCurrency}), currency, and schedule above and authorize launching this campaign to the provider.</span>
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLaunchModalOpen(false)}>Cancel</Button>
            <Button onClick={launchNowWithConfirmation} disabled={!spendConfirmed || submitting}>
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Confirm Spend & Launch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
