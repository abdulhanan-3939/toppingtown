import { create } from 'zustand';
import type { CartItem, MenuItem, MenuAddOn, OrderType, Customer } from '../types';

interface CartStore {
  items: CartItem[];
  orderType: OrderType;
  tableId: string | null;
  tableName: string | null;
  customer: Customer | null;
  notes: string;
  discount: number;
  discountType: 'PERCENTAGE' | 'FIXED';
  source: string;

  addItem: (menuItem: MenuItem, quantity?: number, notes?: string) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  setOrderType: (type: OrderType) => void;
  setTable: (id: string | null, name: string | null) => void;
  setCustomer: (customer: Customer | null) => void;
  setNotes: (notes: string) => void;
  setDiscount: (amount: number, type: 'PERCENTAGE' | 'FIXED') => void;
  setSource: (source: string) => void;
  clearCart: () => void;

  // Computed
  subtotal: () => number;
  discountAmount: () => number;
  tax: () => number;
  total: () => number;
  itemCount: () => number;
}

const TAX_RATE = 0.17;

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  orderType: 'TAKEAWAY',
  tableId: null,
  tableName: null,
  customer: null,
  notes: '',
  discount: 0,
  discountType: 'PERCENTAGE',
  source: 'POS',

  addItem: (menuItem, quantity = 1, notes) => {
    set((state) => {
      const existing = state.items.find((i) => i.menuItem.id === menuItem.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.menuItem.id === menuItem.id ? { ...i, quantity: i.quantity + quantity } : i
          ),
        };
      }
      return { items: [...state.items, { menuItem, quantity, notes }] };
    });
  },

  removeItem: (menuItemId) =>
    set((state) => ({ items: state.items.filter((i) => i.menuItem.id !== menuItemId) })),

  updateQuantity: (menuItemId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(menuItemId);
      return;
    }
    set((state) => ({
      items: state.items.map((i) => (i.menuItem.id === menuItemId ? { ...i, quantity } : i)),
    }));
  },

  setOrderType: (type) => set({ orderType: type }),
  setTable: (id, name) => set({ tableId: id, tableName: name }),
  setCustomer: (customer) => set({ customer }),
  setNotes: (notes) => set({ notes }),
  setDiscount: (amount, type) => set({ discount: amount, discountType: type }),
  setSource: (source) => set({ source }),

  clearCart: () =>
    set({
      items: [],
      tableId: null,
      tableName: null,
      customer: null,
      notes: '',
      discount: 0,
      discountType: 'PERCENTAGE',
      orderType: 'TAKEAWAY',
    }),

  subtotal: () => get().items.reduce((sum, i) => sum + i.menuItem.price * i.quantity, 0),
  discountAmount: () => {
    const sub = get().subtotal();
    return get().discountType === 'PERCENTAGE' ? (sub * get().discount) / 100 : get().discount;
  },
  tax: () => {
    const taxable = get().subtotal() - get().discountAmount();
    return taxable * TAX_RATE;
  },
  total: () => get().subtotal() - get().discountAmount() + get().tax(),
  itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
}));
