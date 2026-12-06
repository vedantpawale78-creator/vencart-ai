import React from 'react';
import { ExternalLink, RefreshCw, Database } from 'lucide-react';

export const DataReportPage: React.FC = () => {
  return (
    <div className="p-8 space-y-6 flex flex-col h-[calc(100vh-4rem)] animate-fade-in">
      {/* Header bar */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Database className="w-5 h-5 text-[#1F6F43]" />
            <span>Dataset Profiling & Exploratory Analysis</span>
          </h2>
          <p className="text-xs text-slate-500">
            Interactive YData Profiling report generated from historical vending transactions & telemetry
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/api/data-report"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 shadow-xs transition"
          >
            <span>Open in Full Tab</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>
      </div>

      {/* Embedded Iframe Container */}
      <div className="card-base bg-white flex-1 overflow-hidden flex flex-col border border-slate-200">
        <iframe
          src="/api/data-report"
          title="YData Profiling Report"
          className="w-full flex-1 border-0 rounded-b-xl"
        />
      </div>
    </div>
  );
};
