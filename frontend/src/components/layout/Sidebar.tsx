import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, ShoppingCart, UtensilsCrossed, ChefHat,
  Package, Truck, Users, UserCog, BarChart3, Settings, LogOut, Pizza
} from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { toast } from 'sonner';

const navItems = [
  { to: '/',          icon: LayoutDashboard,  label: 'Dashboard',     roles: ['SUPER_ADMIN','MANAGER'] },
  { to: '/pos',       icon: ShoppingCart,      label: 'Reception POS', roles: ['SUPER_ADMIN','MANAGER','CASHIER'] },
  { to: '/dining',    icon: UtensilsCrossed,   label: 'Dining Hall',   roles: ['SUPER_ADMIN','MANAGER','CASHIER','WAITER'] },
  { to: '/kitchen',   icon: ChefHat,           label: 'Kitchen',       roles: ['SUPER_ADMIN','MANAGER','CHEF'] },
  { to: '/inventory', icon: Package,           label: 'Inventory',     roles: ['SUPER_ADMIN','MANAGER'] },
  { to: '/delivery',  icon: Truck,             label: 'Delivery',      roles: ['SUPER_ADMIN','MANAGER','CASHIER','DELIVERY_RIDER'] },
  { to: '/customers', icon: Users,             label: 'Customers',     roles: ['SUPER_ADMIN','MANAGER','CASHIER'] },
  { to: '/staff',     icon: UserCog,           label: 'Staff',         roles: ['SUPER_ADMIN','MANAGER'] },
  { to: '/reports',   icon: BarChart3,         label: 'Reports',       roles: ['SUPER_ADMIN','MANAGER'] },
  { to: '/settings',  icon: Settings,          label: 'Settings',      roles: ['SUPER_ADMIN','MANAGER'] },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  const visibleItems = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  return (
    <motion.aside
      initial={{ x: -80, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="w-64 flex-shrink-0 flex flex-col"
      style={{ background: 'linear-gradient(180deg, #0A1F44 0%, #1E3A8A 100%)' }}
    >
      {/* Logo */}
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-yellow flex items-center justify-center shadow-yellow flex-shrink-0">
            <Pizza className="w-6 h-6 text-brand-navy" />
          </div>
          <div>
            <p className="text-white font-black text-lg leading-tight">TOPPING</p>
            <p className="text-brand-yellow font-black text-lg leading-tight -mt-1">TOWN</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 overflow-y-auto space-y-0.5">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-brand-navy' : 'text-blue-300'}`} />
                <span className="text-sm">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User card */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3 px-1">
          <div className="w-9 h-9 rounded-full bg-brand-yellow flex items-center justify-center flex-shrink-0">
            <span className="text-brand-navy font-bold text-sm">
              {user?.name?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-white font-semibold text-sm truncate">{user?.name}</p>
            <p className="text-blue-300 text-xs truncate">{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="sidebar-link w-full text-red-300 hover:text-red-200 hover:bg-red-500/20">
          <LogOut className="w-4 h-4" />
          <span className="text-sm">Logout</span>
        </button>
      </div>
    </motion.aside>
  );
}
