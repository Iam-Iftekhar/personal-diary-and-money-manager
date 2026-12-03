import { Outlet } from 'react-router-dom'

import { TabNav } from '../../design/TabNav'

const TABS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/users', label: 'People' },
  { to: '/admin/audit', label: 'Audit' },
]

export function AdminLayout() {
  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 pb-16 pt-7 md:px-10 md:pb-20 md:pt-10">
      <p className="eyebrow">Operator</p>
      <h1 className="display mt-2.5 text-[34px] text-ink md:text-[40px]">Admin</h1>
      <p className="mt-2 max-w-[64ch] text-[13px] leading-relaxed text-muted">
        Accounts, sessions and the audit trail. Counts and metadata only — no diary text,
        amounts or notes cross this boundary.
      </p>

      <TabNav label="Admin sections" items={TABS} className="mt-6" />

      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  )
}
