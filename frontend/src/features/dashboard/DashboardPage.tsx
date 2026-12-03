import type { FormEvent } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { messageFor } from '../../api/client'
import { dashboardApi, type Dashboard } from '../../api/dashboard'
import { diaryApi, emptyDocument, formatDay } from '../../api/diary'
import type { Bill } from '../../api/finance'
import { useSession } from '../../app/session'
import { Button } from '../../design/Button'
import { Skeleton } from '../../design/Skeleton'
import { cn } from '../../lib/cn'
import { formatMoney, toMinor } from '../../lib/money'
import { dueText } from '../../lib/tasks'
import { BudgetBar } from '../finance/BudgetBar'

function greeting(hour: number): string {
  if (hour < 5) return 'Still awake.'
  if (hour < 12) return 'Good morning.'
  if (hour < 17) return 'Good afternoon.'
  return 'Good evening.'
}

function billWhen(bill: Bill): string {
  if (bill.overdue) {
    const late = Math.abs(bill.due_in_days)
    return `${late} ${late === 1 ? 'day' : 'days'} late`
  }
  if (bill.due_in_days === 0) return 'today'
  if (bill.due_in_days === 1) return 'tomorrow'
  return `in ${bill.due_in_days} days`
}

/** The one "see the rest of this section" link, styled once. */
function SectionLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="rounded-full text-[12px] font-medium text-muted transition-colors hover:text-ink"
    >
      {children}
    </Link>
  )
}

function MoneyLine({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-rule py-2.5 last:border-b-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={cn('font-mono text-[14px] tabular-nums', tone ?? 'text-ink')}>{value}</dd>
    </div>
  )
}

/** The same four blocks in outline, while the single request is in flight. */
function LoadingPage() {
  return (
    <div aria-busy="true">
      <div className="mt-6 grid gap-4 md:grid-cols-[1.15fr_1fr]">
        <div className="glass-card p-5">
          <Skeleton lines={3} />
        </div>
        <div className="glass-card p-5">
          <Skeleton lines={3} />
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="glass-card p-5">
          <Skeleton lines={4} />
        </div>
        <div className="glass-card p-5">
          <Skeleton lines={4} />
        </div>
      </div>
      <div className="mt-4 glass-card p-5">
        <Skeleton lines={2} />
      </div>
    </div>
  )
}

export function DashboardPage() {
  const { user } = useSession()
  const navigate = useNavigate()

  const [page, setPage] = useState<Dashboard | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [jot, setJot] = useState('')
  const [composing, setComposing] = useState(false)
  const [composeError, setComposeError] = useState<string | null>(null)

  // One load at a time: a retry and a focus refresh must not race.
  const inFlight = useRef(false)

  const load = useCallback(async (background: boolean) => {
    if (inFlight.current) return
    inFlight.current = true
    if (!background) setError(null)
    try {
      setPage(await dashboardApi.today())
      setError(null)
    } catch (caught) {
      // A background refresh keeps the last good page; a first load says why.
      if (!background) setError(messageFor(caught))
    } finally {
      inFlight.current = false
    }
  }, [])

  useEffect(() => {
    void load(false)
  }, [load, attempt])

  // Come back to the tab after minutes away and the page should not still be
  // showing yesterday's date and counts.
  useEffect(() => {
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') void load(true)
    }
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [load])

  async function compose(event: FormEvent) {
    event.preventDefault()
    const title = jot.trim()
    if (!title || composing) return
    setComposing(true)
    setComposeError(null)
    try {
      const entry = await diaryApi.create({
        title,
        entry_date: page?.local_date,
        document: emptyDocument(),
        status: 'draft',
      })
      navigate(`/diary/${entry.id}/edit`)
    } catch (caught) {
      setComposeError(messageFor(caught))
      setComposing(false)
    }
  }

  const money = (value: string) => formatMoney(toMinor(value), page?.currency ?? 'BDT')

  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 pb-24 pt-6 md:px-10 md:pt-9 lg:px-14">
      <header className="fade-panel">
        {page ? (
          <p className="eyebrow">
            {formatDay(page.local_date, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        ) : (
          <Skeleton className="w-48" />
        )}
        <div className="mt-2.5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          {page ? (
            <h1 className="display text-[36px] leading-[1.02] text-ink md:text-[46px] lg:text-[52px]">
              {greeting(page.local_hour)}
            </h1>
          ) : (
            <Skeleton className="max-w-[300px]" lines={2} />
          )}
          <form onSubmit={(event) => void compose(event)} className="w-full lg:max-w-[380px]">
            <div className="glass-card p-3">
              <label htmlFor="quick-compose" className="eyebrow">
                A line to keep
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="quick-compose"
                  value={jot}
                  onChange={(event) => setJot(event.target.value)}
                  maxLength={200}
                  placeholder="Start a page for today…"
                  className="min-w-0 flex-1 rounded-full bg-transparent px-2 py-1.5 text-[14px] text-ink placeholder:text-muted/70 focus:outline-none"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  disabled={!jot.trim() || composing}
                >
                  {composing ? 'Opening…' : 'Write'}
                </Button>
              </div>
              {composeError ? (
                <p role="alert" className="mt-1.5 px-2 text-[12px] text-danger">
                  {composeError}
                </p>
              ) : null}
            </div>
          </form>
        </div>
        {user && user.mfa_state !== 'enabled' ? (
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Two-factor authentication is off.{' '}
            <Link to="/settings/security" className="text-ochre-text hover:underline">
              Add a second key
            </Link>
            .
          </p>
        ) : null}
      </header>

      {page ? (
        <>
          <div className="mt-6 grid gap-4 md:grid-cols-[1.15fr_1fr]">
            <section aria-labelledby="today-strip" className="glass-card p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="today-strip" className="eyebrow">
                  Today
                </h2>
                <SectionLink to="/tasks">All tasks</SectionLink>
              </div>
              <div className="mt-2.5 flex flex-wrap items-end gap-x-3 gap-y-1.5">
                <span className="font-mono text-[34px] leading-none tabular-nums tracking-[-0.03em] text-ink">
                  {page.tasks.today}
                </span>
                <span className="pb-1 text-[13px] text-muted">
                  {page.tasks.today === 1 ? 'thing due today' : 'things due today'}
                </span>
                {page.tasks.overdue > 0 ? (
                  <Link
                    to="/tasks/overdue"
                    className="mb-1 rounded-full bg-danger/10 px-2 py-0.5 text-[11px] font-medium text-danger transition-colors hover:bg-danger/15"
                  >
                    {page.tasks.overdue} overdue
                  </Link>
                ) : null}
                {page.tasks.completed_today > 0 ? (
                  <span className="mb-1 rounded-full bg-sage/12 px-2 py-0.5 text-[11px] font-medium text-sage-text">
                    {page.tasks.completed_today} finished
                  </span>
                ) : null}
              </div>
              {page.tasks.due_today.length > 0 ? (
                <ul className="mt-4">
                  {page.tasks.due_today.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-baseline justify-between gap-4 border-b border-rule py-2 last:border-b-0"
                    >
                      <Link
                        to="/tasks"
                        className="min-w-0 truncate text-[14px] text-ink hover:text-ochre-text"
                      >
                        {task.title}
                      </Link>
                      <span
                        className={cn(
                          'shrink-0 text-[11px] font-medium',
                          task.overdue ? 'text-danger' : 'text-muted',
                        )}
                      >
                        {dueText(task, page.timezone)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-[13px] leading-relaxed text-muted">
                  Nothing due today.{' '}
                  <Link to="/tasks" className="text-ochre-text hover:underline">
                    Add something small
                  </Link>
                  .
                </p>
              )}
            </section>

            <section aria-label="Spent this month" className="glass-card p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="eyebrow">Spent this month</h2>
                <SectionLink to="/finance">Money</SectionLink>
              </div>
              <p className="mt-2.5 font-mono text-[34px] leading-none tabular-nums tracking-[-0.03em] text-ink">
                {money(page.money.expense)}
              </p>
              <p className="mt-2 text-[12px] leading-snug text-muted">
                {money(page.money.income)} in, {money(page.money.savings)} kept.
              </p>
            </section>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            <section aria-labelledby="recent-entries" className="glass-card p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2
                  id="recent-entries"
                  className="text-[16px] font-semibold tracking-[-0.02em] text-ink"
                >
                  Recently written
                </h2>
                <SectionLink to="/diary">All entries</SectionLink>
              </div>
              {page.entries.length > 0 ? (
                <ul className="mt-3">
                  {page.entries.map((entry) => (
                    <li key={entry.id} className="border-b border-rule last:border-b-0">
                      <Link to={`/diary/${entry.id}`} className="group block py-3">
                        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                          {formatDay(entry.entry_date, { day: 'numeric', month: 'long' })}
                        </p>
                        <p className="mt-1 text-[16px] font-medium leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-ochre-text">
                          {entry.title}
                        </p>
                        {entry.excerpt ? (
                          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
                            {entry.excerpt}
                          </p>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-3">
                  <p className="text-[16px] font-medium leading-snug tracking-[-0.02em] text-ink">
                    The first page is still blank.
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                    A sentence about today is enough to start.{' '}
                    <Link to="/diary/new" className="text-ochre-text hover:underline">
                      Open a new page
                    </Link>
                    .
                  </p>
                </div>
              )}
            </section>

            <section aria-labelledby="month-money" className="glass-card p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2
                  id="month-money"
                  className="text-[16px] font-semibold tracking-[-0.02em] text-ink"
                >
                  The month
                </h2>
                <SectionLink to="/finance/ledger">Ledger</SectionLink>
              </div>
              <dl className="mt-3">
                <MoneyLine label="Came in" value={money(page.money.income)} tone="text-sage-text" />
                <MoneyLine label="Went out" value={money(page.money.expense)} />
                <MoneyLine
                  label="Kept"
                  value={money(page.money.savings)}
                  tone={toMinor(page.money.savings) < 0 ? 'text-danger' : 'text-ink'}
                />
              </dl>
              <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
                {money(page.money.balance)} across every account.
              </p>

              <p className="eyebrow mt-6">Budgets</p>
              {page.budgets.length > 0 ? (
                <ul className="mt-2">
                  {page.budgets.map((budget) => (
                    <li key={budget.id} className="border-b border-rule py-3 last:border-b-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-[13px] text-ink">
                          {budget.category_name ?? 'Everything'}
                        </p>
                        <p className="numeral shrink-0 text-[11px] text-muted">
                          {money(budget.spent)}{' '}
                          <span className="text-muted/70">of {money(budget.amount_limit)}</span>
                        </p>
                      </div>
                      <BudgetBar budget={budget} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  No budget this month.{' '}
                  <Link to="/finance/plan" className="text-ochre-text hover:underline">
                    Set one
                  </Link>{' '}
                  to watch a category.
                </p>
              )}
            </section>
          </div>

          <section aria-labelledby="due-soon" className="glass-card mt-4 p-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="due-soon" className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Due soon
              </h2>
              <SectionLink to="/finance/plan">Bills</SectionLink>
            </div>
            {page.bills.length > 0 ? (
              <ul className="mt-3">
                {page.bills.map((bill) => (
                  <li
                    key={bill.id}
                    className="grid grid-cols-[1fr_auto_auto] items-baseline gap-4 border-b border-rule py-2.5 last:border-b-0"
                  >
                    <p className="min-w-0 truncate text-[14px] text-ink">{bill.name}</p>
                    <p
                      className={cn(
                        'text-[11px] font-medium',
                        bill.overdue ? 'text-danger' : 'text-muted',
                      )}
                    >
                      {billWhen(bill)}
                    </p>
                    <p className="font-mono text-[13px] tabular-nums text-ink">
                      {money(bill.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                No bill is due soon.{' '}
                <Link to="/finance/plan" className="text-ochre-text hover:underline">
                  Add a bill
                </Link>{' '}
                when one comes.
              </p>
            )}
          </section>
        </>
      ) : error ? (
        <div className="glass-card mt-6 p-5">
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
          <Button
            className="mt-3"
            size="sm"
            variant="secondary"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </Button>
        </div>
      ) : (
        <LoadingPage />
      )}
    </div>
  )
}
