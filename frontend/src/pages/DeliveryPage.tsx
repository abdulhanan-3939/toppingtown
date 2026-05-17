import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Truck, User, MapPin, Clock, CheckCircle, X, Loader2 } from 'lucide-react';
import api from '../lib/api';
import type { Delivery, DeliveryStatus, User as StaffUser } from '../types';
import { toast } from 'sonner';

const STATUS_CONFIG: Record<DeliveryStatus, { label: string; badge: string }> = {
  PENDING:    { label: 'Pending',     badge: 'badge-orange' },
  ASSIGNED:   { label: 'Assigned',    badge: 'badge-blue' },
  PICKED_UP:  { label: 'Picked Up',   badge: 'badge-yellow' },
  ON_THE_WAY: { label: 'On The Way',  badge: 'badge-purple' },
  DELIVERED:  { label: 'Delivered',   badge: 'badge-green' },
  FAILED:     { label: 'Failed',      badge: 'badge-red' },
};

function AssignRiderModal({ delivery, riders, onClose }: { delivery: Delivery; riders: StaffUser[]; onClose: () => void }) {
  const [riderId, setRiderId] = useState('');
  const [loading, setLoading] = useState(false);
  const qc = useQueryClient();

  const assign = async () => {
    if (!riderId) { toast.error('Select a rider'); return; }
    setLoading(true);
    try {
      await api.patch(`/delivery/${delivery.id}/assign`, { riderId });
      toast.success('Rider assigned successfully');
      qc.invalidateQueries({ queryKey: ['deliveries'] });
      onClose();
    } catch { toast.error('Failed to assign rider'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="modal-content max-w-sm w-full" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-brand-navy">Assign Rider</h2>
            <button onClick={onClose} className="btn-icon"><X className="w-4 h-4" /></button>
          </div>
          <div className="mb-4 p-3 bg-blue-50 rounded-xl">
            <p className="text-sm font-semibold text-brand-navy">{(delivery.order as any)?.orderNumber}</p>
            <p className="text-xs text-gray-500 flex items-center gap-1 mt-1"><MapPin className="w-3 h-3" />{delivery.deliveryAddress}</p>
          </div>
          <label className="label">Select Rider</label>
          <select className="input mb-4" value={riderId} onChange={e => setRiderId(e.target.value)}>
            <option value="">Choose rider...</option>
            {riders.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <button onClick={assign} disabled={loading} className="btn-yellow w-full flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />} Assign Rider
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function DeliveryPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [assignTarget, setAssignTarget] = useState<Delivery | null>(null);
  const qc = useQueryClient();

  const { data: deliveries, isLoading } = useQuery({
    queryKey: ['deliveries', statusFilter],
    queryFn: () => api.get('/delivery', { params: { status: statusFilter || undefined } }).then(r => r.data.data as Delivery[]),
    refetchInterval: 15000,
  });

  const { data: riders } = useQuery({
    queryKey: ['riders'],
    queryFn: () => api.get('/delivery/riders').then(r => r.data.data as StaffUser[]),
  });

  const updateStatus = async (id: string, status: DeliveryStatus) => {
    try {
      await api.patch(`/delivery/${id}/status`, { status });
      toast.success(`Delivery marked as ${status}`);
      qc.invalidateQueries({ queryKey: ['deliveries'] });
    } catch { toast.error('Failed to update status'); }
  };

  const counts = {
    total: (deliveries || []).length,
    pending: (deliveries || []).filter(d => d.status === 'PENDING').length,
    active: (deliveries || []).filter(d => ['ASSIGNED','PICKED_UP','ON_THE_WAY'].includes(d.status)).length,
    delivered: (deliveries || []).filter(d => d.status === 'DELIVERED').length,
  };

  return (
    <div className="page-container space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Delivery Management</h1>
          <p className="text-gray-500 mt-0.5">Track and manage all delivery orders</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Today', value: counts.total, color: 'bg-blue-100', text: 'text-brand-blue' },
          { label: 'Pending',     value: counts.pending, color: 'bg-orange-100', text: 'text-orange-600' },
          { label: 'Active',      value: counts.active,  color: 'bg-yellow-100', text: 'text-yellow-700' },
          { label: 'Delivered',   value: counts.delivered, color: 'bg-green-100', text: 'text-green-700' },
        ].map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center`}>
              <Truck className={`w-5 h-5 ${s.text}`} />
            </div>
            <div><p className={`text-2xl font-black ${s.text}`}>{s.value}</p><p className="text-xs text-gray-500">{s.label}</p></div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['', 'PENDING', 'ASSIGNED', 'PICKED_UP', 'ON_THE_WAY', 'DELIVERED'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${statusFilter === s ? 'bg-brand-blue text-white' : 'bg-white border-2 border-gray-200 text-gray-600'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Deliveries grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {isLoading ? Array.from({length: 6}).map((_, i) => <div key={i} className="h-44 rounded-2xl bg-gray-100 animate-pulse" />) :
          (deliveries || []).map(del => {
            const cfg = STATUS_CONFIG[del.status];
            const order = del.order as any;
            return (
              <motion.div key={del.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="card p-5 border-l-4 border-brand-blue">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-black text-brand-navy">{order?.orderNumber || '—'}</p>
                    <p className="text-xs text-gray-500 font-medium">{order?.customer?.name || 'Walk-in'}</p>
                  </div>
                  <span className={cfg.badge}>{cfg.label}</span>
                </div>
                <div className="space-y-1.5 mb-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-600"><MapPin className="w-3.5 h-3.5 text-brand-blue flex-shrink-0" /><span className="truncate">{del.deliveryAddress}</span></div>
                  {del.rider && <div className="flex items-center gap-2 text-gray-600"><User className="w-3.5 h-3.5 text-green-600" /><span>{del.rider.name}</span></div>}
                  <div className="flex items-center gap-2 text-gray-600"><Clock className="w-3.5 h-3.5 text-orange-500" /><span>ETA: {del.estimatedMinutes} min</span></div>
                </div>
                <div className="flex gap-2">
                  {del.status === 'PENDING' && (
                    <button onClick={() => setAssignTarget(del)} className="btn-primary flex-1 py-2 text-xs flex items-center justify-center gap-1">
                      <Truck className="w-3.5 h-3.5" /> Assign Rider
                    </button>
                  )}
                  {del.status === 'ASSIGNED' && (
                    <button onClick={() => updateStatus(del.id, 'PICKED_UP')} className="btn-yellow flex-1 py-2 text-xs">Mark Picked Up</button>
                  )}
                  {del.status === 'PICKED_UP' && (
                    <button onClick={() => updateStatus(del.id, 'ON_THE_WAY')} className="btn-yellow flex-1 py-2 text-xs">On The Way</button>
                  )}
                  {del.status === 'ON_THE_WAY' && (
                    <button onClick={() => updateStatus(del.id, 'DELIVERED')} className="btn-primary flex-1 py-2 text-xs flex items-center justify-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Mark Delivered
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        {!isLoading && !deliveries?.length && (
          <div className="col-span-full text-center py-16 text-gray-400">
            <Truck className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No deliveries found</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {assignTarget && riders && (
          <AssignRiderModal delivery={assignTarget} riders={riders as any} onClose={() => setAssignTarget(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
