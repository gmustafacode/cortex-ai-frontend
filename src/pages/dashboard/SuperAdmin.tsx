import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import api from '@/lib/api'
import { SuperAdminPlatformAccessTab } from '@/components/admin/SuperAdminPlatformAccessTab'
import { SuperAdminConversationsTab } from '@/components/admin/SuperAdminConversationsTab'
import { SuperAdminQuotaCenter } from '@/components/admin/SuperAdminQuotaCenter'
import { SuperAdminUserInspectDialog } from '@/components/admin/SuperAdminUserInspectDialog'
import { SuperAdminSubDialog } from '@/components/admin/SuperAdminSubDialog'
import { SuperAdminAiTab } from '@/components/admin/SuperAdminAiTab'
import { SuperAdminAdsTab } from '@/components/admin/SuperAdminAdsTab'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  Activity,
  AlertTriangle,
  Ban,
  BarChart3,
  Coins,
  CreditCard,
  Eye,
  FileText,
  Infinity as InfinityIcon,
  Layers,
  Pencil,
  PlayCircle,
  Plus,
  Power,
  Receipt,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Sliders,
  Snowflake,
  Tag,
  Trash2,
  UserCheck,
  KeyRound,
  Stethoscope,
  Users,
  UserX,
} from 'lucide-react'
import { toast } from 'sonner'

function formatPkr(amount?: number | null): string {
  if (amount === null || amount === undefined) return 'Custom'
  return `Rs. ${Number(amount).toLocaleString('en-PK')}`
}

export default function SuperAdmin() {
  const { isSuperAdmin, user: currentAdmin } = useAuth()
  const location = useLocation()
  const initialTab = location.pathname.includes('platform-access') ? 'access-approvals' : 'overview'
  const [activeTab, setActiveTab] = useState(initialTab)

  // Overview & filters
  const [overview, setOverview] = useState<any>(null)
  const [ovPlan, setOvPlan] = useState('all')
  const [ovStatus, setOvStatus] = useState('all')
  const [ovFrom, setOvFrom] = useState('')
  const [ovTo, setOvTo] = useState('')

  // Core collections
  const [queueHealth, setQueueHealth] = useState<any>(null)
  const [platforms, setPlatforms] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [plans, setPlans] = useState<any[]>([])
  const [subscriptions, setSubscriptions] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [availablePerms, setAvailablePerms] = useState<Record<string, Record<string, string>>>({})
  const [payments, setPayments] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  const [coupons, setCoupons] = useState<any[]>([])
  const [usageAnalytics, setUsageAnalytics] = useState<any>(null)
  const [pubLogs, setPubLogs] = useState<any[]>([])
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [settingsList, setSettingsList] = useState<any[]>([])

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [planFilter, setPlanFilter] = useState('all')
  const [subStatusFilter, setSubStatusFilter] = useState('all')
  const [platformSearch, setPlatformSearch] = useState('')
  const [platformCategory, setPlatformCategory] = useState('all')
  const [auditSearch, setAuditSearch] = useState('')
  const [platCredTarget, setPlatCredTarget] = useState<any>(null)
  const [platCredValues, setPlatCredValues] = useState<Record<string, string>>({})
  const [savingPlatCreds, setSavingPlatCreds] = useState(false)
  const [platDiagResult, setPlatDiagResult] = useState<any>(null)
  const [testingPlatform, setTestingPlatform] = useState<string | null>(null)

  // Dialog states
  const [userDetail, setUserDetail] = useState<any>(null)
  const [editUserTarget, setEditUserTarget] = useState<any>(null)
  const [editUserName, setEditUserName] = useState('')
  const [editUserEmail, setEditUserEmail] = useState('')
  const [subDialogTarget, setSubDialogTarget] = useState<{ workspaceOwnerId: string; label: string; current?: any } | null>(null)
  const [quotaCenterUserId, setQuotaCenterUserId] = useState<string>('')

  // Role modal (Create / Edit)
  const [roleOpen, setRoleOpen] = useState(false)
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null)
  const [roleName, setRoleName] = useState('')
  const [roleDesc, setRoleDesc] = useState('')
  const [rolePerms, setRolePerms] = useState<string[]>([])

  // Plan edit modal
  const [editingPlan, setEditingPlan] = useState<any>(null)
  const [planPricePkr, setPlanPricePkr] = useState('0')
  const [planDailyPosts, setPlanDailyPosts] = useState('0')
  const [planWeeklyPosts, setPlanWeeklyPosts] = useState('0')
  const [planMonthlyPosts, setPlanMonthlyPosts] = useState('0')
  const [planYearlyPosts, setPlanYearlyPosts] = useState('0')
  const [planMonthlyAi, setPlanMonthlyAi] = useState('0')
  const [planAccounts, setPlanAccounts] = useState('2')
  const [planTeam, setPlanTeam] = useState('1')

  // Coupon form
  const [couponCode, setCouponCode] = useState('')
  const [couponType, setCouponType] = useState<'percent' | 'fixed_pkr'>('percent')
  const [couponValue, setCouponValue] = useState('20')

  // Refund modal
  const [refundTarget, setRefundTarget] = useState<any>(null)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')

  // Setting key editor
  const [settingKey, setSettingKey] = useState('')
  const [settingVal, setSettingVal] = useState('')

  const load = () => {
    const uqs = new URLSearchParams({ limit: '100' })
    if (search.trim()) uqs.set('search', search.trim())
    if (statusFilter !== 'all') uqs.set('status', statusFilter)
    if (roleFilter !== 'all') uqs.set('role', roleFilter)
    if (planFilter !== 'all') uqs.set('plan', planFilter)

    const oqs = new URLSearchParams()
    if (ovPlan !== 'all') oqs.set('plan', ovPlan)
    if (ovStatus !== 'all') oqs.set('status', ovStatus)
    if (ovFrom) oqs.set('from', ovFrom)
    if (ovTo) oqs.set('to', ovTo)

    api.get(`/super-admin/overview?${oqs.toString()}`).then((r) => setOverview(r.data)).catch(() => {})
    api.get('/super-admin/queue-health').then((r) => setQueueHealth(r.data)).catch(() => {})
    api.get('/super-admin/platforms').then((r) => setPlatforms(r.data?.platforms || [])).catch(() => {})
    api.get(`/super-admin/users?${uqs.toString()}`).then((r) => setUsers(r.data?.users || [])).catch(() => {})
    api.get('/super-admin/plans').then((r) => setPlans(r.data?.plans || [])).catch(() => {})
    api.get('/super-admin/subscriptions').then((r) => setSubscriptions(r.data?.subscriptions || [])).catch(() => {})
    api.get('/super-admin/roles').then((r) => {
      setRoles(r.data?.roles || [])
      setAvailablePerms(r.data?.availablePermissions || {})
    }).catch(() => {})
    api.get('/super-admin/payments').then((r) => setPayments(r.data?.payments || [])).catch(() => {})
    api.get('/super-admin/invoices').then((r) => setInvoices(r.data?.invoices || [])).catch(() => {})
    api.get('/super-admin/coupons').then((r) => setCoupons(r.data?.coupons || [])).catch(() => {})
    api.get('/super-admin/usage-analytics').then((r) => setUsageAnalytics(r.data)).catch(() => {})
    api.get('/super-admin/publishing-logs').then((r) => setPubLogs(r.data?.logs || [])).catch(() => {})
    api.get('/super-admin/audit-logs?limit=120').then((r) => setAuditLogs(r.data?.logs || [])).catch(() => {})
    api.get('/super-admin/settings').then((r) => setSettingsList(r.data?.settings || [])).catch(() => {})
  }

  useEffect(() => {
    if (isSuperAdmin) load()
  }, [isSuperAdmin, statusFilter, roleFilter, planFilter, ovPlan, ovStatus]) // eslint-disable-line react-hooks/exhaustive-deps

  const activeSuperAdminCount = useMemo(
    () => users.filter((u) => u.role === 'SUPER_ADMIN' && u.status === 'active' && u.isActive !== false).length,
    [users]
  )

  const filteredPlatforms = useMemo(() => {
    return platforms.filter((p) => {
      if (platformCategory !== 'all' && p.category !== platformCategory) return false
      if (platformSearch.trim()) {
        const q = platformSearch.trim().toLowerCase()
        return p.label?.toLowerCase().includes(q) || p.key?.toLowerCase().includes(q)
      }
      return true
    })
  }, [platforms, platformCategory, platformSearch])

  const filteredSubscriptions = useMemo(() => {
    if (subStatusFilter === 'all') return subscriptions
    return subscriptions.filter((s) => s.status === subStatusFilter)
  }, [subscriptions, subStatusFilter])

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase()
    if (!q) return auditLogs
    return auditLogs.filter(
      (l) =>
        l.action?.toLowerCase().includes(q) ||
        l.actorEmail?.toLowerCase().includes(q) ||
        l.resourceType?.toLowerCase().includes(q) ||
        JSON.stringify(l.metadata || {}).toLowerCase().includes(q)
    )
  }, [auditLogs, auditSearch])

  if (!isSuperAdmin) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <Card>
          <CardContent className="py-12 text-center text-sm text-destructive">
            Access denied. Super Admin privileges required.
          </CardContent>
        </Card>
      </div>
    )
  }

  const updatePlatformConfig = async (key: string, patch: Record<string, any>, successLabel: string) => {
    try {
      await api.patch(`/super-admin/platforms/${key}/status`, patch)
      toast.success(`${key}: ${successLabel}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update platform configuration')
    }
  }

  const toggleFreeze = async (p: any) => {
    const nextStatus = p.status === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE'
    await updatePlatformConfig(
      p.key,
      {
        status: nextStatus,
        maintenanceMessage: nextStatus === 'MAINTENANCE' ? 'Frozen / maintenance by Super Admin' : null,
      },
      nextStatus === 'MAINTENANCE' ? 'Put in maintenance freeze' : 'Restored to ACTIVE'
    )
  }

  const openPlatformCredsModal = (p: any) => {
    const defaults: Record<string, string> = {}
    for (const k of (p.envVars || [])) defaults[k] = ''
    setPlatCredValues(defaults)
    setPlatCredTarget(p)
  }

  const savePlatformCreds = async () => {
    if (!platCredTarget) return
    setSavingPlatCreds(true)
    try {
      await api.put(`/super-admin/platforms/${platCredTarget.key}/credentials`, {
        credentials: platCredValues,
      })
      toast.success(`${platCredTarget.label}: Encrypted developer credentials updated`)
      setPlatCredTarget(null)
      setPlatCredValues({})
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save platform credentials')
    } finally {
      setSavingPlatCreds(false)
    }
  }

  const runPlatformDiagnostic = async (p: any) => {
    setTestingPlatform(p.key)
    try {
      const res = await api.post(`/super-admin/platforms/${p.key}/test`)
      setPlatDiagResult(res.data?.diagnostic || null)
      toast.success(`${p.label} diagnostics completed`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Platform diagnostic test failed')
    } finally {
      setTestingPlatform(null)
    }
  }

  const updateUserStatus = async (id: string, status: 'active' | 'suspended' | 'blocked' | 'deactivated') => {
    try {
      await api.patch(`/super-admin/users/${id}/status`, { status })
      toast.success(`User marked ${status}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update user')
    }
  }

  const changeUserRole = async (id: string, role: 'ADMIN' | 'SUPER_ADMIN', email: string) => {
    if (!confirm(`Change role of ${email} to ${role}?`)) return
    try {
      await api.patch(`/super-admin/users/${id}/role`, { role })
      toast.success(`Role updated to ${role}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to change role')
    }
  }

  const inspectUser = async (id: string) => {
    try {
      const r = await api.get(`/super-admin/users/${id}`)
      setUserDetail(r.data)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load user details')
    }
  }

  const deleteUser = async (id: string, email: string) => {
    if (!confirm(`Delete user ${email}? This cannot be undone.`)) return
    try {
      await api.delete(`/super-admin/users/${id}`)
      toast.success('User deleted')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete user')
    }
  }

  const saveEditUser = async () => {
    if (!editUserTarget) return
    try {
      await api.patch(`/super-admin/users/${editUserTarget._id}`, {
        name: editUserName.trim(),
        email: editUserEmail.trim(),
      })
      toast.success('User profile updated')
      setEditUserTarget(null)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update user')
    }
  }

  const resetUserUsage = async (id: string) => {
    try {
      await api.post(`/super-admin/users/${id}/quota/reset`)
      toast.success('Usage counters reset for current period')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset usage')
    }
  }

  const saveRole = async () => {
    if (!roleName.trim()) return toast.error('Role name is required')
    try {
      if (editingRoleId) {
        await api.patch(`/super-admin/roles/${editingRoleId}`, {
          name: roleName.trim(),
          description: roleDesc.trim(),
          permissions: rolePerms,
        })
        toast.success('Role updated')
      } else {
        await api.post('/super-admin/roles', {
          name: roleName.trim(),
          description: roleDesc.trim(),
          permissions: rolePerms,
        })
        toast.success('Custom role created')
      }
      setRoleOpen(false)
      setEditingRoleId(null)
      setRoleName('')
      setRoleDesc('')
      setRolePerms([])
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save role')
    }
  }

  const deleteRole = async (id: string) => {
    if (!confirm('Delete this custom role?')) return
    try {
      await api.delete(`/super-admin/roles/${id}`)
      toast.success('Role deleted')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete role')
    }
  }

  const openPlanEditor = (p: any) => {
    setEditingPlan(p)
    setPlanPricePkr(String(p.priceMonthlyPkr ?? Math.round((p.priceMonthlyCents || 0) / 100)))
    setPlanDailyPosts(String(p.limits?.dailyPosts ?? 0))
    setPlanWeeklyPosts(String(p.limits?.weeklyPosts ?? 0))
    setPlanMonthlyPosts(String(p.limits?.postsPerMonth ?? 0))
    setPlanYearlyPosts(String(p.limits?.yearlyPosts ?? 0))
    setPlanMonthlyAi(String(p.limits?.aiCallsPerMonth ?? 0))
    setPlanAccounts(String(p.limits?.socialAccounts ?? 2))
    setPlanTeam(String(p.limits?.teamMembers ?? 1))
  }

  const savePlanEdit = async () => {
    if (!editingPlan) return
    const pkr = Number(planPricePkr) || 0
    try {
      await api.patch(`/super-admin/plans/${editingPlan.id}`, {
        priceMonthlyPkr: pkr,
        priceMonthlyCents: pkr * 100,
        limits: {
          ...editingPlan.limits,
          dailyPosts: Number(planDailyPosts) || 0,
          weeklyPosts: Number(planWeeklyPosts) || 0,
          postsPerMonth: Number(planMonthlyPosts) || 0,
          yearlyPosts: Number(planYearlyPosts) || 0,
          aiCallsPerMonth: Number(planMonthlyAi) || 0,
          socialAccounts: Number(planAccounts) || 1,
          teamMembers: Number(planTeam) || 1,
        },
      })
      toast.success(`Updated plan ${editingPlan.name}`)
      setEditingPlan(null)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update plan')
    }
  }

  const togglePlanFeature = async (planObj: any, featureKey: string, val: boolean) => {
    try {
      await api.patch(`/super-admin/plans/${planObj.id}`, {
        features: { ...(planObj.features || {}), [featureKey]: val },
      })
      toast.success(`${planObj.name}: ${featureKey} ${val ? 'enabled' : 'disabled'}`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update feature entitlement')
    }
  }

  const createCoupon = async () => {
    if (!couponCode.trim()) return
    try {
      await api.post('/super-admin/coupons', {
        code: couponCode.trim().toUpperCase(),
        discountType: couponType,
        discountValue: Number(couponValue) || 20,
      })
      toast.success('Coupon created')
      setCouponCode('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create coupon')
    }
  }

  const toggleCouponActive = async (c: any) => {
    try {
      await api.patch(`/super-admin/coupons/${c._id}`, { isActive: !c.isActive })
      toast.success(`Coupon ${c.code} ${!c.isActive ? 'activated' : 'paused'}`)
      load()
    } catch {
      toast.error('Failed to update coupon')
    }
  }

  const deleteCoupon = async (id: string) => {
    try {
      await api.delete(`/super-admin/coupons/${id}`)
      toast.success('Coupon deleted')
      load()
    } catch {
      toast.error('Failed to delete coupon')
    }
  }

  const submitRefund = async () => {
    if (!refundTarget) return
    try {
      await api.post(`/super-admin/payments/${refundTarget._id}/refund`, {
        amountPkr: Number(refundAmount) || refundTarget.amountPkr || 0,
        reason: refundReason.trim() || 'Refunded by Super Admin',
      })
      toast.success('Payment refund recorded and audited')
      setRefundTarget(null)
      setRefundReason('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to record refund')
    }
  }

  const saveGlobalSetting = async () => {
    if (!settingKey.trim()) return
    try {
      await api.put(`/super-admin/settings/${encodeURIComponent(settingKey.trim())}`, {
        value: settingVal,
        description: 'Configured by Super Admin',
      })
      toast.success(`Setting ${settingKey} saved`)
      setSettingKey('')
      setSettingVal('')
      load()
    } catch {
      toast.error('Failed to save setting')
    }
  }

  const m = overview?.metrics || {}
  const q = queueHealth?.queue || {}

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-foreground">
            <ShieldCheck className="h-6 w-6 text-indigo-600" /> Cortex AI Super Admin Control Center
          </h1>
          <p className="text-sm text-muted-foreground">
            Full SaaS governance: PKR revenue, subscriptions, manual quota overrides, Super Admin safety guards, 5 core channels + legacy adapters, RBAC, and immutable audit logs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            Active Super Admins: {activeSuperAdminCount}
          </Badge>
          <Button variant="outline" size="sm" onClick={load} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
          </Button>
        </div>
      </div>

      {/* Top Executive Metrics Strip (PKR) */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
        {[
          ['MRR (PKR)', formatPkr(m.mrrPkr ?? 0)],
          ['ARR (PKR)', formatPkr(m.arrPkr ?? 0)],
          ['Total Revenue', formatPkr(m.totalRevenuePkr ?? 0)],
          ['Refunded', `${formatPkr(m.refundedPkr ?? 0)} (${m.refundsCount ?? 0})`],
          ['Active Subs', m.activeSubscriptions ?? 0],
          ['Paid / Free Users', `${m.paidSubscribers ?? 0} / ${m.freeUsers ?? 0}`],
          ['Total Users', `${m.activeUsers ?? 0} / ${m.users ?? 0}`],
          ['Connected Accounts', m.connectedAccounts ?? 0],
          ['Team Seats Used', m.teamSeatsUsed ?? 0],
          ['Posts Published', m.postsPublished ?? 0],
          ['AI Credits Used', m.aiCreditsUsed ?? 0],
          ['API Calls Used', m.apiCallsUsed ?? 0],
        ].map(([label, val]) => (
          <Card key={String(label)}>
            <CardContent className="p-3 text-center">
              <p className="text-base sm:text-lg font-bold truncate">{val}</p>
              <p className="text-[11px] text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1 justify-start">
          <TabsTrigger value="overview" className="text-xs gap-1"><BarChart3 className="h-3.5 w-3.5" /> Overview</TabsTrigger>
          <TabsTrigger value="users" className="text-xs gap-1"><Users className="h-3.5 w-3.5" /> Users ({users.length})</TabsTrigger>
          <TabsTrigger value="roles" className="text-xs gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Roles & RBAC</TabsTrigger>
          <TabsTrigger value="plans" className="text-xs gap-1"><Tag className="h-3.5 w-3.5" /> Plans & Pricing</TabsTrigger>
          <TabsTrigger value="subscriptions" className="text-xs gap-1"><Layers className="h-3.5 w-3.5" /> Subscriptions ({subscriptions.length})</TabsTrigger>
          <TabsTrigger value="quota-center" className="text-xs gap-1"><Coins className="h-3.5 w-3.5" /> Manual Quotas</TabsTrigger>
          <TabsTrigger value="usage-analytics" className="text-xs gap-1"><Activity className="h-3.5 w-3.5" /> Usage Analytics</TabsTrigger>
          <TabsTrigger value="payments" className="text-xs gap-1"><CreditCard className="h-3.5 w-3.5" /> Payments ({payments.length})</TabsTrigger>
          <TabsTrigger value="invoices" className="text-xs gap-1"><FileText className="h-3.5 w-3.5" /> Invoices ({invoices.length})</TabsTrigger>
          <TabsTrigger value="coupons" className="text-xs gap-1"><Receipt className="h-3.5 w-3.5" /> Coupons ({coupons.length})</TabsTrigger>
          <TabsTrigger value="entitlements" className="text-xs gap-1"><Sliders className="h-3.5 w-3.5" /> Entitlements</TabsTrigger>
          <TabsTrigger value="ai-infra" className="text-xs gap-1">AI Infrastructure</TabsTrigger>
          <TabsTrigger value="ads-governance" className="text-xs gap-1">Ads Governance</TabsTrigger>
          <TabsTrigger value="logs" className="text-xs gap-1">Audit &amp; Pub Logs</TabsTrigger>
          <TabsTrigger value="platforms" className="text-xs gap-1">Platforms & Health</TabsTrigger>
          <TabsTrigger value="access-approvals" className="text-xs gap-1">Access Approvals</TabsTrigger>
          <TabsTrigger value="support-comms" className="text-xs gap-1">Support Comms</TabsTrigger>
        </TabsList>

        {/* 1. OVERVIEW */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Executive Business Metrics (PKR)</CardTitle>
                <CardDescription>Filter platform-wide revenue, subscription breakdown, and approaching-quota accounts.</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2 items-center text-xs">
                <Select value={ovPlan} onValueChange={setOvPlan}>
                  <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Plans</SelectItem>
                    {['free', 'starter', 'pro', 'business', 'agency', 'enterprise'].map((p) => (
                      <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={ovStatus} onValueChange={setOvStatus}>
                  <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    {['active', 'free', 'manually_granted', 'past_due', 'cancelled', 'expired'].map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, ' ')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input type="date" value={ovFrom} onChange={(e) => setOvFrom(e.target.value)} className="w-36 h-8 text-xs" />
                <Input type="date" value={ovTo} onChange={(e) => setOvTo(e.target.value)} className="w-36 h-8 text-xs" />
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={load}>Apply</Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3 text-xs">
              <div className="rounded-lg border p-3 space-y-2">
                <p className="font-semibold text-sm">Subscriptions by Status</p>
                {['active', 'free', 'manually_granted', 'past_due', 'cancelled', 'expired'].map((st) => (
                  <div key={st} className="flex justify-between">
                    <span className="capitalize text-muted-foreground">{st.replace(/_/g, ' ')}</span>
                    <span className="font-mono font-semibold">{overview?.subscriptionsByStatus?.[st] ?? 0}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border p-3 space-y-2">
                <p className="font-semibold text-sm">Subscriptions by Plan</p>
                {['free', 'starter', 'pro', 'business', 'agency', 'enterprise'].map((pl) => (
                  <div key={pl} className="flex justify-between">
                    <span className="capitalize text-muted-foreground">{pl}</span>
                    <span className="font-mono font-semibold">{overview?.subscriptionsByPlan?.[pl] ?? 0}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border p-3 space-y-2">
                <p className="font-semibold text-sm">Users Approaching Quota (≥80%)</p>
                {!overview?.approachingQuota?.length ? (
                  <p className="text-muted-foreground">No workspaces above 80% monthly threshold.</p>
                ) : (
                  overview.approachingQuota.slice(0, 8).map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between border-b pb-1">
                      <span className="truncate">{item.email || item.workspaceOwnerId}</span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {item.postsPercent ?? 0}% posts · {item.aiPercent ?? 0}% AI
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <Card>
              <CardHeader><CardTitle className="text-sm">Revenue by Plan</CardTitle></CardHeader>
              <CardContent className="space-y-1.5">
                {!(overview?.revenueByPlan || []).length ? (
                  <p className="text-muted-foreground">No paid transactions matching filters.</p>
                ) : (
                  overview.revenueByPlan.map((r: any) => (
                    <div key={r._id} className="flex justify-between border rounded px-2.5 py-1.5">
                      <span className="capitalize font-medium">{r._id || 'unknown'} ({r.count} tx)</span>
                      <span className="font-mono font-semibold">{formatPkr(r.totalPkr ?? 0)}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Revenue by Duration</CardTitle></CardHeader>
              <CardContent className="space-y-1.5">
                {!(overview?.revenueByDuration || []).length ? (
                  <p className="text-muted-foreground">No paid transactions matching filters.</p>
                ) : (
                  overview.revenueByDuration.map((r: any) => (
                    <div key={r._id} className="flex justify-between border rounded px-2.5 py-1.5">
                      <span className="capitalize font-medium">{String(r._id || 'monthly').replace('_', ' ')} ({r.count} tx)</span>
                      <span className="font-mono font-semibold">{formatPkr(r.totalPkr ?? 0)}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 2. USERS MANAGEMENT WITH SUPER ADMIN SAFETY */}
        <TabsContent value="users">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle>Users & Super Admin Governance</CardTitle>
                <CardDescription>
                  Self-deletion, self-deactivation, self-demotion, and leaving &lt;1 active Super Admin are strictly blocked at both API and UI levels.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="SUPER_ADMIN">SUPER_ADMIN</SelectItem>
                    <SelectItem value="ADMIN">ADMIN</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={planFilter} onValueChange={setPlanFilter}>
                  <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Plans</SelectItem>
                    {['free', 'starter', 'pro', 'business', 'agency', 'enterprise'].map((p) => (
                      <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input placeholder="Search name or email..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-48 h-8 text-xs" />
                <Button size="sm" variant="outline" onClick={load} className="h-8 gap-1"><Search className="h-3.5 w-3.5" /> Search</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {users.map((u) => {
                const isSelf = currentAdmin?._id === u._id || currentAdmin?.id === u._id
                const isInactive = u.isActive === false || u.status !== 'active'
                const isLastActiveSA = u.role === 'SUPER_ADMIN' && !isInactive && activeSuperAdminCount <= 1
                const blockRoleDemotion = isSelf || isLastActiveSA
                const blockStatusDisable = isSelf || isLastActiveSA
                const blockDelete = isSelf || isLastActiveSA

                return (
                  <div key={u._id} className="flex flex-wrap items-center justify-between gap-3 border rounded-lg p-3 text-sm">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">{u.name}</span>
                        {isSelf && <Badge variant="outline" className="text-[10px] border-indigo-400 text-indigo-600">You (Protected)</Badge>}
                        <span className="text-xs text-muted-foreground">{u.email}</span>
                        <Badge variant="outline" className="text-[10px]">{u.role}</Badge>
                        <Badge variant={!isInactive ? 'default' : 'destructive'} className="text-[10px]">
                          {u.isActive === false ? 'deactivated' : u.status}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] uppercase">{u.subscription?.plan || 'free'}</Badge>
                        {u.subscription?.isComplimentary && (
                          <Badge variant="outline" className="text-[10px] border-indigo-400 text-indigo-600">Manual/Comp</Badge>
                        )}
                        {u.subscription?.unlimitedPosts && (
                          <Badge className="text-[10px] bg-emerald-600 gap-1"><InfinityIcon className="h-3 w-3" /> Unlimited Posts</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Joined {new Date(u.createdAt).toLocaleDateString()} · Workspace: {u.workspace?.name || u.workspace?.owner || u._id}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => inspectUser(u._id)}>
                        <Eye className="h-3.5 w-3.5" /> Inspect
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs gap-1"
                        onClick={() => {
                          setEditUserTarget(u)
                          setEditUserName(u.name || '')
                          setEditUserEmail(u.email || '')
                        }}
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1"
                        onClick={() => {
                          const ownerId = u.workspace?.owner || u._id
                          setSubDialogTarget({ workspaceOwnerId: ownerId, label: u.email, current: u.subscription })
                        }}
                      >
                        Plan & Sub
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1"
                        onClick={() => {
                          setQuotaCenterUserId(u._id)
                          setActiveTab('quota-center')
                        }}
                      >
                        <Coins className="h-3 w-3" /> Manual Quota
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => resetUserUsage(u._id)}>Reset Usage</Button>
                      <Button
                        size="sm"
                        variant={u.isActive === false ? 'default' : 'outline'}
                        className="h-7 text-xs gap-1"
                        disabled={!isInactive && blockStatusDisable}
                        title={blockStatusDisable ? 'Self-deactivation or removing the last active Super Admin is forbidden.' : undefined}
                        onClick={() => updateUserStatus(u._id, u.isActive === false ? 'active' : 'deactivated')}
                      >
                        {u.isActive === false ? <><UserCheck className="h-3 w-3" /> Activate</> : <><UserX className="h-3 w-3" /> Deactivate</>}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-amber-600"
                        disabled={u.status !== 'blocked' && blockStatusDisable}
                        onClick={() => updateUserStatus(u._id, u.status === 'blocked' ? 'active' : 'blocked')}
                      >
                        <Ban className="h-3 w-3 mr-1" /> {u.status === 'blocked' ? 'Unblock' : 'Block'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        disabled={u.role === 'SUPER_ADMIN' && blockRoleDemotion}
                        title={blockRoleDemotion ? 'Cannot self-demote or demote the last active Super Admin.' : undefined}
                        onClick={() => changeUserRole(u._id, u.role === 'SUPER_ADMIN' ? 'ADMIN' : 'SUPER_ADMIN', u.email)}
                      >
                        {u.role === 'SUPER_ADMIN' ? 'Demote ADMIN' : 'Make SUPER_ADMIN'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-destructive"
                        disabled={blockDelete}
                        title={blockDelete ? 'Cannot delete your own Super Admin account or the last active Super Admin.' : undefined}
                        onClick={() => deleteUser(u._id, u.email)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. ROLES & PERMISSIONS */}
        <TabsContent value="roles">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Custom RBAC Roles & Permissions</CardTitle>
                <CardDescription>Create, edit, or delete custom workspace roles mapped to granular permission scopes.</CardDescription>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setEditingRoleId(null)
                  setRoleName('')
                  setRoleDesc('')
                  setRolePerms([])
                  setRoleOpen(true)
                }}
                className="gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Create Role
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {roles.length === 0 ? (
                <p className="text-xs text-muted-foreground">No custom roles created yet. Built-in roles (SUPER_ADMIN, ADMIN, owner, manager, editor, approver, viewer) are active.</p>
              ) : (
                roles.map((r) => (
                  <div key={r._id} className="border rounded-md p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-sm">{r.name} <span className="text-muted-foreground font-normal">({r.slug})</span></p>
                      <p className="text-muted-foreground">{r.description || 'Custom role'} · {r.permissions?.length || 0} permissions</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{r.scope}</Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => {
                          setEditingRoleId(r._id)
                          setRoleName(r.name)
                          setRoleDesc(r.description || '')
                          setRolePerms(r.permissions || [])
                          setRoleOpen(true)
                        }}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-destructive" onClick={() => deleteRole(r._id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. PLANS & PRICING */}
        <TabsContent value="plans">
          <Card>
            <CardHeader>
              <CardTitle>PKR Plans & Multi-Window Quotas</CardTitle>
              <CardDescription>Live authoritative plan catalog persisted in MongoDB & synced across pricing, billing, and quota checks.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((p) => (
                <div key={p.id} className="border rounded-lg p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-base">{p.name}</span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={p.isActive ? 'default' : 'secondary'}>{p.id}</Badge>
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => openPlanEditor(p)}>Edit</Button>
                    </div>
                  </div>
                  <p className="text-lg font-bold text-foreground">
                    {p.isCustom ? 'Starting at Rs. 24,999 / Custom' : `${formatPkr(p.priceMonthlyPkr)} / mo`}
                  </p>
                  {!p.isCustom && (
                    <p className="text-[11px] text-muted-foreground">
                      3m: {formatPkr(p.priceQuarterlyPkr)} · 6m: {formatPkr(p.priceHalfYearlyPkr)} · 12m: {formatPkr(p.priceYearlyPkr)}
                    </p>
                  )}
                  <div className="text-muted-foreground space-y-0.5 pt-1 border-t">
                    <p>Posts: {p.limits?.dailyPosts}/d · {p.limits?.weeklyPosts}/w · {p.limits?.postsPerMonth}/m · {p.limits?.yearlyPosts}/y</p>
                    <p>AI Credits: {p.limits?.dailyAiCredits}/d · {p.limits?.weeklyAiCredits}/w · {p.limits?.aiCallsPerMonth}/m · {p.limits?.yearlyAiCredits}/y</p>
                    <p>Public API: {p.limits?.dailyApiCalls}/d · {p.limits?.monthlyApiCalls}/m · {p.limits?.yearlyApiCalls}/y</p>
                    <p>Connected Accounts: {p.limits?.socialAccounts} · Team Seats: {p.limits?.teamMembers}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. SUBSCRIPTIONS MANAGEMENT */}
        <TabsContent value="subscriptions">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
              <div>
                <CardTitle>Workspace Subscriptions</CardTitle>
                <CardDescription>Assign plans, durations (Monthly/Quarterly/Half-Yearly/Yearly), statuses, grace periods & negotiated PKR prices.</CardDescription>
              </div>
              <Select value={subStatusFilter} onValueChange={setSubStatusFilter}>
                <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {['active', 'free', 'manually_granted', 'manually_extended', 'past_due', 'grace_period', 'cancelled', 'expired', 'suspended'].map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {filteredSubscriptions.map((s) => (
                <div key={s._id} className="flex flex-wrap items-center justify-between gap-2 border rounded-lg p-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-semibold">{s.workspaceOwnerId}</span>
                      <Badge className="capitalize">{s.plan}</Badge>
                      <Badge variant="outline" className="capitalize">{s.status?.replace(/_/g, ' ')}</Badge>
                      <Badge variant="secondary" className="capitalize">{s.billingCycle || 'monthly'}</Badge>
                      {s.customPricePkr !== null && s.customPricePkr !== undefined && (
                        <Badge variant="outline">Custom: {formatPkr(s.customPricePkr)}</Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground">
                      Period End: {s.currentPeriodEnd ? new Date(s.currentPeriodEnd).toLocaleDateString() : '—'}
                      {s.manualReason ? ` · Note: ${s.manualReason}` : ''}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => setSubDialogTarget({ workspaceOwnerId: s.workspaceOwnerId, label: s.workspaceOwnerId, current: s })}
                  >
                    Manage Subscription
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. MANUAL QUOTA MANAGEMENT CENTER */}
        <TabsContent value="quota-center">
          <SuperAdminQuotaCenter users={users} preselectedUserId={quotaCenterUserId} onApplied={load} />
        </TabsContent>

        {/* 7. USAGE ANALYTICS */}
        <TabsContent value="usage-analytics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <Card>
              <CardHeader><CardTitle className="text-base">Consumption by Category</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {(usageAnalytics?.byCategory || []).length === 0 ? (
                  <p className="text-muted-foreground">No usage ledger commits recorded yet.</p>
                ) : (
                  usageAnalytics.byCategory.map((row: any) => (
                    <div key={row._id} className="flex justify-between border rounded p-2.5">
                      <span className="font-semibold capitalize">{String(row._id).replace(/_/g, ' ')}</span>
                      <span className="font-mono">{row.total} units ({row.events} events)</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Consumption by Source (Web / API / Scheduler / AI)</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {(usageAnalytics?.bySource || []).length === 0 ? (
                  <p className="text-muted-foreground">No source breakdown data yet.</p>
                ) : (
                  usageAnalytics.bySource.map((row: any) => (
                    <div key={row._id} className="flex justify-between border rounded p-2.5">
                      <span className="font-semibold capitalize">{row._id}</span>
                      <span className="font-mono">{row.total} units ({row.events} events)</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader><CardTitle className="text-base">Recent Platform-Wide Usage Ledger</CardTitle></CardHeader>
            <CardContent className="space-y-1.5 text-xs max-h-96 overflow-y-auto">
              {(usageAnalytics?.recentLedger || []).map((entry: any) => (
                <div key={entry._id} className="flex flex-wrap justify-between border rounded px-3 py-2 gap-2">
                  <span>
                    <strong className="capitalize">{entry.category}</strong> · {entry.operation} · {entry.workspaceOwnerId} ({entry.source})
                  </span>
                  <span className="font-mono">{entry.amount} ({new Date(entry.createdAt).toLocaleString()})</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 8. PAYMENTS & REFUNDS */}
        <TabsContent value="payments">
          <Card>
            <CardHeader><CardTitle>Payments & Refund Management ({payments.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {payments.length === 0 ? (
                <p className="text-muted-foreground py-4 text-center">No payment transactions recorded yet.</p>
              ) : (
                payments.map((p) => {
                  const pkr = p.amountPkr ?? Math.round((p.amountCents || 0) / 100)
                  return (
                    <div key={p._id} className="flex flex-wrap items-center justify-between gap-2 border rounded-lg p-3">
                      <div>
                        <p className="font-semibold uppercase">
                          {p.provider} · {p.planId} ({p.billingCycle || 'monthly'})
                        </p>
                        <p className="text-muted-foreground">
                          Workspace: {p.workspaceOwnerId} · {new Date(p.createdAt).toLocaleString()}
                          {p.refundReason ? ` · Refund: ${p.refundReason}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={p.status === 'paid' ? 'default' : p.status === 'refunded' ? 'secondary' : 'destructive'}>
                          {p.status} · {formatPkr(pkr)}
                        </Badge>
                        {p.status === 'paid' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => {
                              setRefundTarget(p)
                              setRefundAmount(String(pkr))
                              setRefundReason('')
                            }}
                          >
                            Record Refund
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 9. INVOICES */}
        <TabsContent value="invoices">
          <Card>
            <CardHeader><CardTitle>Invoices ({invoices.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {invoices.length === 0 ? (
                <p className="text-muted-foreground py-4 text-center">No invoices generated yet.</p>
              ) : (
                invoices.map((inv) => (
                  <div key={inv._id} className="flex flex-wrap items-center justify-between gap-2 border rounded-lg p-3">
                    <div>
                      <p className="font-mono font-semibold">{inv.invoiceNumber}</p>
                      <p className="text-muted-foreground capitalize">
                        {inv.workspaceOwnerId} · {inv.planId} · {inv.billingCycle} · {new Date(inv.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold">{formatPkr(inv.finalAmountPkr ?? inv.totalPkr ?? 0)}</span>
                      <Badge variant={inv.status === 'paid' ? 'default' : 'outline'}>{inv.status}</Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 10. COUPONS */}
        <TabsContent value="coupons">
          <Card>
            <CardHeader>
              <CardTitle>Promotional & Discount Coupons</CardTitle>
              <CardDescription>Percentage or fixed PKR coupons validated server-side during checkout quotes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="flex flex-wrap gap-2">
                <Input placeholder="COUPON20" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} className="h-8 w-44 text-xs uppercase" />
                <Select value={couponType} onValueChange={(v) => setCouponType(v as 'percent' | 'fixed_pkr')}>
                  <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">% Percent Off</SelectItem>
                    <SelectItem value="fixed_pkr">Fixed PKR Off</SelectItem>
                  </SelectContent>
                </Select>
                <Input type="number" value={couponValue} onChange={(e) => setCouponValue(e.target.value)} className="w-28 h-8 text-xs" />
                <Button size="sm" onClick={createCoupon} className="h-8">Create Coupon</Button>
              </div>
              <div className="space-y-2">
                {coupons.map((c) => (
                  <div key={c._id} className="flex flex-wrap items-center justify-between gap-2 border rounded-lg px-3 py-2">
                    <div>
                      <span className="font-mono font-bold text-sm mr-2">{c.code}</span>
                      <span>{c.discountValue}{c.discountType === 'percent' ? '%' : ' PKR'} off · Redeemed {c.redeemedCount || 0}x</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={c.isActive !== false} onCheckedChange={() => toggleCouponActive(c)} />
                      <Button size="sm" variant="ghost" className="h-7 text-destructive" onClick={() => deleteCoupon(c._id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 11. FEATURE ENTITLEMENTS MATRIX */}
        <TabsContent value="entitlements">
          <Card>
            <CardHeader>
              <CardTitle>Plan Feature Entitlements Matrix</CardTitle>
              <CardDescription>Toggle core SaaS feature flags per plan tier (persisted directly to Plan collection).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs overflow-x-auto">
              {plans.map((p) => (
                <div key={p.id} className="border rounded-lg p-3 space-y-2">
                  <p className="font-semibold text-sm">{p.name} ({p.id})</p>
                  <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {['analytics', 'advancedAnalytics', 'aiStudio', 'advancedSeo', 'scheduling', 'teamCollaboration', 'approvalWorkflows', 'apiAccess'].map((fk) => (
                      <label key={fk} className="flex items-center justify-between gap-2 border rounded px-2.5 py-1.5 cursor-pointer">
                        <span>{fk}</span>
                        <Switch checked={Boolean(p.features?.[fk])} onCheckedChange={(v) => togglePlanFeature(p, fk, v)} />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 12. AUDIT & PUBLISHING LOGS */}
        <TabsContent value="logs" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Recent Publishing Logs ({pubLogs.length})</CardTitle></CardHeader>
              <CardContent className="space-y-1.5 text-xs max-h-96 overflow-auto">
                {pubLogs.length === 0 ? (
                  <p className="text-muted-foreground">No publishing logs recorded yet.</p>
                ) : (
                  pubLogs.map((l) => (
                    <div key={l._id} className="border rounded px-2.5 py-1.5 flex justify-between gap-2">
                      <span className="font-medium capitalize">{l.platform} · {l.errorMessage || l.externalPostId || l.postId}</span>
                      <Badge variant={l.status === 'published' ? 'default' : 'secondary'}>{l.status}</Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-base">Security & Admin Audit Trail</CardTitle>
                <Input placeholder="Filter action/actor..." value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} className="w-44 h-8 text-xs" />
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs max-h-96 overflow-auto">
                {filteredAuditLogs.map((l) => (
                  <div key={l._id} className="flex items-start justify-between border-b pb-1.5 gap-2">
                    <div className="min-w-0">
                      <p className="font-mono font-semibold truncate">{l.action}</p>
                      <p className="text-muted-foreground truncate">
                        {l.actorEmail || l.actorUserId || 'system'} · {l.resourceType} {l.resourceId || ''}
                      </p>
                    </div>
                    <span className="text-muted-foreground shrink-0">{new Date(l.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 13. PLATFORMS, QUEUES, HEALTH & SETTINGS */}
        <TabsContent value="platforms" className="space-y-4">
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-6">
            {[
              ['Scheduled', q.scheduled ?? 0],
              ['Pending Hold', q.pending ?? 0],
              ['Processing', q.processing ?? 0],
              ['Published', q.published ?? 0],
              ['Failed', q.failed ?? 0],
              ['DB Status', overview?.health?.database || 'checking'],
            ].map(([label, val]) => (
              <Card key={String(label)}>
                <CardContent className="p-3 text-center">
                  <p className="text-lg font-bold">{val}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>Platform Governance & Activation ({platforms.length} Registered Adapters)</CardTitle>
                  <CardDescription>Control live availability, maintenance freezes, and publishing flags safely without erasing customer tokens.</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Input placeholder="Filter platform..." value={platformSearch} onChange={(e) => setPlatformSearch(e.target.value)} className="w-44 h-8 text-xs" />
                  <Select value={platformCategory} onValueChange={setPlatformCategory}>
                    <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['all', 'core', 'community', 'publishing', 'microblog', 'visual', 'streaming', 'messaging', 'decentralized', 'newsletter', 'business', 'social'].map((c) => (
                        <SelectItem key={c} value={c} className="capitalize">{c === 'all' ? 'All Categories' : c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {platDiagResult && (
                <div className="rounded-lg border bg-muted/40 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="font-semibold">
                      Diagnostic: {platDiagResult.label} — {platDiagResult.configured ? 'Configured' : 'Missing Env Keys'}
                    </p>
                    <p className="text-muted-foreground">
                      Auth: {platDiagResult.authType} · Connected Accounts: {platDiagResult.connectedAccounts}
                      {platDiagResult.oauthUrlTest?.tested ? ` · OAuth: ${platDiagResult.oauthUrlTest.message}` : ''}
                      {platDiagResult.missingEnvVars?.length > 0 ? ` · Missing: ${platDiagResult.missingEnvVars.join(', ')}` : ''}
                    </p>
                  </div>
                  <Button size="sm" variant="ghost" className="h-6 text-[11px]" onClick={() => setPlatDiagResult(null)}>Dismiss</Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPlatforms.map((p) => {
                const disabled = !p.isEnabled
                const frozen = p.status === 'MAINTENANCE'
                const capKeys = Object.entries(p.capabilities || {}).filter(([, v]) => Boolean(v)).map(([k]) => k)
                return (
                  <div
                    key={p.key}
                    className={`rounded-lg border p-4 space-y-2.5 flex flex-col justify-between ${
                      disabled ? 'border-red-300 bg-red-50/30 dark:bg-red-950/10' : frozen ? 'border-amber-300 bg-amber-50/30 dark:bg-amber-950/10' : ''
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{p.label}</p>
                          <p className="text-[11px] text-muted-foreground capitalize">
                            {p.category} · {p.authType} · {p.apiVersion || 'v1'}
                          </p>
                        </div>
                        <Badge variant={!disabled && !frozen ? (p.configured ? 'default' : 'outline') : 'destructive'} className="text-[10px] shrink-0">
                          {disabled ? 'DEACTIVATED' : frozen ? 'MAINTENANCE' : p.configured ? 'READY' : 'KEYS REQ'}
                        </Badge>
                      </div>

                      <div className="text-[10px] text-muted-foreground space-y-0.5 bg-muted/40 rounded px-2 py-1.5">
                        <p>Accounts: <strong className="text-foreground">{p.stats?.connectedAccounts ?? 0}</strong> · Published: <strong className="text-foreground">{p.stats?.publishedPosts ?? 0}</strong> · Failed: <strong className="text-foreground">{p.stats?.failedPosts ?? 0}</strong></p>
                        {p.scopes && <p className="truncate" title={p.scopes}>Scopes: {p.scopes}</p>}
                        {p.envVars?.length > 0 && <p className="truncate font-mono" title={p.envVars.join(', ')}>Env: {p.envVars.join(', ')}</p>}
                        {capKeys.length > 0 && <p className="truncate">Caps: {capKeys.slice(0, 6).join(', ')}</p>}
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Enabled</span>
                          <Switch checked={Boolean(p.isEnabled)} onCheckedChange={(val) => updatePlatformConfig(p.key, { isEnabled: val }, val ? 'Activated' : 'Deactivated')} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Allow Connect</span>
                          <Switch checked={Boolean(p.allowNewConnections)} onCheckedChange={(val) => updatePlatformConfig(p.key, { allowNewConnections: val }, 'Updated connect flag')} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Allow Publish</span>
                          <Switch checked={Boolean(p.allowPublishing)} onCheckedChange={(val) => updatePlatformConfig(p.key, { allowPublishing: val }, 'Updated publish flag')} />
                        </div>
                      </div>
                      {p.stats?.recentErrors?.length > 0 && (
                        <div className="text-[11px] bg-destructive/10 text-destructive rounded px-2 py-1.5 flex items-start gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{p.stats.recentErrors[0].errorMessage || p.stats.recentErrors[0].errorCode}</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => runPlatformDiagnostic(p)} disabled={testingPlatform === p.key}>
                        <Stethoscope className="h-3 w-3" /> {testingPlatform === p.key ? 'Testing…' : 'Test'}
                      </Button>
                      {(p.envVars?.length > 0) ? (
                        <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => openPlatformCredsModal(p)}>
                          <KeyRound className="h-3 w-3" /> Keys
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={() => toggleFreeze(p)}>
                          {p.status === 'ACTIVE' ? <><Snowflake className="h-3 w-3" /> Freeze</> : <><PlayCircle className="h-3 w-3" /> Resume</>}
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Settings2 className="h-4 w-4" /> System Settings</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <Input placeholder="Setting key (e.g. maintenance_banner)" value={settingKey} onChange={(e) => setSettingKey(e.target.value)} className="h-8 w-56 text-xs" />
                <Input placeholder="Value" value={settingVal} onChange={(e) => setSettingVal(e.target.value)} className="h-8 flex-1 text-xs" />
                <Button size="sm" onClick={saveGlobalSetting} className="h-8">Save Setting</Button>
              </div>
              {settingsList.map((st) => (
                <div key={st._id || st.key} className="flex justify-between border rounded px-2.5 py-1.5">
                  <span className="font-mono font-semibold">{st.key}</span>
                  <span className="text-muted-foreground">{String(st.value)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 11B. AI INFRASTRUCTURE CONTROL CENTER */}
        <TabsContent value="ai-infra"><SuperAdminAiTab /></TabsContent>
        <TabsContent value="ads-governance"><SuperAdminAdsTab /></TabsContent>

        {/* Preserved Access Approvals & Support Comms */}
        <TabsContent value="access-approvals"><SuperAdminPlatformAccessTab /></TabsContent>
        <TabsContent value="support-comms"><SuperAdminConversationsTab /></TabsContent>
      </Tabs>

      {/* Modals */}
      <SuperAdminUserInspectDialog open={Boolean(userDetail)} onOpenChange={(o) => !o && setUserDetail(null)} detail={userDetail} />
      <SuperAdminSubDialog open={Boolean(subDialogTarget)} onOpenChange={(o) => !o && setSubDialogTarget(null)} target={subDialogTarget} onSaved={load} />

      <Dialog open={Boolean(editUserTarget)} onOpenChange={(o) => !o && setEditUserTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User Profile</DialogTitle>
            <DialogDescription>{editUserTarget?.email}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="space-y-1"><Label>Full Name</Label><Input value={editUserName} onChange={(e) => setEditUserName(e.target.value)} /></div>
            <div className="space-y-1"><Label>Email</Label><Input value={editUserEmail} onChange={(e) => setEditUserEmail(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUserTarget(null)}>Cancel</Button>
            <Button onClick={saveEditUser}>Save User</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editingPlan)} onOpenChange={(o) => !o && setEditingPlan(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Plan — {editingPlan?.name}</DialogTitle>
            <DialogDescription>Updates authoritative Plan PKR price and multi-window quota ceilings.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="space-y-1 col-span-2"><Label>Monthly Base Price (PKR)</Label><Input type="number" value={planPricePkr} onChange={(e) => setPlanPricePkr(e.target.value)} /></div>
            <div className="space-y-1"><Label>Daily Posts</Label><Input type="number" value={planDailyPosts} onChange={(e) => setPlanDailyPosts(e.target.value)} /></div>
            <div className="space-y-1"><Label>Weekly Posts</Label><Input type="number" value={planWeeklyPosts} onChange={(e) => setPlanWeeklyPosts(e.target.value)} /></div>
            <div className="space-y-1"><Label>Monthly Posts</Label><Input type="number" value={planMonthlyPosts} onChange={(e) => setPlanMonthlyPosts(e.target.value)} /></div>
            <div className="space-y-1"><Label>Yearly Posts</Label><Input type="number" value={planYearlyPosts} onChange={(e) => setPlanYearlyPosts(e.target.value)} /></div>
            <div className="space-y-1"><Label>Monthly AI Credits</Label><Input type="number" value={planMonthlyAi} onChange={(e) => setPlanMonthlyAi(e.target.value)} /></div>
            <div className="space-y-1"><Label>Connected Accounts</Label><Input type="number" value={planAccounts} onChange={(e) => setPlanAccounts(e.target.value)} /></div>
            <div className="space-y-1"><Label>Team Seats</Label><Input type="number" value={planTeam} onChange={(e) => setPlanTeam(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingPlan(null)}>Cancel</Button>
            <Button onClick={savePlanEdit}>Save Plan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(refundTarget)} onOpenChange={(o) => !o && setRefundTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment Refund</DialogTitle>
            <DialogDescription>Marks the payment as refunded and creates an immutable audit record.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="space-y-1"><Label>Refund Amount (PKR)</Label><Input type="number" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></div>
            <div className="space-y-1"><Label>Refund Reason</Label><Input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Customer request, duplicate charge..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={submitRefund}>Confirm Refund</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{editingRoleId ? 'Edit Custom Role' : 'Create Custom Role'}</DialogTitle>
            <DialogDescription>Select granular permissions for this role.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div><Label className="text-xs">Role Name</Label><Input value={roleName} onChange={(e) => setRoleName(e.target.value)} className="mt-1" placeholder="e.g. Content Approver" /></div>
            <div><Label className="text-xs">Description</Label><Input value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} className="mt-1" /></div>
            <div className="space-y-2">
              <Label className="text-xs">Permissions</Label>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-auto border rounded p-2">
                {Object.values(availablePerms).flatMap((g) => Object.values(g)).map((perm) => (
                  <label key={perm} className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <Checkbox
                      checked={rolePerms.includes(perm)}
                      onCheckedChange={(chk) => setRolePerms((prev) => chk ? [...prev, perm] : prev.filter((x) => x !== perm))}
                    />
                    {perm}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleOpen(false)}>Cancel</Button>
            <Button onClick={saveRole}>{editingRoleId ? 'Save Changes' : 'Create Role'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(platCredTarget)} onOpenChange={(o) => !o && setPlatCredTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configure {platCredTarget?.label} Developer Credentials</DialogTitle>
            <DialogDescription>
              Values are encrypted with AES-256-GCM before saving. Existing stored values stay masked and are never re-exposed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            {(platCredTarget?.envVars || []).map((envKey: string) => (
              <div key={envKey} className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="font-mono text-[11px]">{envKey}</Label>
                  {platCredTarget?.credentialHints?.[envKey] && (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
                      Stored: {platCredTarget.credentialHints[envKey]}
                    </span>
                  )}
                </div>
                <Input
                  type={/SECRET|TOKEN|KEY|PASSWORD/i.test(envKey) ? 'password' : 'text'}
                  placeholder={platCredTarget?.credentialHints?.[envKey] ? 'Leave unchanged or enter new value' : `Enter ${envKey}`}
                  value={platCredValues[envKey] || ''}
                  onChange={(e) => setPlatCredValues((prev) => ({ ...prev, [envKey]: e.target.value }))}
                  className="h-8 text-xs font-mono"
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlatCredTarget(null)}>Cancel</Button>
            <Button onClick={savePlatformCreds} disabled={savingPlatCreds}>
              {savingPlatCreds ? 'Saving…' : 'Encrypt & Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
