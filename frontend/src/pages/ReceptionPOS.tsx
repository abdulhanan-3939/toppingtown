import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ShoppingCart, Plus, Minus, Trash2, X, User, Tag,
  CreditCard, Printer, ChevronRight, Loader2, Phone
} from 'lucide-react';
import api from '../lib/api';
import { useCartStore } from '../store/cart.store';
import type { MenuItem, MenuCategory, Customer, OrderType } from '../types';
import { toast } from 'sonner';

const ORDER_TYPES: { value: OrderType; label: string; emoji: string }[] = [
  { value: 'TAKEAWAY',  label: 'Takeaway',  emoji: '🛍️' },
  { value: 'DELIVERY',  label: 'Delivery',  emoji: '🛵' },
  { value: 'DINE_IN',   label: 'Dine-In',   emoji: '🍽️' },
];

function MenuItem({ item, onAdd }: { item: MenuItem; onAdd: () => void }) {
  const cartItems = useCartStore(s => s.items);
  const inCart = cartItems.find(i => i.menuItem.id === item.id);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`menu-item-card ${inCart ? 'in-cart' : ''}`}
      onClick={onAdd}
    >
      <div className="w-full h-24 rounded-xl bg-gradient-to-br from-blue-50 to-yellow-50 flex items-center justify-center text-4xl overflow-hidden relative">
        {item.image
          ? <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded-xl" />
          : <span>🍕</span>
        }
        {inCart && (
          <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-brand-yellow flex items-center justify-center">
            <span className="text-brand-navy text-xs font-bold">{inCart.quantity}</span>
          </div>
        )}
      </div>
      <div>
        <p className="text-xs font-bold text-brand-navy leading-tight line-clamp-2">{item.name}</p>
        <p className="text-brand-blue font-black text-sm mt-0.5">Rs.{item.price.toLocaleString()}</p>
      </div>
    </motion.div>
  );
}

function CartSidebar({ onCheckout }: { onCheckout: () => void }) {
  const { items, removeItem, updateQuantity, subtotal, discountAmount, tax, total, itemCount } = useCartStore();
  const fmt = (n: number) => `Rs.${n.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-brand-blue" />
          <span className="font-bold text-brand-navy">Order Cart</span>
          {itemCount() > 0 && <span className="badge-blue">{itemCount()}</span>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <AnimatePresence>
          {items.map((cartItem) => (
            <motion.div key={cartItem.menuItem.id} layout initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-blue-50 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-brand-navy truncate">{cartItem.menuItem.name}</p>
                <p className="text-xs text-brand-blue font-bold">{fmt(cartItem.menuItem.price * cartItem.quantity)}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.quantity - 1)}
                  className="w-7 h-7 rounded-lg bg-white border-2 border-gray-200 flex items-center justify-center hover:border-brand-blue transition-colors">
                  <Minus className="w-3 h-3 text-brand-navy" />
                </button>
                <span className="w-6 text-center text-sm font-bold text-brand-navy">{cartItem.quantity}</span>
                <button onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.quantity + 1)}
                  className="w-7 h-7 rounded-lg bg-brand-blue flex items-center justify-center hover:bg-brand-navy transition-colors">
                  <Plus className="w-3 h-3 text-white" />
                </button>
                <button onClick={() => removeItem(cartItem.menuItem.id)} className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center hover:bg-red-100 ml-1 transition-colors">
                  <Trash2 className="w-3 h-3 text-danger" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {!items.length && (
          <div className="text-center py-12 text-gray-400">
            <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Cart is empty</p>
            <p className="text-sm">Add items from the menu</p>
          </div>
        )}
      </div>

      {/* Totals */}
      {items.length > 0 && (
        <div className="p-4 border-t border-gray-100 space-y-3">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600"><span>Subtotal</span><span className="font-medium">{fmt(subtotal())}</span></div>
            {discountAmount() > 0 && <div className="flex justify-between text-success"><span>Discount</span><span className="font-medium">-{fmt(discountAmount())}</span></div>}
            <div className="flex justify-between text-gray-600"><span>Tax (17%)</span><span className="font-medium">{fmt(tax())}</span></div>
          </div>
          <div className="flex justify-between items-center py-2 px-3 rounded-xl" style={{ background: 'linear-gradient(135deg, #1E3A8A, #0A1F44)' }}>
            <span className="text-white font-bold">TOTAL</span>
            <span className="text-brand-yellow font-black text-lg">{fmt(total())}</span>
          </div>
          <button onClick={onCheckout} className="btn-yellow w-full py-3.5 flex items-center justify-center gap-2 text-sm">
            <CreditCard className="w-4 h-4" /> Process Payment
          </button>
        </div>
      )}
    </div>
  );
}

function PaymentModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { items, orderType, tableId, customer, subtotal, discountAmount, tax, total, notes, discount, discountType, source, clearCart } = useCartStore();
  const [method, setMethod] = useState<'CASH' | 'CARD' | 'ONLINE'>('CASH');
  const [amountGiven, setAmountGiven] = useState('');
  const [loading, setLoading] = useState(false);
  const fmt = (n: number) => `Rs.${n.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
  const change = parseFloat(amountGiven || '0') - total();

  const handlePay = async () => {
    setLoading(true);
    try {
      // 1. Create order
      const orderPayload = {
        type: orderType,
        tableId,
        customerId: customer?.id,
        items: items.map(i => ({ menuItemId: i.menuItem.id, quantity: i.quantity, notes: i.notes })),
        notes,
        discount,
        discountType,
        source,
      };
      const { data: orderData } = await api.post('/orders', orderPayload);
      const orderId = orderData.data.id;
      // 2. Process payment
      const paymentPayload = { orderId, method, amount: method === 'CASH' ? parseFloat(amountGiven || String(total())) : total() };
      const { data: payData } = await api.post('/payments', paymentPayload);
      toast.success(`Payment processed! Invoice: ${payData.data.payment.invoiceNumber} 🎉`);
      clearCart();
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="modal-content max-w-md w-full" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-brand-navy">Process Payment</h2>
            <button onClick={onClose} className="btn-icon"><X className="w-5 h-5" /></button>
          </div>

          {/* Payment methods */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {(['CASH','CARD','ONLINE'] as const).map(m => (
              <button key={m} onClick={() => setMethod(m)}
                className={`py-3 rounded-xl font-bold text-sm transition-all ${method === m ? 'bg-brand-blue text-white shadow-blue' : 'bg-gray-100 text-gray-600 hover:bg-blue-50'}`}>
                {m === 'CASH' ? '💵' : m === 'CARD' ? '💳' : '📱'}<br />{m}
              </button>
            ))}
          </div>

          {/* Order summary */}
          <div className="bg-gray-50 rounded-2xl p-4 mb-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span className="font-medium">{fmt(subtotal())}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Tax</span><span className="font-medium">{fmt(tax())}</span></div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-gray-200">
              <span className="text-brand-navy">Total</span>
              <span className="text-brand-blue">{fmt(total())}</span>
            </div>
          </div>

          {method === 'CASH' && (
            <div className="mb-4">
              <label className="label">Amount Received</label>
              <input type="number" value={amountGiven} onChange={e => setAmountGiven(e.target.value)}
                placeholder={String(Math.ceil(total()))} className="input text-lg font-bold" />
              {change >= 0 && amountGiven && (
                <div className="mt-2 p-3 rounded-xl bg-green-50 border border-green-200 flex justify-between items-center">
                  <span className="text-green-700 font-medium text-sm">Change</span>
                  <span className="text-green-700 font-black">{fmt(change)}</span>
                </div>
              )}
            </div>
          )}

          <button onClick={handlePay} disabled={loading || (method === 'CASH' && parseFloat(amountGiven || '0') < total())}
            className="btn-yellow w-full py-3.5 flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CreditCard className="w-5 h-5" />}
            {loading ? 'Processing...' : `Confirm Payment — ${fmt(total())}`}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function ReceptionPOS() {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [showPayment, setShowPayment] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>('TAKEAWAY');
  const { addItem, setOrderType: storeSetOrderType, setSource } = useCartStore();

  useEffect(() => { storeSetOrderType(orderType); setSource('RECEPTION'); }, [orderType]);

  const { data: cats } = useQuery({ queryKey: ['categories'], queryFn: () => api.get('/menu/categories').then(r => r.data.data as MenuCategory[]) });
  const { data: menuItems } = useQuery({
    queryKey: ['menu-items', selectedCat, search],
    queryFn: () => api.get('/menu/items', { params: { categoryId: selectedCat !== 'all' ? selectedCat : undefined, search: search || undefined } }).then(r => r.data.data as MenuItem[]),
  });

  return (
    <div className="h-full flex overflow-hidden">
      {/* Menu area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="bg-white border-b border-gray-100 px-5 py-3 space-y-3 flex-shrink-0">
          {/* Order type */}
          <div className="flex items-center gap-2">
            {ORDER_TYPES.map(t => (
              <button key={t.value} onClick={() => setOrderType(t.value)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold text-sm transition-all ${orderType === t.value ? 'bg-brand-blue text-white shadow-blue' : 'bg-gray-100 text-gray-600 hover:bg-blue-50'}`}>
                {t.emoji} {t.label}
              </button>
            ))}
          </div>
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search menu items..." className="input pl-10 py-2.5" />
          </div>
          {/* Categories */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button onClick={() => setSelectedCat('all')}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all flex-shrink-0 ${selectedCat === 'all' ? 'bg-brand-blue text-white' : 'bg-gray-100 text-gray-600'}`}>
              🍕 All
            </button>
            {(cats || []).map(cat => (
              <button key={cat.id} onClick={() => setSelectedCat(cat.id)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all flex-shrink-0 ${selectedCat === cat.id ? 'bg-brand-blue text-white' : 'bg-gray-100 text-gray-600'}`}>
                {cat.icon} {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {(menuItems || []).map(item => (
              <MenuItem key={item.id} item={item} onAdd={() => addItem(item)} />
            ))}
          </div>
          {!menuItems?.length && (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">🔍</p>
              <p className="font-medium">No items found</p>
            </div>
          )}
        </div>
      </div>

      {/* Cart sidebar */}
      <div className="w-80 bg-white border-l border-gray-100 flex-shrink-0 flex flex-col">
        <CartSidebar onCheckout={() => setShowPayment(true)} />
      </div>

      {/* Payment modal */}
      <AnimatePresence>
        {showPayment && (
          <PaymentModal onClose={() => setShowPayment(false)} onSuccess={() => setShowPayment(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
