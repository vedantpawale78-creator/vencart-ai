import React from 'react';

interface RiskBadgeProps {
  risk: 'High' | 'Medium' | 'Low' | string;
  probability?: number;
  showBar?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  risk,
  probability,
  showBar = false,
  size = 'md',
}) => {
  const normalized = risk.toLowerCase();

  let badgeClasses = 'bg-slate-100 text-slate-700 border-slate-200';
  let barColor = 'bg-slate-500';

  if (normalized === 'high') {
    badgeClasses = 'bg-red-50 text-[#DC2626] border-red-200';
    barColor = 'bg-[#DC2626]';
  } else if (normalized === 'medium') {
    badgeClasses = 'bg-amber-50 text-[#D97706] border-amber-200';
    barColor = 'bg-[#D97706]';
  } else if (normalized === 'low') {
    badgeClasses = 'bg-emerald-50 text-[#16A34A] border-emerald-200';
    barColor = 'bg-[#16A34A]';
  }

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs font-semibold px-2.5 py-1',
    lg: 'text-sm font-semibold px-3 py-1.5',
  }[size];

  return (
    <div className="inline-flex flex-col gap-1">
      <div className="inline-flex items-center gap-1.5">
        <span
          className={`inline-flex items-center rounded-full border ${sizeClasses} ${badgeClasses}`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full mr-1 ${barColor}`}
          />
          {risk}
          {probability !== undefined && (
            <span className="opacity-80 ml-1 font-normal">
              ({(probability * 100).toFixed(0)}%)
            </span>
          )}
        </span>
      </div>
      {showBar && probability !== undefined && (
        <div className="w-24 bg-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${Math.min(100, Math.max(0, probability * 100))}%` }}
          />
        </div>
      )}
    </div>
  );
};
