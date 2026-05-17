import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  TrendingUp, ShoppingBag, ChefHat, Truck, Users,
  AlertTriangle, ArrowUp, ArrowDown, Clock, RefreshCw
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import api from '../lib/api';
import type { DashboardStats } from '../types';
import { useEffect } from 'react';
import { getSocket } from '../lib/socket';
import { useQueryClient } from '@tanstack/react-query';

const COLORS = ['#1E3A8A', '#FBBF24', '#22C55E', '#F97316', '#8B5CF6'];

function StatCard({ icon: Icon, label, value, sub, color, iconBg }: any) {
  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="stat-card">
      <div className={`stat-icon ${iconBg}`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <div>
        <p className="text-gray-500 text-sm font-medium">{label}</p>
        <p className="text-2xl font-bold text-brand-navy">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const qc = useQueryClient();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<{ data: DashboardStats }>('/dashboard').then(r => r.data.data),
    refetchInterval: 30000,
  });

  useEffect(() => {
    const socket = getSocket();
    socket.on('order:created', () => qc.invalidateQueries({ queryKey: ['dashboard'] }));
    socket.on('order:updated', () => qc.invalidateQueries({ queryKey: ['dashboard'] }));
    return () => { socket.off('order:created'); socket.off('order:updated'); };
  }, [qc]);

  if (isLoading) return (
    <div className="page-container flex items-center justify-center h-64">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-brand-yellow/20 flex items-center justify-center animate-pulse">
          <ChefHat className="w-7 h-7 text-brand-blue" />
        </div>
        <p className="text-gray-500 font-medium">Loading dashboard...</p>
      </div>
    </div>
  );

  const stats = data;
  const fmt = (n: number) => `Rs.${n.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-gray-500 mt-0.5">Real-time overview of Topping Town operations</p>
        </div>
        <button onClick={() => refetch()} className="btn-outline flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard icon={TrendingUp}  label="Today's Revenue"  value={fmt(stats?.todaySales.revenue || 0)} sub={`${stats?.todaySales.orders || 0} orders`}  color="text-brand-blue" iconBg="bg-blue-100" />
        <StatCard icon={ShoppingBag} label="Active Orders"    value={stats?.activeOrders || 0}            sub="Across all types"                              color="text-orange-600" iconBg="bg-orange-100" />
        <StatCard icon={ChefHat}     label="Kitchen Queue"    value={stats?.kitchenQueue || 0}            sub="Pending/Preparing"                            color="text-yellow-600" iconBg="bg-yellow-100" />
        <StatCard icon={Truck}       label="Deliveries"       value={stats?.pendingDeliveries || 0}       sub="In progress"                                  color="text-green-600" iconBg="bg-green-100" />
        <StatCard icon={Users}       label="Total Customers"  value={stats?.totalCustomers || 0}          sub="Registered"                                   color="text-purple-600" iconBg="bg-purple-100" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales by hour */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-brand-navy">Sales by Hour</h3>
              <p className="text-xs text-gray-400">Today's revenue trend</p>
            </div>
            <span className="badge-blue">Today</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={stats?.salesByHour || []}>
              <defs>
                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hour" tickFormatter={h => `${h}:00`} tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={v => `${(v/1000).toFixed(1)}k`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v), 'Revenue']} labelFormatter={h => `${h}:00`} />
              <Area type="monotone" dataKey="revenue" stroke="#1E3A8A" strokeWidth={2} fill="url(#salesGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Payment breakdown */}
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="font-bold text-brand-navy">Payment Methods</h3>
            <p className="text-xs text-gray-400">Today's breakdown</p>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={stats?.paymentBreakdown || []} dataKey="_sum.amount" nameKey="method" cx="50%" cy="50%" outerRadius={70} label={({ method, percentage }) => `${method}: ${percentage}%`} labelLine={false}>
                {(stats?.paymentBreakdown || []).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => fmt(v)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-2 mt-2">
            {(stats?.paymentBreakdown || []).map((p, i) => (
              <div key={p.method} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-xs text-gray-600">{p.method}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top selling items */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-brand-navy">Top Selling Items</h3>
            <span className="badge-yellow">Today</span>
          </div>
          <div className="space-y-3">
            {(stats?.topItems || []).slice(0, 5).map((item, i) => (
              <div key={item.menuItemId} className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{ backgroundColor: i === 0 ? '#FBBF24' : '#EFF6FF', color: i === 0 ? '#0A1F44' : '#1E3A8A' }}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-brand-navy truncate">{item.menuItem?.name || 'Item'}</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full rounded-full bg-brand-blue" style={{ width: `${Math.min(100, ((item._sum.quantity || 0) / Math.max(...(stats?.topItems || []).map(x => x._sum.quantity || 0))) * 100)}%` }} />
                    </div>
                    <span className="text-xs text-gray-400 flex-shrink-0">{item._sum.quantity} sold</span>
                  </div>
                </div>
                <span className="text-sm font-bold text-brand-blue">{fmt(item._sum.totalPrice || 0)}</span>
              </div>
            ))}
            {!stats?.topItems?.length && <p className="text-gray-400 text-sm text-center py-4">No sales data today yet</p>}
          </div>
        </div>

        {/* Recent orders + Inventory alerts */}
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-brand-navy">Recent Orders</h3>
              <Clock className="w-4 h-4 text-gray-400" />
            </div>
            <div className="space-y-2">
              {(stats?.recentOrders || []).slice(0, 5).map((order) => (
                <div key={order.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-brand-navy">{order.orderNumber}</span>
                      <span className={`status-${order.status.toLowerCase()}`}>{order.status}</span>
                    </div>
                    <p className="text-xs text-gray-400">{order.type.replace('_',' ')} {order.table ? `· Table ${order.table.number}` : ''}</p>
                  </div>
                  <span className="font-bold text-brand-blue text-sm">{fmt(order.total)}</span>
                </div>
              ))}
              {!stats?.recentOrders?.length && <p className="text-gray-400 text-sm text-center py-4">No orders today</p>}
            </div>
          </div>

          {/* Inventory alerts */}
          {(stats?.inventoryAlerts || []).length > 0 && (
            <div className="card p-5 border-l-4 border-warning">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-5 h-5 text-warning" />
                <h3 className="font-bold text-brand-navy">Low Stock Alerts</h3>
              </div>
              <div className="space-y-2">
                {(stats?.inventoryAlerts || []).map(item => (
                  <div key={item.id} className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
                    <span className="text-sm font-medium text-brand-navy">{item.name}</span>
                    <span className="badge-red">{item.quantity} {item.unit} left</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
