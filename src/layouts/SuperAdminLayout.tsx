import { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ShieldCheck, LogOut, LayoutDashboard } from 'lucide-react'

export function SuperAdminLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/super-admin/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <header className="sticky top-0 z-30 border-b bg-slate-900 text-slate-50 px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <ShieldCheck className="h-4 w-4 text-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm tracking-tight">Cortex AI</span>
            <Badge className="bg-indigo-600/30 text-indigo-200 border-indigo-500/40 text-[10px] hover:bg-indigo-600/30">
              SUPER ADMIN PANEL
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden sm:inline text-xs text-slate-300">
              Signed in as <strong className="text-white">{user.email}</strong>
            </span>
          )}
          <Button size="sm" variant="outline" asChild className="h-8 text-xs bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700">
            <Link to="/dashboard">
              <LayoutDashboard className="h-3.5 w-3.5 mr-1.5" /> Open Workspace App
            </Link>
          </Button>
          <Button size="sm" variant="ghost" onClick={handleLogout} className="h-8 text-xs text-red-300 hover:text-red-200 hover:bg-slate-800">
            <LogOut className="h-3.5 w-3.5 mr-1.5" /> Sign Out
          </Button>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  )
}
