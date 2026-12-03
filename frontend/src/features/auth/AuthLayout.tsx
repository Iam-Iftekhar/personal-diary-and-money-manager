import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'

import { BrandMark, BrandWord } from '../../design/Brand'
import { ThemeToggle } from '../../design/ThemeToggle'
import { useSession } from '../../app/session'
import { useTheme } from '../../app/useTheme'

export function AuthLayout() {
  const { theme, toggleTheme } = useTheme()
  const { user, loading } = useSession()
  const location = useLocation()

  if (!loading && user && location.pathname !== '/auth/mfa') {
    return <Navigate to="/" replace />
  }

  return (
    <div className="flex min-h-dvh flex-col text-ink">
      <header className="flex items-center justify-between px-5 py-5 md:px-10">
        <Link to="/" aria-label="P-BUDDY home" className="flex items-center gap-2.5">
          <BrandMark size="md" />
          <BrandWord />
        </Link>
        <ThemeToggle theme={theme} onToggle={toggleTheme} className="-mr-2" />
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10 md:py-16">
        <div className="w-full max-w-[430px]">
          <div className="glass-panel p-6 md:p-8">
            <Outlet />
          </div>
          <p className="mt-6 text-center text-[12px] text-muted">
            Private by default — your notebook, your entries.
          </p>
        </div>
      </main>
    </div>
  )
}
