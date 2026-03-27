'use client'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as Tabs from '@radix-ui/react-tabs'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/contexts/auth-context'
import { useToast } from '@/components/ui/toaster'
import api from '@/lib/api'

const profileSchema = z.object({
  full_name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  company_name: z.string().optional(),
  phone: z.string().optional(),
})

const staffSchema = z.object({
  full_name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  role: z.string().min(1, 'Role is required'),
})

type ProfileData = z.infer<typeof profileSchema>
type StaffData = z.infer<typeof staffSchema>

const NOTIF_KEYS = [
  { key: 'notif_payment_received', label: 'Payment received' },
  { key: 'notif_payment_late', label: 'Payment late' },
  { key: 'notif_maintenance_new', label: 'New maintenance request' },
  { key: 'notif_lease_expiring', label: 'Lease expiring soon' },
  { key: 'notif_tenant_message', label: 'Tenant message' },
]

const useStaff = () =>
  useQuery({ queryKey: ['staff'], queryFn: () => api.get('/landlord/staff').then((r) => r.data) })

const useCreateStaff = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) => api.post('/landlord/staff', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  })
}

const useDeleteStaff = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/landlord/staff/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  })
}

export default function SettingsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [staffOpen, setStaffOpen] = useState(false)
  const [notifications, setNotifications] = useState<Record<string, boolean>>({})

  const { data: staffData } = useStaff()
  const createStaff = useCreateStaff()
  const deleteStaff = useDeleteStaff()

  const staff = staffData?.data || []

  useEffect(() => {
    const stored: Record<string, boolean> = {}
    NOTIF_KEYS.forEach(({ key }) => {
      stored[key] = localStorage.getItem(key) !== 'false'
    })
    setNotifications(stored)
  }, [])

  const toggleNotification = (key: string) => {
    const next = !notifications[key]
    setNotifications((p) => ({ ...p, [key]: next }))
    localStorage.setItem(key, String(next))
  }

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors, isSubmitting: profileSubmitting },
  } = useForm<ProfileData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || '',
      email: user?.email || '',
      company_name: (user as any)?.company_name || '',
    },
  })

  const {
    register: registerStaff,
    handleSubmit: handleStaffSubmit,
    reset: resetStaff,
    setError: setStaffError,
    formState: { errors: staffErrors, isSubmitting: staffSubmitting },
  } = useForm<StaffData>({ resolver: zodResolver(staffSchema) })

  const onProfileSubmit = async (data: ProfileData) => {
    try {
      await api.patch('/landlord/me', data)
      toast({ title: 'Profile updated', type: 'success' })
    } catch (err: any) {
      toast({ title: err?.response?.data?.message || 'Update failed', type: 'error' })
    }
  }

  const onStaffSubmit = async (data: StaffData) => {
    try {
      await createStaff.mutateAsync(data)
      toast({ title: 'Staff member invited', type: 'success' })
      resetStaff()
      setStaffOpen(false)
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to invite staff'
      setStaffError('root', { message })
    }
  }

  const handleDeleteStaff = async (id: string) => {
    if (!confirm('Remove this staff member?')) return
    try {
      await deleteStaff.mutateAsync(id)
      toast({ title: 'Staff member removed', type: 'success' })
    } catch {
      toast({ title: 'Failed to remove staff member', type: 'error' })
    }
  }

  return (
    <div>
      <PageHeader title="Settings" breadcrumb="Account" />

      <Tabs.Root defaultValue="profile">
        <Tabs.List className="flex gap-1 border-b border-gray-200 mb-6">
          {['profile', 'staff', 'notifications'].map((tab) => (
            <Tabs.Trigger
              key={tab}
              value={tab}
              className="px-4 py-2 text-sm font-medium capitalize text-gray-500 data-[state=active]:text-primary-600 data-[state=active]:border-b-2 data-[state=active]:border-primary-600 -mb-px"
            >
              {tab}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* Profile Tab */}
        <Tabs.Content value="profile">
          <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-lg">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Profile Settings</h2>
            <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  {...registerProfile('full_name')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {profileErrors.full_name && (
                  <p className="text-red-500 text-xs mt-1">{profileErrors.full_name.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  {...registerProfile('email')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {profileErrors.email && (
                  <p className="text-red-500 text-xs mt-1">{profileErrors.email.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Company Name (optional)
                </label>
                <input
                  {...registerProfile('company_name')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone (optional)
                </label>
                <input
                  {...registerProfile('phone')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <button
                type="submit"
                disabled={profileSubmitting}
                className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
              >
                {profileSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </Tabs.Content>

        {/* Staff Tab */}
        <Tabs.Content value="staff">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">Staff Members</h2>
            <button
              onClick={() => setStaffOpen(true)}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
            >
              <Plus size={16} />
              Add Staff
            </button>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
            {staff.length === 0 ? (
              <div className="px-4 py-8 text-center text-gray-400 text-sm">No staff members yet</div>
            ) : (
              staff.map((member: any) => (
                <div key={member.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{member.full_name}</p>
                    <p className="text-xs text-gray-500">
                      {member.email} · {member.role}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteStaff(member.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>

          <Modal open={staffOpen} onClose={() => setStaffOpen(false)} title="Invite Staff Member">
            <form onSubmit={handleStaffSubmit(onStaffSubmit)} className="space-y-4">
              {(staffErrors as any).root && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {(staffErrors as any).root.message}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  {...registerStaff('full_name')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {staffErrors.full_name && (
                  <p className="text-red-500 text-xs mt-1">{staffErrors.full_name.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  {...registerStaff('email')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {staffErrors.email && (
                  <p className="text-red-500 text-xs mt-1">{staffErrors.email.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  {...registerStaff('role')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Select role</option>
                  <option value="manager">Manager</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="accountant">Accountant</option>
                  <option value="viewer">Viewer</option>
                </select>
                {staffErrors.role && (
                  <p className="text-red-500 text-xs mt-1">{staffErrors.role.message}</p>
                )}
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStaffOpen(false)}
                  className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={staffSubmitting}
                  className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  {staffSubmitting ? 'Inviting...' : 'Invite'}
                </button>
              </div>
            </form>
          </Modal>
        </Tabs.Content>

        {/* Notifications Tab */}
        <Tabs.Content value="notifications">
          <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-lg">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Notification Preferences</h2>
            <p className="text-sm text-gray-500 mb-5">
              Choose which notifications you want to receive. These preferences are stored locally.
            </p>
            <div className="space-y-4">
              {NOTIF_KEYS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{label}</span>
                  <button
                    onClick={() => toggleNotification(key)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      notifications[key] ? 'bg-primary-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifications[key] ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  )
}
