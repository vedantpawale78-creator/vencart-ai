import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  Search,
  Filter,
  Flame,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { api } from '../services/api';
import { RestockSlot, MachinePriority, MetaData } from '../types';
import { RiskBadge } from '../components/RiskBadge';
import { TableSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';

export const RestockPlannerPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'slots' | 'machines'>('slots');
  const [loading, setLoading] = useState(true);
  const [slots, setSlots] = useState<RestockSlot[]>([]);
  const [machinePriorities, setMachinePriorities] = useState<MachinePriority[]>([]);
  const [meta, setMeta] = useState<MetaData | null>(null);

  // Filters state
  const selectedMachine = searchParams.get('machine_id') || 'All';
  const selectedRisk = searchParams.get('risk') || 'All';
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');

  useEffect(() => {
    loadData();
  }, [selectedMachine, selectedRisk]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [metaData, planData] = await Promise.all([
        api.getMeta(),
        api.getRestockPlan({
          machine_id: selectedMachine !== 'All' ? selectedMachine : undefined,
          risk: selectedRisk !== 'All' ? selectedRisk : undefined,
        }),
      ]);
      setMeta(metaData);
      setSlots(planData.slots);
      setMachinePriorities(planData.machine_priorities);
    } catch (err: any) {
      showToast(err.message || 'Failed to load restock plan', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMachineChange = (mId: string) => {
    const next = new URLSearchParams(searchParams);
    if (mId === 'All') next.delete('machine_id');
    else next.set('machine_id', mId);
    setSearchParams(next);
  };

  const handleRiskChange = (r: string) => {
    const next = new URLSearchParams(searchParams);
    if (r === 'All') next.delete('risk');
    else next.set('risk', r);
    setSearchParams(next);
  };

  // Local search filter for smooth responsive typing
  const filteredSlots = useMemo(() => {
    if (!searchQuery.trim()) return slots;
    const q = searchQuery.toLowerCase().trim();
    return slots.filter(
      (s) =>
        s.machine_id.toLowerCase().includes(q) ||
        s.product_name.toLowerCase().includes(q) ||
        s.product_id.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.location_type.toLowerCase().includes(q)
    );
  }, [slots, searchQuery]);

  // Export to CSV
  const handleExportCSV = () => {
    if (!filteredSlots.length) {
      showToast('No slots available to export', 'info');
      return;
    }

    const headers = [
      'Machine ID',
      'Location Type',
      'City',
      'Product ID',
      'Product Name',
      'Category',
      'Current Stock',
      'Capacity',
      'Days Since Refill',
      'Price INR',
      'Predicted Next-Day Units',
      'Stockout Probability (3d)',
      'Risk Band',
      'Suggested Refill Units',
    ];

    const rows = filteredSlots.map((s) => [
      s.machine_id,
      s.location_type,
      s.city,
      s.product_id,
      `"${s.product_name}"`,
      s.product_category,
      s.opening_stock,
      s.capacity,
      s.days_since_refill,
      s.price_inr,
      s.predicted_units,
      s.stockout_prob,
      s.risk_band,
      s.suggested_refill_units,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ven_cart_restock_plan_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${filteredSlots.length} restock plan records to CSV`, 'success');
  };

  const highRiskCount = slots.filter((s) => s.risk_band === 'High').length;
  const mediumRiskCount = slots.filter((s) => s.risk_band === 'Medium').length;
  const lowRiskCount = slots.filter((s) => s.risk_band === 'Low').length;
  const totalRefillUnits = filteredSlots.reduce((acc, s) => acc + s.suggested_refill_units, 0);

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      {/* Page Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">AI Fleet Restock Planner</h2>
          <p className="text-xs text-slate-500">
            Automated slot-level demand scoring with 3-day stockout risk prediction
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Tab Pill Selector */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs font-semibold">
            <button
              onClick={() => setActiveTab('slots')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'slots'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Slot Restock Plan ({filteredSlots.length})
            </button>
            <button
              onClick={() => setActiveTab('machines')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'machines'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Machine Priority ({machinePriorities.length})
            </button>
          </div>

          {/* CSV Export Button */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {activeTab === 'slots' ? (
        <>
          {/* Filter Bar & Quick Stats */}
          <div className="card-base p-4 bg-white flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              {/* Search input */}
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search machine, drink, snack or city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6F43]/20 focus:border-[#1F6F43]"
                />
              </div>

              {/* Machine Dropdown */}
              <div className="relative">
                <select
                  value={selectedMachine}
                  onChange={(e) => handleMachineChange(e.target.value)}
                  className="appearance-none pl-3 pr-8 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#1F6F43]"
                >
                  <option value="All">All Machines (30)</option>
                  {meta?.machines.map((m) => (
                    <option key={m.machine_id} value={m.machine_id}>
                      {m.machine_id} - {m.city} ({m.location_type})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Risk Band Segmented Buttons */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
                <button
                  onClick={() => handleRiskChange('All')}
                  className={`px-2.5 py-1 rounded-md transition ${
                    selectedRisk === 'All' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  All ({slots.length})
                </button>
                <button
                  onClick={() => handleRiskChange('High')}
                  className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                    selectedRisk === 'High' ? 'bg-[#DC2626] text-white' : 'text-red-700 hover:bg-red-50'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  High ({highRiskCount})
                </button>
                <button
                  onClick={() => handleRiskChange('Medium')}
                  className={`px-2.5 py-1 rounded-md transition ${
                    selectedRisk === 'Medium' ? 'bg-[#D97706] text-white' : 'text-amber-700 hover:bg-amber-50'
                  }`}
                >
                  Medium ({mediumRiskCount})
                </button>
                <button
                  onClick={() => handleRiskChange('Low')}
                  className={`px-2.5 py-1 rounded-md transition ${
                    selectedRisk === 'Low' ? 'bg-[#16A34A] text-white' : 'text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  Low ({lowRiskCount})
                </button>
              </div>

              {/* Reset filter button if filtered */}
              {(selectedMachine !== 'All' || selectedRisk !== 'All' || searchQuery) && (
                <button
                  onClick={() => {
                    handleMachineChange('All');
                    handleRiskChange('All');
                    setSearchQuery('');
                  }}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                  title="Reset filters"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Total Refill Metric */}
            <div className="text-right shrink-0 px-3 py-1.5 bg-emerald-50 border border-emerald-100 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-[#1F6F43] block tracking-wider">
                Total Refill Recommended
              </span>
              <span className="text-sm font-bold text-slate-900">{totalRefillUnits.toLocaleString()} units</span>
            </div>
          </div>

          {/* Slots Table */}
          {loading ? (
            <TableSkeleton rows={10} />
          ) : filteredSlots.length === 0 ? (
            <EmptyState
              title="No vending slots match your filters"
              description="Try selecting a different machine, changing the risk band, or clearing the search query."
              actionText="Reset All Filters"
              onAction={() => {
                handleMachineChange('All');
                handleRiskChange('All');
                setSearchQuery('');
              }}
            />
          ) : (
            <div className="card-base bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Machine & City</th>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-3 text-center">Current Stock</th>
                      <th className="py-3 px-3 text-center">Capacity</th>
                      <th className="py-3 px-3 text-center">Days Unrefilled</th>
                      <th className="py-3 px-3 text-center">Pred. Demand</th>
                      <th className="py-3 px-4">Stockout Risk (3d)</th>
                      <th className="py-3 px-4 text-center">Suggested Refill</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSlots.map((slot) => {
                      const stockPct = slot.capacity ? Math.round((slot.opening_stock / slot.capacity) * 100) : 0;
                      return (
                        <tr
                          key={`${slot.machine_id}-${slot.product_id}`}
                          className={`hover:bg-slate-50/80 transition ${
                            slot.risk_band === 'High' ? 'bg-red-50/20' : ''
                          }`}
                        >
                          {/* Machine & City */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{slot.machine_id}</div>
                            <div className="text-[11px] text-slate-500">
                              {slot.city} • <span className="capitalize">{slot.location_type}</span>
                            </div>
                          </td>

                          {/* Product */}
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-900">{slot.product_name}</div>
                            <div className="text-[11px] text-slate-400">
                              {slot.product_id} • ₹{slot.price_inr} • {slot.product_category}
                            </div>
                          </td>

                          {/* Current Stock vs Fill % */}
                          <td className="py-3.5 px-3 text-center">
                            <span className="font-bold text-slate-800 text-sm">{slot.opening_stock}</span>
                            <span className="text-[10px] text-slate-400 block">{stockPct}%</span>
                          </td>

                          {/* Capacity */}
                          <td className="py-3.5 px-3 text-center text-slate-500 font-medium">
                            {slot.capacity}
                          </td>

                          {/* Days Since Refill */}
                          <td className="py-3.5 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                slot.days_since_refill >= 5
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {slot.days_since_refill}d
                            </span>
                          </td>

                          {/* Predicted Next-Day Demand */}
                          <td className="py-3.5 px-3 text-center">
                            <span className="font-bold text-emerald-800 text-sm">
                              {slot.predicted_units}
                            </span>
                            <span className="text-[10px] text-slate-400 block">units/day</span>
                          </td>

                          {/* Stockout Risk & Probability Bar */}
                          <td className="py-3.5 px-4">
                            <RiskBadge
                              risk={slot.risk_band}
                              probability={slot.stockout_prob}
                              showBar={true}
                              size="sm"
                            />
                          </td>

                          {/* Suggested Refill Units */}
                          <td className="py-3.5 px-4 text-center">
                            {slot.suggested_refill_units > 0 ? (
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${
                                  slot.risk_band === 'High'
                                    ? 'bg-red-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-800'
                                }`}
                              >
                                +{slot.suggested_refill_units} units
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs font-medium">Full</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Machine Priority Tab */
        <div className="card-base bg-white overflow-hidden animate-fade-in">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Machine Fleet Ranking</h3>
              <p className="text-xs text-slate-500">
                Ranked by volume of High-Risk slots to prioritize van dispatch and field restock routes
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-600">
              30 Total Machines
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Priority Rank</th>
                  <th className="py-3 px-4">Machine ID</th>
                  <th className="py-3 px-4">City / Location</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center">High Risk Slots</th>
                  <th className="py-3 px-3 text-center">Medium Risk</th>
                  <th className="py-3 px-3 text-center">Current Stock</th>
                  <th className="py-3 px-3 text-center">Refill Needed</th>
                  <th className="py-3 px-4 text-right">Route Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {machinePriorities.map((item) => (
                  <tr key={item.machine_id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                          item.priority_rank <= 3
                            ? 'bg-red-100 text-[#DC2626] font-extrabold'
                            : item.priority_rank <= 10
                            ? 'bg-amber-100 text-[#D97706]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        #{item.priority_rank}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">{item.machine_id}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-slate-800">{item.city}</span>
                      <span className="text-slate-400 mx-1">•</span>
                      <span className="capitalize text-slate-600">{item.location_type}</span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          item.status === 'Critical'
                            ? 'bg-red-100 text-[#DC2626]'
                            : item.status === 'Attention'
                            ? 'bg-amber-100 text-[#D97706]'
                            : 'bg-emerald-100 text-[#16A34A]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="font-bold text-[#DC2626] text-sm">
                        {item.high_risk_slots}
                      </span>{' '}
                      <span className="text-slate-400">/ {item.total_slots}</span>
                    </td>
                    <td className="py-3.5 px-3 text-center text-amber-700 font-semibold">
                      {item.medium_risk_slots}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="font-bold text-slate-800">{item.current_stock}</span>{' '}
                      <span className="text-slate-400">({item.stock_fill_pct}%)</span>
                    </td>
                    <td className="py-3.5 px-3 text-center font-bold text-slate-900">
                      +{item.total_refill_units} units
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setActiveTab('slots');
                          handleMachineChange(item.machine_id);
                        }}
                        className="px-3 py-1 bg-emerald-50 text-[#1F6F43] hover:bg-emerald-100 font-semibold rounded-lg transition"
                      >
                        Filter Slots
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
