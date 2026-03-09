import React, { useState, useEffect } from 'react';
import { api, socket, connectSocket } from '../services/api';
import { Card, MetricWidget } from '../components/UI';
import { Activity, Zap, Droplets, Flame } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function Dashboard() {
  const [stats, setStats] = useState([]);
  const [readingsData, setReadingsData] = useState([]);
  const [liveReadings, setLiveReadings] = useState([]);

  useEffect(() => {
    fetchData();

    connectSocket();
    
    // Listen for any new reading across the platform
    socket.on('newReading', (reading) => {
      setLiveReadings(prev => {
        const next = [reading, ...prev].slice(0, 10);
        return next;
      });
    });

    return () => {
      socket.off('newReading');
    };
  }, []);

  const fetchData = async () => {
    try {
      // For this overview, we mock fetching the aggregated data across all meters
      // In a real app we'd have a specific "global stats" endpoint
      const meterStats = await api.getMeterStats();
      setStats(meterStats);

      // We'll mock some chart data to show the beautiful UI before real data floods in
      const mockHistoricalData = Array.from({ length: 24 }).map((_, i) => ({
        time: `${i}:00`,
        electricity: Math.floor(Math.random() * 50) + 100,
        water: Math.floor(Math.random() * 20) + 30,
        gas: Math.floor(Math.random() * 10) + 5
      }));
      setReadingsData(mockHistoricalData);
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    }
  };

  const getMeterCount = (type) => {
    const stat = stats.find(s => s._id === type);
    return stat ? parseInt(stat.count, 10) : 0;
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Overview</h1>
          <p className="text-[var(--text-secondary)] mt-1">Real-time insights across all utility meters.</p>
        </div>
      </div>

      {/* KPI Widgets */}
      <div className="grid grid-cols-4">
        <MetricWidget 
          title="Total Active Meters" 
          value={stats.reduce((acc, curr) => acc + parseInt(curr.count,10), 0) || 0} 
          icon={Activity}
          trend={12.5}
          trendLabel="vs last month"
          className="bg-indigo-500/5 border-indigo-500/20"
        />
        <MetricWidget 
          title="Electricity Meters" 
          value={getMeterCount('electricity')} 
          icon={Zap}
        />
        <MetricWidget 
          title="Water Meters" 
          value={getMeterCount('water')} 
          icon={Droplets}
        />
        <MetricWidget 
          title="Gas Meters" 
          value={getMeterCount('gas')} 
          icon={Flame}
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Main Chart */}
        <Card className="col-span-2 flex flex-col">
          <h3 className="text-lg font-semibold mb-6">24h System Consumption</h3>
          <div className="flex-1 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={readingsData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorElec" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorWater" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="time" stroke="rgba(255,255,255,0.2)" tick={{fill: '#9494a0', fontSize: 12}} dy={10} />
                <YAxis stroke="rgba(255,255,255,0.2)" tick={{fill: '#9494a0', fontSize: 12}} dx={-10} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(19, 19, 26, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
                  }} 
                />
                <Area type="monotone" dataKey="electricity" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorElec)" />
                <Area type="monotone" dataKey="water" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorWater)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Live Feed */}
        <Card className="flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Feed
            </h3>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {liveReadings.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[var(--text-muted)] text-sm">
                Waiting for readings...
              </div>
            ) : (
              liveReadings.map((reading, i) => (
                <div key={i} className="flex items-start justify-between p-3 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--glass-border)] animate-in fade-in slide-in-from-top-2 duration-300">
                  <div>
                    <p className="font-medium text-sm text-[var(--text-primary)]">{reading.meterId}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(reading.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm text-indigo-400">
                      {reading.value.toFixed(2)} {reading.unit}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
