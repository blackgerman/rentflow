'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { LayoutDashboard, CreditCard, Wrench, FolderOpen, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import api from '@/lib/api'

const navLinks = [
  { href: '/portal/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/portal/payments', label: 'Payments', icon: CreditCard },
  { href: '/portal/maintenance', label: 'Maintenance', icon: Wrench },
  { href: '/portal/documents', label: 'Documents', icon: FolderOpen },
]

export default function TenantPortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [tenant, setTenant] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('tenant_access_token')
    if (!token) {
      router.push('/portal/login')
      return
    }
    // Set auth header for tenant
    api.defaults.headers.common.Authorization = `Bearer ${token}`
    api
      .get('/tenant-portal/me')
      .then((res) => setTenant(res.data))
      .catch(() => {
        localStorage.removeItem('tenant_access_token')
        localStorage.removeItem('tenant_refresh_token')
        router.push('/portal/login')
      })
      .finally(() => setLoading(false))
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem('tenant_access_token')
    localStorage.removeItem('tenant_refresh_token')
    delete api.defaults.headers.common.Authorization
    router.push('/portal/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  if (!tenant) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <aside className="fixed inset-y-0 left-0 w-56 bg-white border-r border-gray-200 flex flex-col z-30">
        <div className="p-5 border-b border-gray-100">
          <h1 className="text-lg font-bold text-primary-600">RentFlow</h1>
          <p className="text-xs text-gray-500 mt-0.5">Tenant Portal</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navLinks.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                pathname?.startsWith(href)
                  ? 'bg-primary-50 text-primary-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
              )}
            >
              <Icon size={17} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-100">
          <div className="px-3 py-2 mb-1">
            <p className="text-sm font-medium text-gray-900 truncate">{tenant?.full_name}</p>
            <p className="text-xs text-gray-500 truncate">{tenant?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 w-full text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>
      <main className="ml-56 p-8">{children}</main>
    </div>
  )
}
