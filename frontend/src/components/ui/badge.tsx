import { cn } from '@/lib/utils'

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info'

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-gray-100 text-gray-700',
  success: 'bg-green-100 text-green-700',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
}

export function Badge({
  children,
  variant = 'default',
  className,
}: {
  children: React.ReactNode
  variant?: BadgeVariant
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function statusVariant(status: string): BadgeVariant {
  const map: Record<string, BadgeVariant> = {
    paid: 'success',
    active: 'success',
    occupied: 'success',
    resolved: 'success',
    sent: 'success',
    pending: 'default',
    vacant: 'info',
    scheduled: 'info',
    open: 'info',
    late: 'danger',
    terminated: 'danger',
    failed: 'danger',
    urgent: 'danger',
    closed: 'danger',
    partial: 'warning',
    expiring: 'warning',
    maintenance: 'warning',
    in_progress: 'warning',
    expired: 'warning',
    pro: 'info',
  }
  return map[status?.toLowerCase()] || 'default'
}
