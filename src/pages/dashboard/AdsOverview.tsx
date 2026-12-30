import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Megaphone,
  Plus,
  WalletCards,
  Layers,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Loader2,
  Activity,
} from 'lucide-react'
import { toast } from 'sonner'

export default function AdsOverview() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/ads/overview')
      setData(res.data)
    } catch {
      toast.error('Failed to load Advertising overview')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const s = data?.summary || {}
  const c = s.campaigns || {}

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-primary" /> Advertising Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            Self-service multi-platform advertising control center backed by real authorized account connections and audit trails.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1.5 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
          <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
            <Link to="/dashboard/ads/accounts">
              <WalletCards className="h-3.5 w-3.5" /> Ad Accounts
            </Link>
          </Button>
          <Button size="sm" asChild className="gap-1.5 text-xs">
            <Link to="/dashboard/ads/campaigns/new">
              <Plus className="h-3.5 w-3.5" /> Create Campaign
            </Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['Connected Accounts', s.connectedAccounts ?? 0],
              ['Active Accounts', s.activeAccounts ?? 0],
              ['Total Campaigns', c.total ?? 0],
              ['Active / Live', c.active ?? 0],
              ['Awaiting Approval', c.awaiting_approval ?? 0],
              ['Drafts', c.draft ?? 0],
            ].map(([label, val]) => (
              <Card key={String(label)}>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold">{val}</p>
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" /> Provider Reported Delivery & Spend
                </CardTitle>
                <CardDescription className="text-xs">
                  Shows strictly verified provider metrics when synced from live ad accounts — never fabricated estimates.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {s.reportedMetrics ? (
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="border rounded p-3">
                      <p className="text-lg font-bold">{s.reportedMetrics.spend.toFixed(2)}</p>
                      <p className="text-[11px] text-muted-foreground">Reported Spend</p>
                    </div>
                    <div className="border rounded p-3">
                      <p className="text-lg font-bold">{s.reportedMetrics.impressions}</p>
                      <p className="text-[11px] text-muted-foreground">Impressions</p>
                    </div>
                    <div className="border rounded p-3">
                      <p className="text-lg font-bold">{s.reportedMetrics.clicks}</p>
                      <p className="text-[11px] text-muted-foreground">Clicks</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-5 text-center space-y-2 text-xs text-muted-foreground">
                    <AlertTriangle className="h-5 w-5 mx-auto text-amber-600" />
                    <p className="font-medium text-foreground">No live provider insights synced yet</p>
                    <p>
                      Configured daily campaign budgets total <strong>{s.configuredDailyBudgetsSum ?? 0}</strong> (workspace account currencies apply). Actual spend and delivery appear here once live provider campaigns sync metrics.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" /> Authorized Ad Accounts
                  </CardTitle>
                  <CardDescription className="text-xs">Available accounts ready for campaign creation</CardDescription>
                </div>
                <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                  <Link to="/dashboard/ads/accounts">Manage</Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {(data?.accounts || []).length === 0 ? (
                  <div className="text-center py-6 space-y-2 text-muted-foreground">
                    <p>No connected advertising accounts yet.</p>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/dashboard/ads/accounts">Connect Ad Account</Link>
                    </Button>
                  </div>
                ) : (
                  data.accounts.map((acc: any) => (
                    <div key={acc._id} className="border rounded p-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{acc.accountName}</p>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {acc.provider} · {acc.externalAccountId} · {acc.currency}
                        </p>
                      </div>
                      <Badge variant={acc.status === 'active' ? 'default' : 'destructive'} className="text-[10px]">
                        {acc.status}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Recent Advertising Campaigns</CardTitle>
                <CardDescription className="text-xs">Drafts, pending approvals, and synced campaigns across all networks</CardDescription>
              </div>
              <Button size="sm" variant="outline" asChild className="h-8 text-xs">
                <Link to="/dashboard/ads/campaigns">View All Campaigns</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(data?.recentCampaigns || []).length === 0 ? (
                <p className="text-muted-foreground text-center py-6">
                  No advertising campaigns created yet. Use the 11-Step Campaign Wizard to build your first multi-platform campaign.
                </p>
              ) : (
                data.recentCampaigns.map((camp: any) => (
                  <div key={camp._id} className="border rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">{camp.name}</span>
                        <Badge variant="outline" className="text-[10px] font-mono">{camp.provider}</Badge>
                        <Badge variant={camp.status === 'active' ? 'default' : 'secondary'} className="text-[10px]">{camp.status}</Badge>
                        {camp.externalCampaignId && (
                          <Badge className="bg-emerald-600 text-[10px] gap-1">
                            <CheckCircle2 className="h-3 w-3" /> ID: {camp.externalCampaignId}
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground mt-0.5">
                        Objective: {camp.objective} · Budget: {camp.budgetAmount} {camp.currency} ({camp.budgetType})
                      </p>
                    </div>
                    <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                      <Link to="/dashboard/ads/campaigns">Open Manager</Link>
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
