import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Sliders,
  Calendar,
  CloudRain,
  Thermometer,
  Layers,
  RotateCcw,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { api } from '../services/api';
import { MetaData, SlotDefaults, SimulationResult, ForecastInput } from '../types';
import { RiskBadge } from '../components/RiskBadge';
import { useToast } from '../context/ToastContext';

export const DemandForecastPage: React.FC = () => {
  const { showToast } = useToast();
  const [meta, setMeta] = useState<MetaData | null>(null);

  // Selector state
  const [selectedMachine, setSelectedMachine] = useState<string>('M001');
  const [selectedProduct, setSelectedProduct] = useState<string>('P01');
  const [loadingDefaults, setLoadingDefaults] = useState(false);
  const [simulating, setSimulating] = useState(false);

  // The 14 model inputs
  const [inputs, setInputs] = useState<ForecastInput>({
    location_type: 'office',
    city: 'Pune',
    product_id: 'P01',
    day_of_week: 3,
    is_weekend: 0,
    is_holiday: 0,
    month: 10,
    temp_c: 24.5,
    rain_mm: 0.0,
    opening_stock: 20,
    days_since_refill: 2,
    price_inr: 30,
    sales_lag_1: 5,
    sales_avg_7d: 6.2,
  });

  const [capacity, setCapacity] = useState<number>(30);
  const [result, setResult] = useState<SimulationResult | null>(null);

  // Initial load
  useEffect(() => {
    loadMeta();
  }, []);

  const loadMeta = async () => {
    try {
      const data = await api.getMeta();
      setMeta(data);
      if (data.machines.length > 0 && data.products.length > 0) {
        loadSlotDefaults(data.machines[0].machine_id, data.products[0].product_id);
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to load metadata', 'error');
    }
  };

  const loadSlotDefaults = async (machineId: string, productId: string) => {
    try {
      setLoadingDefaults(true);
      const defaults: SlotDefaults = await api.getSlotDefaults(machineId, productId);
      setInputs({
        location_type: defaults.location_type,
        city: defaults.city,
        product_id: defaults.product_id,
        day_of_week: defaults.day_of_week,
        is_weekend: defaults.is_weekend,
        is_holiday: defaults.is_holiday,
        month: defaults.month,
        temp_c: defaults.temp_c,
        rain_mm: defaults.rain_mm,
        opening_stock: defaults.opening_stock,
        days_since_refill: defaults.days_since_refill,
        price_inr: defaults.price_inr,
        sales_lag_1: defaults.sales_lag_1,
        sales_avg_7d: defaults.sales_avg_7d,
      });
      setCapacity(defaults.capacity);
      // Run initial simulation with defaults
      runSimulation({
        ...defaults,
      });
    } catch (err: any) {
      showToast(err.message || 'Failed to prefill slot defaults', 'error');
    } finally {
      setLoadingDefaults(false);
    }
  };

  const handleMachineChange = (mId: string) => {
    setSelectedMachine(mId);
    loadSlotDefaults(mId, selectedProduct);
  };

  const handleProductChange = (pId: string) => {
    setSelectedProduct(pId);
    loadSlotDefaults(selectedMachine, pId);
  };

  const handleInputChange = (field: keyof ForecastInput, value: any) => {
    setInputs((prev) => {
      const updated = { ...prev, [field]: value };
      // Keep is_weekend in sync with day_of_week if day_of_week changes
      if (field === 'day_of_week') {
        updated.is_weekend = Number(value) === 5 || Number(value) === 6 ? 1 : 0;
      }
      return updated;
    });
  };

  const runSimulation = async (customInputs?: ForecastInput) => {
    const payload = customInputs || inputs;
    try {
      setSimulating(true);
      const res = await api.simulateForecast(payload);
      setResult(res);
    } catch (err: any) {
      showToast(err.message || 'Prediction simulation failed', 'error');
    } finally {
      setSimulating(false);
    }
  };

  const daysOfWeek = ['Monday (0)', 'Tuesday (1)', 'Wednesday (2)', 'Thursday (3)', 'Friday (4)', 'Saturday (5)', 'Sunday (6)'];
  const months = [
    'January (1)', 'February (2)', 'March (3)', 'April (4)', 'May (5)', 'June (6)',
    'July (7)', 'August (8)', 'September (9)', 'October (10)', 'November (11)', 'December (12)',
  ];

  const chartData = result
    ? [
        {
          name: 'Current Stock',
          value: result.opening_stock,
          color: result.opening_stock <= result.predicted_units ? '#DC2626' : '#1F6F43',
        },
        {
          name: 'Forecast Demand',
          value: result.predicted_units,
          color: '#3B82F6',
        },
      ]
    : [];

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Demand & Stockout What-If Simulator</h2>
          <p className="text-xs text-slate-500">
            Interactive multi-model inference utilizing 14 non-leaky operational features
          </p>
        </div>

        {/* Machine & Product Prefill Selectors */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-semibold text-slate-500">Prefill Slot:</span>
            <select
              value={selectedMachine}
              onChange={(e) => handleMachineChange(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none"
            >
              {meta?.machines.map((m) => (
                <option key={m.machine_id} value={m.machine_id}>
                  {m.machine_id} ({m.city} - {m.location_type})
                </option>
              ))}
            </select>
            <span className="text-slate-300">/</span>
            <select
              value={selectedProduct}
              onChange={(e) => handleProductChange(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none"
            >
              {meta?.products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.product_id} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => loadSlotDefaults(selectedMachine, selectedProduct)}
            disabled={loadingDefaults}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition"
            title="Reload telemetry defaults"
          >
            <RotateCcw className={`w-4 h-4 ${loadingDefaults ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Form: The 14 Inputs (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="card-base p-6 bg-white space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#1F6F43]" />
                <span>Feature Input Vector (14 Strictly Non-Leaky Features)</span>
              </h3>
              <span className="text-[11px] font-medium text-slate-400">
                Capacity: {capacity} units
              </span>
            </div>

            {/* Section 1: Location & Product Identity */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                1. Machine & Environment Context
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Location Type</label>
                  <select
                    value={inputs.location_type}
                    onChange={(e) => handleInputChange('location_type', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F6F43]"
                  >
                    <option value="office">Office</option>
                    <option value="mall">Mall</option>
                    <option value="campus">Campus</option>
                    <option value="hospital">Hospital</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">City</label>
                  <select
                    value={inputs.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F6F43]"
                  >
                    <option value="Pune">Pune</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Delhi">Delhi</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Product ID</label>
                  <select
                    value={inputs.product_id}
                    onChange={(e) => handleInputChange('product_id', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F6F43]"
                  >
                    {meta?.products.map((p) => (
                      <option key={p.product_id} value={p.product_id}>
                        {p.product_id} ({p.name})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Temporal & Calendar Features */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                2. Calendar & Temporal Features
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Day of Week</label>
                  <select
                    value={inputs.day_of_week}
                    onChange={(e) => handleInputChange('day_of_week', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F6F43]"
                  >
                    {daysOfWeek.map((d, idx) => (
                      <option key={idx} value={idx}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Month</label>
                  <select
                    value={inputs.month}
                    onChange={(e) => handleInputChange('month', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F6F43]"
                  >
                    {months.map((m, idx) => (
                      <option key={idx + 1} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Is Weekend?</label>
                  <select
                    value={inputs.is_weekend}
                    onChange={(e) => handleInputChange('is_weekend', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F6F43]"
                  >
                    <option value={0}>0 (Weekday)</option>
                    <option value={1}>1 (Weekend)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Is Holiday?</label>
                  <select
                    value={inputs.is_holiday}
                    onChange={(e) => handleInputChange('is_holiday', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F6F43]"
                  >
                    <option value={0}>0 (Regular Day)</option>
                    <option value={1}>1 (Public Holiday)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 3: Weather Telemetry */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                3. Ambient Weather Telemetry
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="font-semibold text-slate-700 flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                      <span>Temperature (°C)</span>
                    </span>
                    <span className="font-bold text-slate-900">{inputs.temp_c}°C</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="45"
                    step="0.5"
                    value={inputs.temp_c}
                    onChange={(e) => handleInputChange('temp_c', parseFloat(e.target.value))}
                    className="w-full accent-[#1F6F43]"
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="font-semibold text-slate-700 flex items-center gap-1">
                      <CloudRain className="w-3.5 h-3.5 text-blue-500" />
                      <span>Rainfall (mm)</span>
                    </span>
                    <span className="font-bold text-slate-900">{inputs.rain_mm} mm</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={inputs.rain_mm}
                    onChange={(e) => handleInputChange('rain_mm', parseFloat(e.target.value))}
                    className="w-full accent-[#1F6F43]"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Slot Inventory & Demand Lags */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                4. Inventory State & Demand Momentum
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Opening Stock</label>
                  <input
                    type="number"
                    min="0"
                    max={capacity}
                    value={inputs.opening_stock}
                    onChange={(e) => handleInputChange('opening_stock', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:outline-none focus:border-[#1F6F43]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Days Since Refill</label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={inputs.days_since_refill}
                    onChange={(e) => handleInputChange('days_since_refill', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:outline-none focus:border-[#1F6F43]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Price (₹ INR)</label>
                  <input
                    type="number"
                    min="1"
                    value={inputs.price_inr}
                    onChange={(e) => handleInputChange('price_inr', Math.max(1, parseFloat(e.target.value) || 1))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:outline-none focus:border-[#1F6F43]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Sales Lag 1 (Yesterday)</label>
                  <input
                    type="number"
                    min="0"
                    value={inputs.sales_lag_1}
                    onChange={(e) => handleInputChange('sales_lag_1', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:outline-none focus:border-[#1F6F43]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Sales Avg 7d (Trailing Mean)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={inputs.sales_avg_7d}
                    onChange={(e) => handleInputChange('sales_avg_7d', Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-900 focus:outline-none focus:border-[#1F6F43]"
                  />
                </div>
              </div>
            </div>

            {/* Run Simulation Action Button */}
            <div className="pt-2">
              <button
                onClick={() => runSimulation()}
                disabled={simulating}
                className="w-full py-3 px-4 bg-[#1F6F43] hover:bg-[#175936] text-white text-sm font-bold rounded-xl shadow-md shadow-emerald-900/10 flex items-center justify-center gap-2 transition"
              >
                <Sparkles className={`w-4 h-4 ${simulating ? 'animate-spin' : ''}`} />
                <span>{simulating ? 'Calculating Inference...' : 'Simulate Demand & Stockout Risk'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Output: Results & Recommendation (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          {result ? (
            <div className="card-base p-6 bg-white space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  AI Model Predictions
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  {result.product_name} ({inputs.product_id})
                </h3>
              </div>

              {/* 2 Primary Output Cards */}
              <div className="grid grid-cols-2 gap-4">
                {/* Predicted Units */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-xs font-medium text-slate-500 block mb-1">Predicted Next-Day Demand</span>
                  <div className="text-3xl font-extrabold text-[#1F6F43]">
                    {result.predicted_units}
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">Units sold tomorrow</span>
                </div>

                {/* Stockout Probability */}
                <div
                  className={`p-4 rounded-xl border ${
                    result.risk_band === 'High'
                      ? 'bg-red-50 border-red-200'
                      : result.risk_band === 'Medium'
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <span className="text-xs font-medium text-slate-600 block mb-1">3-Day Stockout Risk</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold" style={{ color: result.risk_color }}>
                      {(result.stockout_probability * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-1">
                    <RiskBadge risk={result.risk_band} size="sm" />
                  </div>
                </div>
              </div>

              {/* Stock vs Demand Visual Comparison Bar Chart */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Inventory Buffer vs Projected Demand
                </h4>
                <div className="h-44 w-full bg-slate-50 p-2 rounded-xl border border-slate-100">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 15, right: 20, left: -20, bottom: 5 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                      <Tooltip
                        formatter={(val: any) => [`${val} units`, 'Volume']}
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Recommendation Box */}
              <div
                className={`p-4 rounded-xl border ${
                  result.risk_band === 'High'
                    ? 'bg-red-50/70 border-red-200'
                    : result.risk_band === 'Medium'
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-emerald-50/70 border-emerald-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {result.risk_band === 'High' ? (
                    <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-[#1F6F43] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1">
                      AI Route & Restock Recommendation
                    </h5>
                    <p className="text-xs font-medium text-slate-700 leading-relaxed">
                      {result.recommendation}
                    </p>
                  </div>
                </div>
              </div>

              {/* Non-Leaky Model Compliance Note */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 leading-relaxed flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  Evaluated using <strong className="text-slate-700">v2 models</strong> without data leakage. Does not require or expose simulated closing stock or lost sales flags.
                </span>
              </div>
            </div>
          ) : (
            <div className="card-base p-8 text-center bg-white flex flex-col items-center justify-center min-h-[300px]">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">Simulator Ready</h4>
              <p className="text-xs text-slate-500 max-w-xs">
                Pick a machine slot or adjust sliders and click &quot;Simulate&quot; to test your operational scenario.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
