import { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  breadcrumb?: string
  action?: ReactNode
}

export function PageHeader({ title, breadcrumb, action }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        {breadcrumb && <p className="text-sm text-gray-500 mb-1">{breadcrumb}</p>}
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
