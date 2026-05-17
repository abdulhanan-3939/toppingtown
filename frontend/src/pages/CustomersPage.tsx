import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Search, Plus, Phone, Mail, Star, X, Loader2 } from 'lucide-react';
import api from '../lib/api';
import type { Customer } from '../types';
import { toast } from 'sonner';

const TIER_CONFIG = {
  BRONZE:   { color: 'text-amber-700',  bg: 'bg-amber-100',  emoji: '🥉' },
  SILVER:   { color: 'text-gray-600',   bg: 'bg-gray-100',   emoji: '🥈' },
  GOLD:     { color: 'text-yellow-700', bg: 'bg-yellow-100', emoji: '🥇' },
  PLATINUM: { color: 'text-purple-700', bg: 'bg-purple-100', emoji: '💎' },
};

function AddCustomerModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      await api.post('/customers', form);
      toast.success('Customer added successfully');
      qc.invalidateQueries({ queryKey: ['customers'] });
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add customer');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="modal-content max-w-md w-full" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-brand-navy">Add Customer</h2>
            <button onClick={onClose} className="btn-icon"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="Ahmed Raza" /></div>
            <div><label className="label">Phone *</label><input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} required placeholder="03001234567" /></div>
            <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="ahmed@example.com" /></div>
            <div><label className="label">Address</label><textarea className="input resize-none" rows={2} value={form.address} onChange={e => set('address', e.target.value)} placeholder="Home/office address" /></div>
            <button type="submit" disabled={loading} className="btn-yellow w-full flex items-center justify-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add Customer
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', search],
    queryFn: () => api.get('/customers', { params: { search: search || undefined, limit: 50 } }).then(r => r.data),
  });

  const customers: Customer[] = data?.data || [];

  return (
    <div className="page-container space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="text-gray-500 mt-0.5">{data?.meta?.total || 0} registered customers</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-yellow flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or phone..." className="input pl-10" />
      </div>

      {/* Customers grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {isLoading ? Array.from({length: 8}).map((_, i) => <div key={i} className="h-40 rounded-2xl bg-gray-100 animate-pulse" />) :
          customers.map(c => {
            const tier = c.loyaltyAccount?.tier as keyof typeof TIER_CONFIG | undefined;
            const tierCfg = tier ? TIER_CONFIG[tier] : null;
            return (
              <motion.div key={c.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="card-hover p-5 cursor-pointer" onClick={() => setSelected(c)}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-blue to-blue-400 flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-black text-lg">{c.name.charAt(0)}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-brand-navy truncate">{c.name}</p>
                    {tierCfg && (
                      <span className={`badge text-xs ${tierCfg.bg} ${tierCfg.color}`}>{tierCfg.emoji} {tier}</span>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center gap-2 text-gray-500"><Phone className="w-3.5 h-3.5" /><span>{c.phone}</span></div>
                  {c.email && <div className="flex items-center gap-2 text-gray-500"><Mail className="w-3.5 h-3.5" /><span className="truncate">{c.email}</span></div>}
                  {c.loyaltyAccount && (
                    <div className="flex items-center gap-2 text-brand-yellow"><Star className="w-3.5 h-3.5 fill-current" /><span className="font-bold">{c.loyaltyAccount.totalPoints} pts</span></div>
                  )}
                </div>
              </motion.div>
            );
          })}
      </div>
      {!isLoading && !customers.length && (
        <div className="text-center py-16 text-gray-400">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No customers found</p>
        </div>
      )}

      <AnimatePresence>
        {showAdd && <AddCustomerModal onClose={() => setShowAdd(false)} />}
      </AnimatePresence>
    </div>
  );
}
