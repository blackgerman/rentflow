'use client'
import { useParams } from 'next/navigation'
import * as Tabs from '@radix-ui/react-tabs'
import { ColumnDef } from '@tanstack/react-table'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { PageHeader } from '@/components/ui/page-header'
import { DataTable } from '@/components/ui/data-table'
import { Badge, statusVariant } from '@/components/ui/badge'
import { useProperty, usePropertyUnits, usePropertyStats } from '@/hooks/use-properties'
import { formatCurrency } from '@/lib/utils'

const COLORS = ['#4F46E5', '#E5E7EB']

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: property, isLoading } = useProperty(id)
  const { data: unitsData } = usePropertyUnits(id)
  const { data: stats } = usePropertyStats(id)

  const units = unitsData?.data || []
  const monthlyRevenue = stats?.monthly_revenue || []
  const occupiedCount = stats?.occupied_units ?? 0
  const vacantCount = stats?.vacant_units ?? (property?.total_units ?? 0) - occupiedCount

  const pieData = [
    { name: 'Occupied', value: occupiedCount },
    { name: 'Vacant', value: vacantCount },
  ]

  const unitColumns: ColumnDef<any>[] = [
    { accessorKey: 'unit_number', header: 'Unit #' },
    { accessorKey: 'floor', header: 'Floor' },
    { accessorKey: 'bedrooms', header: 'Bedrooms' },
    { accessorKey: 'bathrooms', header: 'Bathrooms' },
    { accessorKey: 'area_sqft', header: 'Area (sqft)' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => (
        <Badge variant={statusVariant(getValue<string>())}>{getValue<string>()}</Badge>
      ),
    },
    {
      accessorKey: 'monthly_rent',
      header: 'Rent',
      cell: ({ getValue }) => formatCurrency(getValue<number>()),
    },
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
    )
  }

  return (
    <div>
      <PageHeader
        title={property?.name || 'Property'}
        breadcrumb={`Properties / ${property?.city}`}
      />
      <p className="text-sm text-gray-500 -mt-4 mb-6">
        {property?.address}, {property?.city}, {property?.postal_code}
      </p>

      <Tabs.Root defaultValue="units">
        <Tabs.List className="flex gap-1 border-b border-gray-200 mb-6">
          {['units', 'stats'].map((tab) => (
            <Tabs.Trigger
              key={tab}
              value={tab}
              className="px-4 py-2 text-sm font-medium capitalize text-gray-500 data-[state=active]:text-primary-600 data-[state=active]:border-b-2 data-[state=active]:border-primary-600 -mb-px"
            >
              {tab}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="units">
          <DataTable data={units} columns={unitColumns} />
        </Tabs.Content>

        <Tabs.Content value="stats">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-base font-semibold mb-4">Occupancy</h3>
              {occupiedCount + vacantCount > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
                  No occupancy data
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-base font-semibold mb-4">Monthly Revenue</h3>
              {monthlyRevenue.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={monthlyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: any) => formatCurrency(v)} />
                    <Bar dataKey="amount" name="Revenue" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
                  No revenue data
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Total Units</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{property?.total_units ?? 0}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Occupied</p>
              <p className="text-xl font-bold text-green-600 mt-1">{occupiedCount}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Vacant</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{vacantCount}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Monthly Revenue</p>
              <p className="text-xl font-bold text-gray-900 mt-1">
                {formatCurrency(stats?.current_monthly_revenue ?? 0)}
              </p>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  )
}
