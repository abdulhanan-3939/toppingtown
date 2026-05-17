import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Pizza, Lock, Mail, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/auth.store';
import api from '../lib/api';
import { toast } from 'sonner';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Please enter email and password'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth(data.data.user, data.data.accessToken, data.data.refreshToken);
      toast.success(`Welcome back, ${data.data.user.name}! 🍕`);
      navigate('/');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'linear-gradient(135deg, #0A1F44 0%, #1E3A8A 50%, #1E40AF 100%)' }}>
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-1 flex-col items-center justify-center p-12 relative overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 opacity-10">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="absolute rounded-full border-2 border-white"
              style={{ width: `${100 + i * 80}px`, height: `${100 + i * 80}px`, top: `${10 + i * 8}%`, left: `${10 + i * 5}%`, opacity: 0.3 - i * 0.04 }} />
          ))}
        </div>

        <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="text-center relative z-10">
          {/* Logo */}
          <div className="w-28 h-28 rounded-3xl bg-brand-yellow flex items-center justify-center mx-auto mb-6 shadow-yellow">
            <Pizza className="w-16 h-16 text-brand-navy" />
          </div>
          <h1 className="text-5xl font-black text-white mb-2">TOPPING</h1>
          <h1 className="text-5xl font-black text-brand-yellow mb-6">TOWN</h1>
          <p className="text-blue-200 text-lg max-w-xs leading-relaxed">
            Premium Restaurant Management System for the best pizza experience
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 justify-center mt-8">
            {['Reception POS', 'Kitchen Display', 'Dining Hall', 'Delivery', 'Analytics'].map((f) => (
              <span key={f} className="px-4 py-1.5 rounded-full bg-white/10 text-white text-sm font-medium border border-white/20">
                {f}
              </span>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right login panel */}
      <div className="flex-1 lg:max-w-[480px] flex items-center justify-center p-8 bg-surface">
        <motion.div
          initial={{ x: 40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-brand-yellow flex items-center justify-center">
              <Pizza className="w-6 h-6 text-brand-navy" />
            </div>
            <div>
              <p className="font-black text-brand-navy text-xl leading-none">TOPPING TOWN</p>
              <p className="text-gray-500 text-xs">Restaurant Management</p>
            </div>
          </div>

          <h2 className="text-3xl font-bold text-brand-navy mb-1">Welcome Back</h2>
          <p className="text-gray-500 mb-8">Sign in to your POS account</p>

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}
            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@toppingtown.com"
                  className="input pl-10"
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input pl-10 pr-10"
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-yellow w-full py-3.5 text-base flex items-center justify-center gap-2">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              {loading ? 'Signing in...' : 'Sign In to POS'}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-8 p-4 rounded-2xl bg-blue-50 border border-blue-200">
            <p className="text-xs font-bold text-brand-blue mb-3 tracking-wide">🔐 Demo Accounts — Password: <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-blue-200 text-brand-navy">Password123!</span></p>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                { email: 'admin@toppingtown.com', role: 'Super Admin', color: 'bg-purple-100 text-purple-700' },
                { email: 'manager@toppingtown.com', role: 'Manager', color: 'bg-blue-100 text-blue-700' },
                { email: 'cashier@toppingtown.com', role: 'Cashier', color: 'bg-green-100 text-green-700' },
                { email: 'chef@toppingtown.com', role: 'Chef', color: 'bg-orange-100 text-orange-700' },
              ].map((d) => (
                <button key={d.email} onClick={() => fillDemo(d.email)}
                  className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white transition-colors text-left group">
                  <span className="text-xs text-gray-600 group-hover:text-brand-blue truncate">{d.email}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ml-2 flex-shrink-0 ${d.color}`}>{d.role}</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
