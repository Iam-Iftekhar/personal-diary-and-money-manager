import { Check, ChevronDown } from 'lucide-react'
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { useId } from 'react'

import { cn } from '../lib/cn'

type FieldShellProps = {
  label: string
  htmlFor: string
  hint?: string
  error?: string
  hintId: string
  errorId: string
  children: ReactNode
}

function FieldShell({
  label,
  htmlFor,
  hint,
  error,
  hintId,
  errorId,
  children,
}: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="eyebrow">
        {label}
      </label>
      {children}
      {error ? (
        <p id={errorId} className="text-[12px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-[12px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

const FIELD =
  'glass-field w-full px-3 py-2 text-[15px] text-ink placeholder:text-muted/70 transition-colors hover:border-rule-strong focus:border-ochre focus:outline-none focus-visible:outline-none'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
}

export function Input({ label, hint, error, className, id, ...rest }: InputProps) {
  const generated = useId()
  const fieldId = id ?? generated
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`
  return (
    <FieldShell
      label={label}
      htmlFor={fieldId}
      hint={hint}
      error={error}
      hintId={hintId}
      errorId={errorId}
    >
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={cn(FIELD, error && 'border-danger', className)}
        {...rest}
      />
    </FieldShell>
  )
}

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  hint?: string
  error?: string
}

export function Textarea({ label, hint, error, className, id, ...rest }: TextareaProps) {
  const generated = useId()
  const fieldId = id ?? generated
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`
  return (
    <FieldShell
      label={label}
      htmlFor={fieldId}
      hint={hint}
      error={error}
      hintId={hintId}
      errorId={errorId}
    >
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={cn(
          FIELD,
          'min-h-24 resize-none leading-relaxed',
          error && 'border-danger',
          className,
        )}
        {...rest}
      />
    </FieldShell>
  )
}

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  hint?: string
  error?: string
  options: Array<{ value: string; label: string }>
}

export function Select({ label, hint, error, options, className, id, ...rest }: SelectProps) {
  const generated = useId()
  const fieldId = id ?? generated
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`
  return (
    <FieldShell
      label={label}
      htmlFor={fieldId}
      hint={hint}
      error={error}
      hintId={hintId}
      errorId={errorId}
    >
      <div className="relative">
        <select
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={cn(FIELD, 'cursor-pointer appearance-none pr-8', className)}
          {...rest}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          size={15}
          strokeWidth={1.75}
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted"
        />
      </div>
    </FieldShell>
  )
}

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
}

export function Checkbox({ label, className, id, checked, ...rest }: CheckboxProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <label
      htmlFor={fieldId}
      className={cn('inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink', className)}
    >
      <span className="relative flex h-[18px] w-[18px] items-center justify-center rounded-[6px] border border-field-line bg-[var(--glass-strong)]">
        <input
          id={fieldId}
          type="checkbox"
          checked={checked}
          className="peer absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-[6px] checked:border-0 checked:bg-[linear-gradient(180deg,#655cf2,#4a40d4)]"
          {...rest}
        />
        <Check
          aria-hidden="true"
          size={12}
          strokeWidth={3}
          className="pointer-events-none relative text-white opacity-0 peer-checked:opacity-100"
        />
      </span>
      {label}
    </label>
  )
}

export type ToggleProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  hint?: string
}

export function Toggle({ label, checked, onChange, hint }: ToggleProps) {
  const hintId = useId()
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm text-ink">{label}</span>
        {hint ? (
          <span id={hintId} className="text-[12px] text-muted">
            {hint}
          </span>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        aria-describedby={hint ? hintId : undefined}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-[22px] w-[38px] shrink-0 rounded-full border transition-colors duration-200',
          checked
            ? 'border-transparent bg-[linear-gradient(180deg,#655cf2,#4a40d4)]'
            : 'border-rule-strong bg-sunk hover:border-field-line',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-[3px] h-[14px] w-[14px] rounded-full bg-white shadow-[0_1px_2px_rgba(13,21,38,0.35)] transition-all duration-200',
            checked ? 'left-[19px]' : 'left-[3px] bg-white/90',
          )}
        />
      </button>
    </div>
  )
}
