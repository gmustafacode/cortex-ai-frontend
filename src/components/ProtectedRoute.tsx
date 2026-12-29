import { Navigate, useLocation } from 'react-router-dom'
import { getPostLoginDestination, useAuth } from '@/lib/auth'

function FullscreenSpinner() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  )
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, hasWorkspace, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <FullscreenSpinner />

  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }

  if (!hasWorkspace && user.role !== 'SUPER_ADMIN') {
    return <Navigate to="/onboarding" replace />
  }

  return <>{children}</>
}

export function OnboardingRoute({ children }: { children: React.ReactNode }) {
  const { user, hasWorkspace, isLoading } = useAuth()

  if (isLoading) return <FullscreenSpinner />
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'SUPER_ADMIN') return <Navigate to="/super-admin" replace />
  if (hasWorkspace) return <Navigate to="/dashboard" replace />

  return <>{children}</>
}

export function SuperAdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()

  if (isLoading) return <FullscreenSpinner />
  if (!user) return <Navigate to="/super-admin/login" replace />
  if (user.role !== 'SUPER_ADMIN') {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

export function GuestOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, hasWorkspace, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <FullscreenSpinner />

  if (user) {
    const params = new URLSearchParams(location.search)
    const dest = getPostLoginDestination(user, hasWorkspace, params.get('redirect'))
    return <Navigate to={dest} replace />
  }

  return <>{children}</>
}
