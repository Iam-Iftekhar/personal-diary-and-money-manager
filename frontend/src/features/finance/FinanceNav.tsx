import { TabNav } from '../../design/TabNav'

const TABS = [
  { to: '/finance', label: 'Overview', end: true },
  { to: '/finance/ledger', label: 'Ledger' },
  { to: '/finance/plan', label: 'Plan' },
  { to: '/finance/accounts', label: 'Accounts' },
  { to: '/finance/analytics', label: 'Analytics' },
]

/** The five faces of the money section, as one segmented control. */
export function FinanceNav() {
  return <TabNav label="Money sections" items={TABS} />
}
