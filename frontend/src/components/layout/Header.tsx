import { useState, useEffect } from 'react';
import { Bell, Search, ChevronDown } from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';

function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="text-right hidden md:block">
      <p className="text-brand-navy font-bold text-sm">
        {time.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </p>
      <p className="text-gray-500 text-xs">
        {time.toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
      </p>
    </div>
  );
}

export default function Header() {
  const { user } = useAuthStore();
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="h-16 bg-white border-b border-blue-100 flex items-center px-6 gap-4 shadow-sm flex-shrink-0">
      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search orders, customers..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-gray-50 border-2 border-transparent focus:border-brand-blue focus:bg-white text-sm transition-all duration-200 outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-4 ml-auto">
        <LiveClock />

        {/* Notifications */}
        <button className="relative btn-icon">
          <Bell className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-danger rounded-full text-white text-[9px] font-bold flex items-center justify-center">
            3
          </span>
        </button>

        {/* Branch badge */}
        <div className="hidden sm:flex items-center gap-1.5 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200">
          <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
          <span className="text-xs font-semibold text-brand-blue">Main Branch</span>
        </div>

        {/* User badge */}
        <div className="flex items-center gap-2 bg-brand-blue text-white px-3 py-1.5 rounded-xl cursor-pointer hover:bg-brand-navy transition-colors">
          <div className="w-6 h-6 rounded-full bg-brand-yellow flex items-center justify-center">
            <span className="text-brand-navy text-xs font-bold">{user?.name?.charAt(0)}</span>
          </div>
          <span className="text-sm font-semibold hidden sm:block">{user?.name?.split(' ')[0]}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </div>
      </div>
    </header>
  );
}
