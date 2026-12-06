import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto py-5 px-8 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-3">
      <div>
        <p className="font-medium text-slate-600">
          Demo built on simulated data. Model accuracy is from a held-out month.
        </p>
      </div>
      <div className="flex items-center gap-4 text-[11px] text-slate-400">
        <span>Ven-Cart AI v2.0</span>
        <span>•</span>
        <span>FastAPI + scikit-learn 1.8.0</span>
        <span>•</span>
        <span>Vite React</span>
      </div>
    </footer>
  );
};
