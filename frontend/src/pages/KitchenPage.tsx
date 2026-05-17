import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ChefHat, Clock, Bell, RefreshCw, Volume2 } from 'lucide-react';
import api from '../lib/api';
import type { Order, OrderStatus } from '../types';
import { getSocket } from '../lib/socket';
import { toast } from 'sonner';

const COLUMNS: { status: OrderStatus; label: string; color: string; bg: string; border: string }[] = [
  { status: 'PENDING',   label: 'New Orders',  color: 'text-orange-700', bg: 'bg-orange-50',  border: 'border-orange-400' },
  { status: 'PREPARING', label: 'Preparing',   color: 'text-yellow-700', bg: 'bg-yellow-50',  border: 'border-yellow-400' },
  { status: 'READY',     label: 'Ready',       color: 'text-green-700',  bg: 'bg-green-50',   border: 'border-green-400' },
  { status: 'SERVED',    label: 'Served',      color: 'text-blue-700',   bg: 'bg-blue-50',    border: 'border-blue-300' },
];

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: 'PREPARING', PREPARING: 'READY', READY: 'SERVED',
};

const TYPE_EMOJI: Record<string, string> = { DINE_IN: '🍽️', TAKEAWAY: '🛍️', DELIVERY: '🛵' };

function OrderTimer({ createdAt }: { createdAt: string }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = new Date(createdAt).getTime();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(t);
  }, [createdAt]);
  const mins = Math.floor(elapsed / 60), secs = elapsed % 60;
  const isLate = elapsed > 900;
  return (
    <span className={`flex items-center gap-1 text-xs font-bold ${isLate ? 'text-danger' : 'text-gray-500'}`}>
      <Clock className="w-3 h-3" /> {mins}:{String(secs).padStart(2, '0')}
    </span>
  );
}

function KDSCard({ order, onMove }: { order: Order; onMove: (id: string, status: OrderStatus) => void }) {
  const next = NEXT_STATUS[order.status];
  const typeColors: Record<string, string> = { DINE_IN: 'border-blue-400', TAKEAWAY: 'border-yellow-400', DELIVERY: 'border-green-400' };

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      className={`kds-card ${typeColors[order.type] || 'border-gray-300'}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="font-black text-brand-navy text-sm">{order.orderNumber}</span>
          <span className="ml-2 text-sm">{TYPE_EMOJI[order.type]}</span>
          {order.table && <span className="ml-1 text-xs text-gray-500">· {order.table.name}</span>}
        </div>
        <OrderTimer createdAt={order.createdAt} />
      </div>

      {/* Items */}
      <div className="space-y-1 mb-3">
        {order.items.map(item => (
          <div key={item.id} className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-brand-blue text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
              {item.quantity}
            </span>
            <span className="text-sm text-brand-navy font-medium truncate">{item.menuItem.name}</span>
          </div>
        ))}
      </div>
      {order.notes && <p className="text-xs text-gray-500 italic mb-2 p-2 bg-yellow-50 rounded-lg">📝 {order.notes}</p>}

      {/* Action */}
      {next && (
        <button onClick={() => onMove(order.id, next)}
          className={`w-full py-2 rounded-xl text-sm font-bold transition-all ${next === 'PREPARING' ? 'bg-yellow-400 text-yellow-900 hover:bg-yellow-500' : next === 'READY' ? 'bg-green-500 text-white hover:bg-green-600' : 'bg-blue-500 text-white hover:bg-blue-600'}`}>
          Mark {next.charAt(0) + next.slice(1).toLowerCase()} →
        </button>
      )}
    </motion.div>
  );
}

export default function KitchenPage() {
  const qc = useQueryClient();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioCtx = useRef<AudioContext | null>(null);

  const { data: orders, refetch } = useQuery({
    queryKey: ['kitchen-orders'],
    queryFn: () => api.get('/orders/kitchen').then(r => r.data.data as Order[]),
    refetchInterval: 10000,
  });

  const playAlert = () => {
    if (!soundEnabled) return;
    try {
      if (!audioCtx.current) audioCtx.current = new AudioContext();
      const ctx = audioCtx.current;
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(); osc.stop(ctx.currentTime + 0.4);
    } catch {}
  };

  useEffect(() => {
    const socket = getSocket();
    socket.on('order:created', (order: Order) => {
      qc.invalidateQueries({ queryKey: ['kitchen-orders'] });
      playAlert();
      toast.info(`New order: ${order.orderNumber}`, { icon: '🍕' });
    });
    socket.on('order:updated', () => qc.invalidateQueries({ queryKey: ['kitchen-orders'] }));
    return () => { socket.off('order:created'); socket.off('order:updated'); };
  }, [qc, soundEnabled]);

  const moveOrder = async (id: string, status: OrderStatus) => {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      qc.invalidateQueries({ queryKey: ['kitchen-orders'] });
      toast.success(`Order moved to ${status}`);
    } catch { toast.error('Failed to update order status'); }
  };

  const getColumnOrders = (status: OrderStatus) => (orders || []).filter(o => o.status === status);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* KDS Header */}
      <div className="bg-brand-navy px-6 py-3 flex items-center gap-4 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-yellow flex items-center justify-center">
            <ChefHat className="w-5 h-5 text-brand-navy" />
          </div>
          <span className="text-white font-black text-lg">Kitchen Display</span>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <button onClick={() => setSoundEnabled(s => !s)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${soundEnabled ? 'bg-brand-yellow text-brand-navy' : 'bg-white/10 text-white'}`}>
            <Volume2 className="w-4 h-4" /> {soundEnabled ? 'Sound On' : 'Sound Off'}
          </button>
          <button onClick={() => refetch()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20 transition-all">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Kanban columns */}
      <div className="flex-1 overflow-auto p-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 min-h-full">
          {COLUMNS.map(col => {
            const colOrders = getColumnOrders(col.status);
            return (
              <div key={col.status} className={`kds-column ${col.border}`} style={{ background: col.bg.replace('bg-', '') }}>
                {/* Column header */}
                <div className={`flex items-center justify-between px-2 pb-2 border-b-2 ${col.border}`}>
                  <div>
                    <p className={`font-black text-sm ${col.color}`}>{col.label}</p>
                    <p className="text-xs text-gray-400">{colOrders.length} order{colOrders.length !== 1 ? 's' : ''}</p>
                  </div>
                  {col.status === 'PENDING' && colOrders.length > 0 && (
                    <div className="w-6 h-6 rounded-full bg-danger flex items-center justify-center animate-pulse">
                      <Bell className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>

                {/* Order cards */}
                <div className="flex-1 space-y-3 overflow-y-auto">
                  <AnimatePresence>
                    {colOrders.map(order => (
                      <KDSCard key={order.id} order={order} onMove={moveOrder} />
                    ))}
                  </AnimatePresence>
                  {colOrders.length === 0 && (
                    <div className="text-center py-8 text-gray-400">
                      <p className="text-2xl mb-1">✅</p>
                      <p className="text-xs">All clear!</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
