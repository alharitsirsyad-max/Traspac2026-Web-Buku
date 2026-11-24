import React from 'react'

// ---------------------------------------------------------------------------
// Types — discriminated union for full type safety
// ---------------------------------------------------------------------------

type AgeBadgeProps = {
  variant: 'age'
  value: 'Semua Umur' | '13+' | '17+' | '21+'
  className?: string
}

type ReportStatusBadgeProps = {
  variant: 'report-status'
  value: 'pending' | 'processing' | 'resolved'
  className?: string
}

type AnonBadgeProps = {
  variant: 'anon'
  anonNumber: number
  className?: string
}

type AuthorBadgeProps = {
  variant: 'author'
  className?: string
}

type BadgeProps = AgeBadgeProps | ReportStatusBadgeProps | AnonBadgeProps | AuthorBadgeProps

// ---------------------------------------------------------------------------
// Style maps
// ---------------------------------------------------------------------------

const REPORT_STATUS_LABEL: Record<ReportStatusBadgeProps['value'], string> = {
  pending: 'Menunggu',
  processing: 'Diproses',
  resolved: 'Selesai',
}

const REPORT_STATUS_STYLE: Record<
  ReportStatusBadgeProps['value'],
  React.CSSProperties
> = {
  pending: {
    backgroundColor: 'var(--warning-tint)',
    color: 'var(--warning)',
  },
  processing: {
    backgroundColor: 'var(--link-tint)',
    color: 'var(--link)',
  },
  resolved: {
    backgroundColor: 'var(--success-tint)',
    color: 'var(--success)',
  },
}

// ---------------------------------------------------------------------------
// Base pill style shared by age, report-status, and author
// ---------------------------------------------------------------------------

const BASE_PILL_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderWidth: '2px',
  borderStyle: 'solid',
  borderColor: 'var(--ink)',
  borderRadius: 'var(--radius-pill)',
  padding: '2px 10px',
  fontSize: 'var(--text-sm)',
  fontFamily: 'var(--font-body)',
  lineHeight: 1.4,
  whiteSpace: 'nowrap',
}

// ---------------------------------------------------------------------------
// Badge component
// ---------------------------------------------------------------------------

function Badge(props: BadgeProps): React.ReactElement {
  const { variant, className = '' } = props

  if (variant === 'age') {
    return (
      <span
        className={className}
        style={{
          ...BASE_PILL_STYLE,
          backgroundColor: 'var(--surface)',
          color: 'var(--ink)',
          fontWeight: 700,
        }}
      >
        {props.value}
      </span>
    )
  }

  if (variant === 'report-status') {
    return (
      <span
        className={className}
        style={{
          ...BASE_PILL_STYLE,
          ...REPORT_STATUS_STYLE[props.value],
          fontWeight: 600,
        }}
      >
        {REPORT_STATUS_LABEL[props.value]}
      </span>
    )
  }

  if (variant === 'anon') {
    return (
      <span
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--surface)',
          color: 'var(--ink)',
          borderWidth: '2px',
          borderStyle: 'dashed',
          borderColor: 'var(--ink)',
          borderRadius: 'var(--radius-xs)',
          padding: '2px 10px',
          fontSize: 'var(--text-sm)',
          fontFamily: 'var(--font-body)',
          fontWeight: 700,
          lineHeight: 1.4,
          whiteSpace: 'nowrap',
          transform: 'rotate(-2deg)',
        }}
      >
        {`Anonim #${props.anonNumber}`}
      </span>
    )
  }

  // variant === 'author'
  return (
    <span
      className={className}
      style={{
        ...BASE_PILL_STYLE,
        backgroundColor: 'var(--primary)',
        color: 'var(--ink)',
        fontWeight: 700,
      }}
    >
      Penulis
    </span>
  )
}

export default Badge
export type { BadgeProps, AgeBadgeProps, ReportStatusBadgeProps, AnonBadgeProps, AuthorBadgeProps }
