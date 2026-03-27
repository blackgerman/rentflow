import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

interface KpiCardProps {
  label: string
  value: string | number
  icon?: LucideIcon
  delta?: string
  deltaPositive?: boolean
  className?: string
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  delta,
  deltaPositive,
  className,
}: KpiCardProps) {
  return (
    <div className={cn('bg-white rounded-lg border border-gray-200 p-5', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {delta && (
            <p className={cn('text-xs mt-1', deltaPositive ? 'text-green-600' : 'text-red-600')}>
              {delta}
            </p>
          )}
        </div>
        {Icon && (
          <div className="p-2 bg-primary-50 rounded-lg">
            <Icon size={20} className="text-primary-600" />
          </div>
        )}
      </div>
    </div>
  )
}
