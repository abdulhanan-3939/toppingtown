import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Settings, Save, Loader2 } from 'lucide-react';
import api from '../lib/api';
import { toast } from 'sonner';

export default function SettingsPage() {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings').then(r => r.data.data as Record<string, string>),
  });

  const [form, setForm] = useState<Record<string, string>>({});
  const merged = { ...settings, ...form };
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      await api.put('/settings', merged);
      toast.success('Settings saved successfully');
      qc.invalidateQueries({ queryKey: ['settings'] });
    } catch { toast.error('Failed to save settings'); }
    finally { setSaving(false); }
  };

  const fields = [
    { section: 'General', items: [
      { key: 'restaurant_name', label: 'Restaurant Name' },
      { key: 'restaurant_address', label: 'Address' },
      { key: 'restaurant_phone', label: 'Phone Number' },
    ]},
    { section: 'Billing', items: [
      { key: 'tax_rate', label: 'Tax Rate (decimal, e.g. 0.17 = 17%)' },
      { key: 'currency', label: 'Currency Code (e.g. PKR)' },
      { key: 'currency_symbol', label: 'Currency Symbol (e.g. Rs.)' },
    ]},
    { section: 'Loyalty', items: [
      { key: 'loyalty_points_per_unit', label: 'Points earned per Rs.' },
      { key: 'silver_min', label: 'Silver Tier Minimum Points' },
      { key: 'gold_min', label: 'Gold Tier Minimum Points' },
      { key: 'platinum_min', label: 'Platinum Tier Minimum Points' },
    ]},
  ];

  return (
    <div className="page-container space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="text-gray-500 mt-0.5">Configure restaurant and system preferences</p>
        </div>
        <button onClick={save} disabled={saving} className="btn-yellow flex items-center gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Settings
        </button>
      </div>

      {fields.map(section => (
        <div key={section.section} className="card p-6">
          <h2 className="text-lg font-bold text-brand-navy mb-5 flex items-center gap-2">
            <Settings className="w-5 h-5 text-brand-blue" /> {section.section}
          </h2>
          <div className="space-y-4">
            {section.items.map(item => (
              <div key={item.key}>
                <label className="label">{item.label}</label>
                <input
                  className="input"
                  value={merged[item.key] || ''}
                  onChange={e => set(item.key, e.target.value)}
                  placeholder={`Enter ${item.label.toLowerCase()}`}
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Demo credentials reminder */}
      <div className="card p-5 border-l-4 border-brand-yellow">
        <p className="font-bold text-brand-navy mb-2">Demo Credentials</p>
        <div className="text-sm text-gray-600 space-y-1">
          <p>All accounts use password: <code className="bg-gray-100 px-2 py-0.5 rounded font-mono text-brand-blue">Password123!</code></p>
          <p>admin@toppingtown.com · manager@toppingtown.com · cashier@toppingtown.com</p>
          <p>waiter@toppingtown.com · chef@toppingtown.com · rider@toppingtown.com</p>
        </div>
      </div>
    </div>
  );
}
