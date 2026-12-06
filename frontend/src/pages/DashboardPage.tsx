import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  AlertTriangle,
  Flame,
  MessageSquareWarning,
  TrendingUp,
  MapPin,
  ArrowRight,
  PieChart as PieChartIcon,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../services/api';
import { FleetSummaryResponse } from '../types';
import { CardSkeleton, ChartSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../context/ToastContext';

const SENTIMENT_COLORS = {
  positive: '#16A34A',
  neutral: '#64748B',
  negative: '#DC2626',
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<FleetSummaryResponse | null>(null);

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const summary = await api.getFleetSummary();
      setData(summary);
    } catch (err: any) {
      showToast(err.message || 'Failed to load fleet summary', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="p-8 space-y-6">
        <CardSkeleton count={5} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ChartSkeleton />
          </div>
          <ChartSkeleton />
        </div>
      </div>
    );
  }

  const { kpis, revenue_series_90d, revenue_by_location, sentiment_counts, top_5_refill_machines } = data;

  const sentimentChartData = [
    { name: 'Positive', value: sentiment_counts.positive, color: SENTIMENT_COLORS.positive },
    { name: 'Neutral', value: sentiment_counts.neutral, color: SENTIMENT_COLORS.neutral },
    { name: 'Negative', value: sentiment_counts.negative, color: SENTIMENT_COLORS.negative },
  ];

  // Downsample or smooth 90-day curve for readable rendering
  const formattedRevenueSeries = revenue_series_90d.map((item) => ({
    date: item.date.slice(5), // MM-DD
    revenue: item.revenue,
    units: item.units,
  }));

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      {/* Top Banner Alert if high-risk slots exist */}
      {kpis.high_risk_slots > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-red-100 text-[#DC2626] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-900">
                Action Required: {kpis.high_risk_slots} slots across the fleet have &ge;70% stockout probability within 3 days.
              </p>
              <p className="text-xs text-red-700">
                Suggested immediate replenishment: {kpis.total_suggested_refills.toLocaleString()} units.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/restock')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#DC2626] text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition shrink-0 shadow-sm"
          >
            <span>Open Restock Planner</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* KPI 1: 30-Day Revenue */}
        <div className="card-base p-5 bg-white">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">30-Day Revenue</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#1F6F43] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ₹{(kpis.revenue_30d / 100000).toFixed(2)}L
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 font-medium">
            <span>₹{kpis.revenue_30d.toLocaleString()} total gross</span>
          </div>
        </div>

        {/* KPI 2: Units Sold */}
        <div className="card-base p-5 bg-white">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">30-Day Volume</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.units_30d.toLocaleString()}
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 font-medium">
            <span>Units dispensed</span>
          </div>
        </div>

        {/* KPI 3: Stockout Rate */}
        <div className="card-base p-5 bg-white">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Stockout Rate</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-[#D97706] flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.stockout_rate_30d}%
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 font-medium">
            <span>Telemetry 30d window</span>
          </div>
        </div>

        {/* KPI 4: High-Risk Slots */}
        <div className="card-base p-5 bg-white border-l-4 border-l-[#DC2626]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">High-Risk Slots</span>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-[#DC2626] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#DC2626]">
            {kpis.high_risk_slots}
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 font-medium">
            <span>&ge;70% probability in 3d</span>
          </div>
        </div>

        {/* KPI 5: Complaints */}
        <div className="card-base p-5 bg-white">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Complaints (30d)</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <MessageSquareWarning className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.complaints_30d}
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 font-medium">
            <span>Negative customer ratings</span>
          </div>
        </div>
      </div>

      {/* Main Charts Section: 90-day Revenue Curve & Revenue by Location */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 90-Day Revenue Trend (2 cols) */}
        <div className="card-base p-6 bg-white lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#1F6F43]" />
                <span>90-Day Fleet Revenue Trend</span>
              </h2>
              <p className="text-xs text-slate-500">Daily historical revenue trajectory across all 30 machines</p>
            </div>
            <div className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
              Last 90 Days
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={formattedRevenueSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1F6F43" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#1F6F43" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} interval={14} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Daily Revenue']}
                  labelFormatter={(label) => `Date: ${label}`}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#1F6F43" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue By Location Bar Chart (1 col) */}
        <div className="card-base p-6 bg-white">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#1F6F43]" />
                <span>Revenue by Location</span>
              </h2>
              <p className="text-xs text-slate-500">30-day breakdown by environment</p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenue_by_location} margin={{ top: 10, right: 10, left: -15, bottom: 10 }}>
                <XAxis dataKey="location_type" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(val: any, _, item: any) => [
                    `₹${Number(val).toLocaleString()} (${item.payload.percentage}%)`,
                    'Revenue',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" fill="#1F6F43" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Lower Section: Top 5 Refill Priority Machines & Sentiment Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 5 Refill Priority List (2 cols) */}
        <div className="card-base p-6 bg-white lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D97706]" />
                <span>Top-5 Machines Needing Restock</span>
              </h2>
              <p className="text-xs text-slate-500">Ranked by volume of High-Risk slots and refill units required</p>
            </div>
            <button
              onClick={() => navigate('/restock')}
              className="text-xs font-semibold text-[#1F6F43] hover:underline flex items-center gap-1"
            >
              <span>View All 30 Machines</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-2.5 px-3">Rank / Machine</th>
                  <th className="py-2.5 px-3">City & Type</th>
                  <th className="py-2.5 px-3 text-center">High-Risk Slots</th>
                  <th className="py-2.5 px-3 text-center">Units Needed</th>
                  <th className="py-2.5 px-3 text-center">Stock Fill</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {top_5_refill_machines.map((mach) => (
                  <tr key={mach.machine_id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2 font-bold text-slate-900">
                        <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-600">
                          #{mach.priority_rank}
                        </span>
                        <span>{mach.machine_id}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      <span className="font-medium text-slate-800">{mach.city}</span>
                      <span className="text-slate-400 mx-1">•</span>
                      <span className="capitalize">{mach.location_type}</span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-[#DC2626]">
                        {mach.high_risk_slots} slots
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-800">
                      {mach.total_refill_units} units
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="w-20 mx-auto bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            mach.stock_fill_pct < 40 ? 'bg-[#DC2626]' : mach.stock_fill_pct < 65 ? 'bg-[#D97706]' : 'bg-[#16A34A]'
                          }`}
                          style={{ width: `${mach.stock_fill_pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">{mach.stock_fill_pct}% capacity</span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => navigate(`/restock?machine_id=${mach.machine_id}`)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#1F6F43] hover:bg-emerald-50 rounded-lg transition"
                      >
                        Plan Refill &rarr;
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer Sentiment Donut (1 col) */}
        <div className="card-base p-6 bg-white">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-[#1F6F43]" />
                <span>Customer Sentiment</span>
              </h2>
              <p className="text-xs text-slate-500">Classification from {sentiment_counts.total.toLocaleString()} reviews</p>
            </div>
            <button
              onClick={() => navigate('/feedback')}
              className="text-xs font-semibold text-[#1F6F43] hover:underline"
            >
              Analyze
            </button>
          </div>

          <div className="h-56 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sentimentChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {sentimentChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [
                    `${Number(val).toLocaleString()} (${((Number(val) / sentiment_counts.total) * 100).toFixed(1)}%)`,
                    'Reviews',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center percentage pill */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-7">
              <span className="text-xl font-bold text-slate-900">{sentiment_counts.positive_pct}%</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Positive</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
