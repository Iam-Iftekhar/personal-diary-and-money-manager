import { TabNav } from '../../design/TabNav'

const TABS = [
  { to: '/tasks', label: 'Today', end: true },
  { to: '/tasks/week', label: 'Week' },
  { to: '/tasks/all', label: 'All' },
  { to: '/tasks/overdue', label: 'Overdue' },
  { to: '/tasks/done', label: 'Done' },
  { to: '/tasks/categories', label: 'Categories' },
]

/** The six ways to look at the checklist, as one segmented control. */
export function TasksNav() {
  return <TabNav label="Task views" items={TABS} />
}
