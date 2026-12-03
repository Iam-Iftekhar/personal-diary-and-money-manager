import { Link, Outlet } from 'react-router-dom'

import { TabNav } from '../../design/TabNav'
import { useSession } from '../../app/session'

const SECTIONS = [
  { to: '/settings/profile', label: 'Profile' },
  { to: '/settings/preferences', label: 'Preferences' },
  { to: '/settings/security', label: 'Security' },
  { to: '/settings/data', label: 'Data' },
]

export function SettingsLayout() {
  const { user } = useSession()

  return (
    <div className="mx-auto w-full max-w-[860px] px-5 pb-16 pt-7 md:px-10 md:pb-20 md:pt-10">
      <p className="eyebrow">Account</p>
      <h1 className="display mt-2.5 text-[34px] text-ink md:text-[40px]">Settings</h1>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <TabNav label="Settings sections" items={SECTIONS} />
        {user?.role === 'admin' ? (
          <Link
            to="/admin"
            className="glass-chip px-3 py-1.5 text-[11px] font-medium text-ink-soft transition-colors hover:text-ink"
          >
            Operator panel
          </Link>
        ) : null}
      </div>

      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  )
}
