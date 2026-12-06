import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  TrendingUp,
  MessageSquareText,
  FileBarChart2,
  Cpu,
  Layers,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const navItems = [
    {
      to: '/',
      label: 'Fleet Dashboard',
      icon: LayoutDashboard,
      description: 'KPIs, revenue & top priorities',
    },
    {
      to: '/restock',
      label: 'Restock Planner',
      icon: ClipboardList,
      description: 'Slot scoring & machine ranking',
    },
    {
      to: '/forecast',
      label: 'Demand Forecast',
      icon: TrendingUp,
      description: '14-feature What-If simulation',
    },
    {
      to: '/feedback',
      label: 'Feedback Analyzer',
      icon: MessageSquareText,
      description: 'NLP sentiment & issue routing',
    },
    {
      to: '/report',
      label: 'Data Report',
      icon: FileBarChart2,
      description: 'YData profiling analysis',
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-screen">
      {/* Brand Logo Header */}
      <div className="p-5 border-b border-slate-100 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#1F6F43] flex items-center justify-center text-white shadow-md shadow-emerald-900/10">
          <Cpu className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-lg tracking-tight text-slate-900">Ven-Cart</span>
            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-[#1F6F43]">
              AI Fleet
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium">Smart Demand & Restock</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="p-3 flex-1 flex flex-col gap-1">
        <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-50 text-[#1F6F43] shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-[#1F6F43]' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <div className="flex-1">
                    <div>{item.label}</div>
                  </div>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Fleet Telemetry Pill */}
      <div className="p-4 border-t border-slate-100">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Layers className="w-3.5 h-3.5 text-[#1F6F43]" />
              <span>Fleet Coverage</span>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
          <div className="text-xs text-slate-500 leading-relaxed">
            <span className="font-semibold text-slate-700">30 Machines</span> active across Pune, Mumbai, Bengaluru & Delhi.
          </div>
        </div>
      </div>
    </aside>
  );
};
