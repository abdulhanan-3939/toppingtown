import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Package, Plus, AlertTriangle, Search, X, Loader2, TrendingDown, Truck } from 'lucide-react';
import api from '../lib/api';
import type { InventoryItem, Supplier } from '../types';
import { toast } from 'sonner';

function AddItemModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', unit: 'kg', quantity: 0, minStock: 0, costPerUnit: 0 });
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      await api.post('/inventory', form);
      toast.success('Item added to inventory');
      qc.invalidateQueries({ queryKey: ['inventory'] });
      onClose();
    } catch { toast.error('Failed to add item'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="modal-content max-w-md w-full" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-brand-navy">Add Inventory Item</h2>
            <button onClick={onClose} className="btn-icon"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div><label className="label">Item Name</label><input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="e.g. Mozzarella Cheese" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Unit</label>
                <select className="input" value={form.unit} onChange={e => set('unit', e.target.value)}>
                  {['kg','g','L','ml','pcs','bags','boxes'].map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div><label className="label">Current Qty</label><input type="number" className="input" value={form.quantity} onChange={e => set('quantity', parseFloat(e.target.value))} min={0} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Min Stock</label><input type="number" className="input" value={form.minStock} onChange={e => set('minStock', parseFloat(e.target.value))} min={0} /></div>
              <div><label className="label">Cost / Unit (Rs.)</label><input type="number" className="input" value={form.costPerUnit} onChange={e => set('costPerUnit', parseFloat(e.target.value))} min={0} /></div>
            </div>
            <button type="submit" disabled={loading} className="btn-yellow w-full flex items-center justify-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add Item
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default function InventoryPage() {
  const [search, setSearch] = useState('');
  const [showLowOnly, setShowLowOnly] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const qc = useQueryClient();

  const { data: items, isLoading } = useQuery({
    queryKey: ['inventory', search, showLowOnly],
    queryFn: () => api.get('/inventory', { params: { search: search || undefined, lowStock: showLowOnly || undefined } }).then(r => r.data.data as InventoryItem[]),
  });

  const { data: suppliers } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.get('/inventory/suppliers').then(r => r.data.data as Supplier[]),
  });

  const lowCount = (items || []).filter(i => i.isLowStock).length;

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="text-gray-500 mt-0.5">Track ingredients and stock levels</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-yellow flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Item
        </button>
      </div>

      {/* Alert banner */}
      {lowCount > 0 && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 p-4 rounded-2xl bg-warning/10 border-2 border-warning/30">
          <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />
          <p className="text-warning font-semibold text-sm">{lowCount} item{lowCount > 1 ? 's' : ''} running low on stock</p>
          <button onClick={() => setShowLowOnly(true)} className="ml-auto text-sm font-bold text-warning underline">View all</button>
        </motion.div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items..." className="input pl-10 py-2.5" />
        </div>
        <button onClick={() => setShowLowOnly(s => !s)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${showLowOnly ? 'bg-warning text-white' : 'bg-white border-2 border-gray-200 text-gray-600'}`}>
          <TrendingDown className="w-4 h-4" /> Low Stock
        </button>
      </div>

      {/* Inventory table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {['Item Name', 'Unit', 'In Stock', 'Min Stock', 'Status', 'Cost/Unit', 'Supplier', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {isLoading ? Array.from({ length: 8 }).map((_, i) => (
              <tr key={i}><td colSpan={8}><div className="h-12 bg-gray-50 animate-pulse m-2 rounded-lg" /></td></tr>
            )) : (items || []).map(item => (
              <motion.tr key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className={`hover:bg-gray-50 transition-colors ${item.isLowStock ? 'bg-red-50/50' : ''}`}>
                <td className="px-4 py-3 font-semibold text-brand-navy">{item.name}</td>
                <td className="px-4 py-3 text-gray-500">{item.unit}</td>
                <td className="px-4 py-3">
                  <span className={`font-bold ${item.isLowStock ? 'text-danger' : 'text-brand-navy'}`}>{item.quantity}</span>
                </td>
                <td className="px-4 py-3 text-gray-500">{item.minStock}</td>
                <td className="px-4 py-3">
                  {item.isLowStock
                    ? <span className="badge-red flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Low Stock</span>
                    : <span className="badge-green">In Stock</span>
                  }
                </td>
                <td className="px-4 py-3 font-medium text-brand-blue">Rs.{item.costPerUnit.toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{item.supplier?.name || '—'}</td>
                <td className="px-4 py-3">
                  <button className="text-xs text-brand-blue font-semibold hover:underline">Edit</button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        {!isLoading && !items?.length && (
          <div className="text-center py-16 text-gray-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No inventory items found</p>
          </div>
        )}
      </div>

      {/* Suppliers section */}
      <div>
        <h2 className="text-lg font-bold text-brand-navy mb-3 flex items-center gap-2"><Truck className="w-5 h-5" /> Suppliers</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(suppliers || []).map(s => (
            <div key={s.id} className="card p-4">
              <p className="font-bold text-brand-navy">{s.name}</p>
              {s.contactName && <p className="text-sm text-gray-500">{s.contactName}</p>}
              {s.phone && <p className="text-xs text-brand-blue mt-1">{s.phone}</p>}
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {showAdd && <AddItemModal onClose={() => setShowAdd(false)} />}
      </AnimatePresence>
    </div>
  );
}
