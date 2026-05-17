import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { BarChart3, Calendar, TrendingUp, CreditCard, Package } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import api from '../lib/api';

const COLORS = ['#1E3A8A', '#FBBF24', '#22C55E', '#F97316', '#8B5CF6'];
const fmt = (n: number) => `Rs.${Number(n).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;

type Range = '7d' | '30d' | '90d' | '365d';
const RANGES: { value: Range; label: string }[] = [
  { value: '7d', label: '7 Days' }, { value: '30d', label: '30 Days' },
  { value: '90d', label: '3 Months' }, { value: '365d', label: '1 Year' },
];

function getDateRange(range: Range) {
  const to = new Date(); const from = new Date();
  const days = { '7d': 7, '30d': 30, '90d': 90, '365d': 365 };
  from.setDate(from.getDate() - days[range]);
  const groupBy = range === '7d' || range === '30d' ? 'day' : range === '90d' ? 'week' : 'month';
  return { from: from.toISOString().split('T')[0], to: to.toISOString().split('T')[0], groupBy };
}

export default function ReportsPage() {
  const [range, setRange] = useState<Range>('30d');
  const { from, to, groupBy } = getDateRange(range);

  const { data: salesData, isLoading: salesLoading } = useQuery({
    queryKey: ['report-sales', range],
    queryFn: () => api.get('/reports/sales', { params: { from, to, groupBy } }).then(r => r.data.data),
  });

  const { data: productData } = useQuery({
    queryKey: ['report-products', range],
    queryFn: () => api.get('/reports/products', { params: { from, to } }).then(r => r.data.data),
  });

  const { data: paymentData } = useQuery({
    queryKey: ['report-payments', range],
    queryFn: () => api.get('/reports/payments', { params: { from, to } }).then(r => r.data.data),
  });

  const summary = salesData?.summary;

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="text-gray-500 mt-0.5">Sales, product, and payment insights</p>
        </div>
        <div className="flex gap-2">
          {RANGES.map(r => (
            <button key={r.value} onClick={() => setRange(r.value)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${range === r.value ? 'bg-brand-blue text-white' : 'bg-white border-2 border-gray-200 text-gray-600 hover:border-brand-blue'}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', value: fmt(summary?.totalRevenue || 0), icon: TrendingUp, color: 'text-brand-blue', bg: 'bg-blue-100' },
          { label: 'Total Orders', value: (summary?.totalOrders || 0).toLocaleString(), icon: BarChart3, color: 'text-green-600', bg: 'bg-green-100' },
          { label: 'Avg Order Value', value: fmt(summary?.avgOrderValue || 0), icon: CreditCard, color: 'text-yellow-600', bg: 'bg-yellow-100' },
          { label: 'Cancelled', value: (summary?.cancelledOrders || 0).toLocaleString(), icon: Package, color: 'text-danger', bg: 'bg-red-100' },
        ].map(s => (
          <motion.div key={s.label} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="stat-card">
            <div className={`stat-icon ${s.bg}`}><s.icon className={`w-6 h-6 ${s.color}`} /></div>
            <div><p className="text-gray-500 text-sm">{s.label}</p><p className="text-2xl font-black text-brand-navy">{s.value}</p></div>
          </motion.div>
        ))}
      </div>

      {/* Sales trend chart */}
      <div className="card p-6">
        <h3 className="font-bold text-brand-navy mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-brand-blue" /> Revenue Trend</h3>
        {salesLoading ? <div className="h-64 bg-gray-50 rounded-xl animate-pulse" /> : (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={salesData?.salesData || []}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="period" tickFormatter={v => new Date(v).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })} tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={v => `${(v/1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v), 'Revenue']} labelFormatter={v => new Date(v).toLocaleDateString('en-PK')} />
              <Area type="monotone" dataKey="revenue" stroke="#1E3A8A" strokeWidth={2.5} fill="url(#areaGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bottom charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top products */}
        <div className="card p-6">
          <h3 className="font-bold text-brand-navy mb-4">Top Products by Revenue</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={(productData || []).slice(0, 8)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tickFormatter={v => `${(v/1000).toFixed(0)}k`} tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="menuItem.name" width={120} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Bar dataKey="_sum.totalPrice" fill="#1E3A8A" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Payment methods */}
        <div className="card p-6">
          <h3 className="font-bold text-brand-navy mb-4">Payment Methods</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={paymentData || []} dataKey="_sum.amount" nameKey="method" cx="50%" cy="50%" outerRadius={80} label={({ method, percentage }) => `${method} ${percentage}%`}>
                {(paymentData || []).map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => fmt(v)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {(paymentData || []).map((p: any, i: number) => (
              <div key={p.method} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-gray-600">{p.method}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-brand-navy">{fmt(p._sum?.amount || 0)}</span>
                  <span className="text-gray-400 text-xs ml-1">({p._count} orders)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
