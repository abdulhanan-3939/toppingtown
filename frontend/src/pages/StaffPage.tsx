import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { UserCog, Plus, X, Loader2, CheckCircle, Clock, Shield } from 'lucide-react';
import api from '../lib/api';
import type { User } from '../types';
import { toast } from 'sonner';

const ROLE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  SUPER_ADMIN:    { label: 'Super Admin',  color: 'text-purple-700', bg: 'bg-purple-100' },
  MANAGER:        { label: 'Manager',      color: 'text-blue-700',   bg: 'bg-blue-100' },
  CASHIER:        { label: 'Cashier',      color: 'text-green-700',  bg: 'bg-green-100' },
  WAITER:         { label: 'Waiter',       color: 'text-yellow-700', bg: 'bg-yellow-100' },
  CHEF:           { label: 'Chef',         color: 'text-orange-700', bg: 'bg-orange-100' },
  DELIVERY_RIDER: { label: 'Rider',        color: 'text-teal-700',   bg: 'bg-teal-100' },
};

function AddStaffModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', email: '', password: 'Password123!', role: 'CASHIER', phone: '' });
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      await api.post('/staff', form);
      toast.success('Staff member added');
      qc.invalidateQueries({ queryKey: ['staff'] });
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add staff');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="modal-content max-w-md w-full" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-brand-navy">Add Staff Member</h2>
            <button onClick={onClose} className="btn-icon"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={e => set('name', e.target.value)} required /></div>
            <div><label className="label">Email *</label><input type="email" className="input" value={form.email} onChange={e => set('email', e.target.value)} required /></div>
            <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
            <div><label className="label">Role *</label>
              <select className="input" value={form.role} onChange={e => set('role', e.target.value)}>
                {Object.entries(ROLE_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div><label className="label">Password</label><input type="password" className="input" value={form.password} onChange={e => set('password', e.target.value)} required /></div>
            <button type="submit" disabled={loading} className="btn-yellow w-full flex items-center justify-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add Staff
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

function AttendancePanel() {
  const { data } = useQuery({
    queryKey: ['attendance-today'],
    queryFn: () => api.get('/staff/attendance', { params: { date: new Date().toISOString().split('T')[0] } }).then(r => r.data.data),
  });
  const qc = useQueryClient();

  const checkIn = async () => {
    try { await api.post('/staff/attendance/checkin'); toast.success('Checked in!'); qc.invalidateQueries({ queryKey: ['attendance-today'] }); }
    catch { toast.error('Failed to check in'); }
  };
  const checkOut = async () => {
    try { await api.post('/staff/attendance/checkout'); toast.success('Checked out!'); qc.invalidateQueries({ queryKey: ['attendance-today'] }); }
    catch { toast.error('Failed to check out'); }
  };

  return (
    <div className="card p-5">
      <h3 className="font-bold text-brand-navy mb-4 flex items-center gap-2"><Clock className="w-5 h-5" /> Today's Attendance</h3>
      <div className="flex gap-3 mb-4">
        <button onClick={checkIn} className="btn-primary flex-1 flex items-center justify-center gap-2 py-2.5">
          <CheckCircle className="w-4 h-4" /> Check In
        </button>
        <button onClick={checkOut} className="btn-outline flex-1 flex items-center justify-center gap-2 py-2.5">
          <Clock className="w-4 h-4" /> Check Out
        </button>
      </div>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {(data || []).map((rec: any) => (
          <div key={rec.id} className="flex items-center justify-between py-2 border-b border-gray-100">
            <div>
              <p className="text-sm font-semibold text-brand-navy">{rec.user?.name}</p>
              <p className="text-xs text-gray-400">{rec.checkIn ? new Date(rec.checkIn).toLocaleTimeString() : '—'} → {rec.checkOut ? new Date(rec.checkOut).toLocaleTimeString() : 'Active'}</p>
            </div>
            <span className={`badge ${rec.status === 'PRESENT' ? 'badge-green' : 'badge-red'}`}>{rec.status}</span>
          </div>
        ))}
        {!data?.length && <p className="text-gray-400 text-sm text-center py-4">No attendance records today</p>}
      </div>
    </div>
  );
}

export default function StaffPage() {
  const [showAdd, setShowAdd] = useState(false);
  const [roleFilter, setRoleFilter] = useState('');

  const { data: staff, isLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: () => api.get('/staff').then(r => r.data.data as User[]),
  });

  const filtered = (staff || []).filter(s => !roleFilter || s.role === roleFilter);

  return (
    <div className="page-container space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Staff Management</h1>
          <p className="text-gray-500 mt-0.5">{staff?.length || 0} team members</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-yellow flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Staff
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Staff list */}
        <div className="lg:col-span-2 space-y-4">
          {/* Role filter */}
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setRoleFilter('')} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${!roleFilter ? 'bg-brand-blue text-white' : 'bg-white border-2 border-gray-200 text-gray-600'}`}>All</button>
            {Object.entries(ROLE_CONFIG).map(([k, v]) => (
              <button key={k} onClick={() => setRoleFilter(k)} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${roleFilter === k ? 'bg-brand-blue text-white' : 'bg-white border-2 border-gray-200 text-gray-600'}`}>{v.label}</button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {isLoading ? Array.from({length: 6}).map((_, i) => <div key={i} className="h-32 rounded-2xl bg-gray-100 animate-pulse" />) :
              filtered.map(member => {
                const roleCfg = ROLE_CONFIG[member.role] || ROLE_CONFIG.CASHIER;
                return (
                  <motion.div key={member.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-white text-lg flex-shrink-0"
                        style={{ background: 'linear-gradient(135deg, #1E3A8A, #3B82F6)' }}>
                        {member.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-brand-navy truncate">{member.name}</p>
                        <span className={`badge text-xs ${roleCfg.bg} ${roleCfg.color}`}><Shield className="w-3 h-3" />{roleCfg.label}</span>
                      </div>
                      <div className={`w-2.5 h-2.5 rounded-full ml-auto flex-shrink-0 ${member.isActive ? 'bg-success' : 'bg-gray-300'}`} />
                    </div>
                    <p className="text-xs text-gray-500 truncate">{member.email}</p>
                    {member.phone && <p className="text-xs text-gray-400">{member.phone}</p>}
                  </motion.div>
                );
              })}
          </div>
          {!isLoading && !filtered.length && (
            <div className="text-center py-12 text-gray-400">
              <UserCog className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No staff found</p>
            </div>
          )}
        </div>

        {/* Attendance panel */}
        <AttendancePanel />
      </div>

      <AnimatePresence>
        {showAdd && <AddStaffModal onClose={() => setShowAdd(false)} />}
      </AnimatePresence>
    </div>
  );
}
