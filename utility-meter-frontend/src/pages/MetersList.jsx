import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Card, Badge, cn } from '../components/UI';
import { Activity, Plus, Search, X } from 'lucide-react';

export function MetersList() {
  const [meters, setMeters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    meterId: '',
    type: 'electricity',
    location: { city: '', address: '', country: 'USA' },
    status: 'active'
  });

  useEffect(() => {
    loadMeters();
  }, []);

  const loadMeters = async () => {
    try {
      setLoading(true);
      const data = await api.getMeters();
      setMeters(data.meters || []);
    } catch (error) {
      console.error("Failed to load meters", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await api.createMeter(formData);
      setIsModalOpen(false);
      resetForm();
      loadMeters();
    } catch (error) {
      alert("Failed to register meter: " + (error.response?.data?.error || error.message));
    }
  };

  const resetForm = () => {
    setFormData({
      meterId: '',
      type: 'electricity',
      location: { city: '', address: '', country: 'USA' },
      status: 'active'
    });
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Meters Management</h1>
          <p className="text-[var(--text-secondary)] mt-1">View and manage all utility endpoints.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
        >
          <Plus size={18} />
          Register Meter
        </button>
      </div>

      <Card className="p-0 overflow-hidden">
        {/* ... table content remains same ... */}
        <div className="p-4 border-b border-[var(--glass-border)] flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={18} />
            <input 
              type="text" 
              placeholder="Search meters by ID or location..." 
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--glass-border)] rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-[var(--text-muted)] text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--glass-border)] bg-[rgba(255,255,255,0.02)]">
                <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wider">METER ID</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wider">TYPE</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wider">LOCATION</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wider">STATUS</th>
                <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wider">LAST READING</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-[var(--text-muted)]">Loading meters...</td>
                </tr>
              ) : meters.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-[var(--text-muted)]">No meters found.</td>
                </tr>
              ) : (
                meters.map((meter) => (
                  <tr key={meter.id} className="hover:bg-[rgba(255,255,255,0.02)] transition-colors cursor-pointer group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[var(--bg-tertiary)] rounded-lg border border-[var(--glass-border)] group-hover:border-indigo-500/50 transition-colors">
                          <Activity size={16} className="text-indigo-400" />
                        </div>
                        <span className="font-semibold text-[var(--text-primary)]">{meter.meterId}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="capitalize text-sm text-[var(--text-secondary)]">{meter.type}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[var(--text-secondary)]">
                      {meter.location?.city || 'Unknown Location'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant={meter.status === 'active' ? 'success' : meter.status === 'maintenance' ? 'warning' : 'danger'}>
                        {meter.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[var(--text-secondary)]">
                      {meter.lastReading?.value ? `${meter.lastReading.value} | ${new Date(meter.lastReading.timestamp).toLocaleDateString()}` : 'No readings yet'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Registration Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="w-full max-w-lg relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-[var(--text-muted)] hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
            
            <h2 className="text-xl font-bold mb-6">Register New Meter</h2>
            
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase">Meter ID</label>
                  <input 
                    required
                    type="text" 
                    value={formData.meterId}
                    onChange={(e) => setFormData({...formData, meterId: e.target.value})}
                    placeholder="e.g. ELEC-001"
                    className="w-full bg-[var(--bg-tertiary)] border border-[var(--glass-border)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition-colors text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase">Meter Type</label>
                  <select 
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value})}
                    className="w-full bg-[var(--bg-tertiary)] border border-[var(--glass-border)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition-colors text-[var(--text-primary)]"
                  >
                    <option value="electricity">Electricity</option>
                    <option value="water">Water</option>
                    <option value="gas">Gas</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase">City</label>
                <input 
                  required
                  type="text" 
                  value={formData.location.city}
                  onChange={(e) => setFormData({...formData, location: {...formData.location, city: e.target.value}})}
                  placeholder="e.g. New York"
                  className="w-full bg-[var(--bg-tertiary)] border border-[var(--glass-border)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition-colors text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase">Address (Optional)</label>
                <input 
                  type="text" 
                  value={formData.location.address}
                  onChange={(e) => setFormData({...formData, location: {...formData.location, address: e.target.value}})}
                  placeholder="e.g. 123 Main St"
                  className="w-full bg-[var(--bg-tertiary)] border border-[var(--glass-border)] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition-colors text-[var(--text-primary)]"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-[var(--glass-border)] hover:bg-white/5 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-all shadow-lg shadow-indigo-600/20"
                >
                  Confirm Registration
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
