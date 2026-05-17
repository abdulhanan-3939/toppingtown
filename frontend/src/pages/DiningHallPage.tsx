import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Grid, List, RefreshCw, X, ArrowRight } from 'lucide-react';
import api from '../lib/api';
import type { RestaurantTable, TableStatus } from '../types';
import { getSocket } from '../lib/socket';
import { toast } from 'sonner';

const STATUS_CONFIG: Record<TableStatus, { label: string; color: string; bg: string; border: string }> = {
  AVAILABLE:  { label: 'Available',  color: 'text-green-700',  bg: 'bg-green-50',  border: 'border-green-400' },
  OCCUPIED:   { label: 'Occupied',   color: 'text-red-700',    bg: 'bg-red-50',    border: 'border-red-400' },
  RESERVED:   { label: 'Reserved',   color: 'text-yellow-700', bg: 'bg-yellow-50', border: 'border-yellow-400' },
  CLEANING:   { label: 'Cleaning',   color: 'text-blue-700',   bg: 'bg-blue-50',   border: 'border-blue-300' },
};

function TableCard({ table, onSelect }: { table: RestaurantTable; onSelect: (t: RestaurantTable) => void }) {
  const cfg = STATUS_CONFIG[table.status];
  const activeOrder = table.orders?.[0];
  return (
    <motion.div layout whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(table)}
      className={`table-card ${table.status.toLowerCase()} relative cursor-pointer`}>
      {/* Table number badge */}
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg mb-2 ${cfg.bg} ${cfg.border} border-2`}>
        <span className={cfg.color}>{table.number}</span>
      </div>
      <p className="font-bold text-brand-navy text-sm">{table.name}</p>
      <p className="text-xs text-gray-400">{table.capacity} seats · {table.section}</p>
      <div className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.color}`}>
        <div className={`w-1.5 h-1.5 rounded-full ${table.status === 'AVAILABLE' ? 'bg-green-500' : table.status === 'OCCUPIED' ? 'bg-red-500' : table.status === 'RESERVED' ? 'bg-yellow-500' : 'bg-blue-400'}`} />
        {cfg.label}
      </div>
      {activeOrder && (
        <p className="text-xs text-gray-500 mt-1 truncate">{activeOrder.orderNumber}</p>
      )}
    </motion.div>
  );
}

function TableDetailModal({ table, onClose }: { table: RestaurantTable; onClose: () => void }) {
  const [newStatus, setNewStatus] = useState<TableStatus>(table.status);
  const qc = useQueryClient();

  const updateStatus = async () => {
    try {
      await api.patch(`/tables/${table.id}/status`, { status: newStatus });
      toast.success(`Table ${table.number} status updated`);
      qc.invalidateQueries({ queryKey: ['tables'] });
      onClose();
    } catch { toast.error('Failed to update table status'); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="modal-content max-w-sm w-full" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-brand-navy">{table.name}</h2>
            <button onClick={onClose} className="btn-icon"><X className="w-4 h-4" /></button>
          </div>
          <div className="space-y-3 mb-4">
            <div className="flex justify-between text-sm"><span className="text-gray-500">Section</span><span className="font-medium">{table.section}</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Capacity</span><span className="font-medium">{table.capacity} guests</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Current Status</span>
              <span className={`badge ${STATUS_CONFIG[table.status].bg} ${STATUS_CONFIG[table.status].color}`}>{STATUS_CONFIG[table.status].label}</span>
            </div>
          </div>
          <label className="label">Update Status</label>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {(Object.keys(STATUS_CONFIG) as TableStatus[]).map(s => (
              <button key={s} onClick={() => setNewStatus(s)}
                className={`py-2 px-3 rounded-xl text-sm font-semibold transition-all ${newStatus === s ? 'ring-2 ring-brand-blue ' + STATUS_CONFIG[s].bg + ' ' + STATUS_CONFIG[s].color : 'bg-gray-50 text-gray-600'}`}>
                {STATUS_CONFIG[s].label}
              </button>
            ))}
          </div>
          <button onClick={updateStatus} className="btn-primary w-full">Update Table</button>
        </div>
      </motion.div>
    </div>
  );
}

export default function DiningHallPage() {
  const [selectedTable, setSelectedTable] = useState<RestaurantTable | null>(null);
  const [sectionFilter, setSectionFilter] = useState('All');
  const qc = useQueryClient();

  const { data: tables, isLoading, refetch } = useQuery({
    queryKey: ['tables'],
    queryFn: () => api.get('/tables').then(r => r.data.data as RestaurantTable[]),
    refetchInterval: 15000,
  });

  useEffect(() => {
    const socket = getSocket();
    socket.on('table:updated', () => qc.invalidateQueries({ queryKey: ['tables'] }));
    socket.on('order:created', () => qc.invalidateQueries({ queryKey: ['tables'] }));
    return () => { socket.off('table:updated'); socket.off('order:created'); };
  }, [qc]);

  const sections = ['All', ...new Set((tables || []).map(t => t.section))];
  const filtered = (tables || []).filter(t => sectionFilter === 'All' || t.section === sectionFilter);

  const counts = {
    available: (tables || []).filter(t => t.status === 'AVAILABLE').length,
    occupied:  (tables || []).filter(t => t.status === 'OCCUPIED').length,
    reserved:  (tables || []).filter(t => t.status === 'RESERVED').length,
  };

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Dining Hall</h1>
          <p className="text-gray-500 mt-0.5">Interactive table map and management</p>
        </div>
        <button onClick={() => refetch()} className="btn-outline flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 flex items-center gap-3 border-l-4 border-green-400">
          <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center"><div className="w-3 h-3 rounded-full bg-green-500" /></div>
          <div><p className="text-2xl font-black text-brand-navy">{counts.available}</p><p className="text-xs text-gray-500">Available</p></div>
        </div>
        <div className="card p-4 flex items-center gap-3 border-l-4 border-red-400">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center"><Users className="w-5 h-5 text-red-500" /></div>
          <div><p className="text-2xl font-black text-brand-navy">{counts.occupied}</p><p className="text-xs text-gray-500">Occupied</p></div>
        </div>
        <div className="card p-4 flex items-center gap-3 border-l-4 border-yellow-400">
          <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center"><div className="w-3 h-3 rounded-full bg-yellow-500" /></div>
          <div><p className="text-2xl font-black text-brand-navy">{counts.reserved}</p><p className="text-xs text-gray-500">Reserved</p></div>
        </div>
      </div>

      {/* Section filter */}
      <div className="flex gap-2 flex-wrap">
        {sections.map(s => (
          <button key={s} onClick={() => setSectionFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${sectionFilter === s ? 'bg-brand-blue text-white' : 'bg-white border-2 border-gray-200 text-gray-600 hover:border-brand-blue'}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Table grid */}
      {isLoading ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-36 rounded-2xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          <AnimatePresence>
            {filtered.map(table => (
              <TableCard key={table.id} table={table} onSelect={setSelectedTable} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap">
        {Object.entries(STATUS_CONFIG).map(([s, cfg]) => (
          <div key={s} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded-full border-2 ${cfg.border} ${cfg.bg}`} />
            <span className="text-xs text-gray-500">{cfg.label}</span>
          </div>
        ))}
      </div>

      {/* Table detail modal */}
      <AnimatePresence>
        {selectedTable && (
          <TableDetailModal table={selectedTable} onClose={() => setSelectedTable(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
