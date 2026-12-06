import React, { useState } from 'react';
import { Sparkles, Info, X, ShieldCheck } from 'lucide-react';
import { MetaData } from '../types';

interface HeaderProps {
  title: string;
  subtitle?: string;
  meta?: MetaData | null;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle, meta }) => {
  const [showModelModal, setShowModelModal] = useState(false);

  return (
    <>
      <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 sticky top-0 z-20">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">{title}</h1>
          {subtitle && <p className="text-xs text-slate-500 font-medium">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-3">
          {/* Active AI Models Badge */}
          <button
            onClick={() => setShowModelModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 shadow-sm transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1F6F43]" />
            <span>4 ML Models Active</span>
            <Info className="w-3 h-3 text-slate-400" />
          </button>

          {/* System Online Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 text-xs font-semibold text-[#1F6F43]">
            <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-ping"></span>
            <span>FastAPI Live</span>
          </div>
        </div>
      </header>

      {/* Model Specs Modal */}
      {showModelModal && meta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowModelModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#1F6F43] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Active Model Stack & Telemetry</h3>
                <p className="text-xs text-slate-500">
                  Pre-event lag features without leaky variables (no closing_stock, revenue_inr)
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-slate-800">1. units_sold_model_v2.pkl</h4>
                  <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-[#1F6F43] font-semibold">
                    RandomForestRegressor
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-2">
                  Predicts daily demand for machine × product. Trained on 14 strict non-leaky inputs.
                </p>
                <div className="flex gap-4 text-xs font-medium text-slate-700 bg-white p-2.5 rounded-lg border border-slate-100">
                  <span>
                    Held-out R²: <strong className="text-[#1F6F43]">~0.60</strong>
                  </span>
                  <span>
                    Held-out MAE: <strong className="text-[#1F6F43]">~2.2 units</strong>
                  </span>
                  <span>Features: 14</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-slate-800">2. stockout_classifier_v2.pkl</h4>
                  <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                    RandomForestClassifier
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-2">
                  Predicts probability of slot emptying within 3 days. Uses predict_proba[:,1].
                </p>
                <div className="flex gap-4 text-xs font-medium text-slate-700 bg-white p-2.5 rounded-lg border border-slate-100">
                  <span>
                    AUC Score: <strong className="text-blue-700">~0.89</strong>
                  </span>
                  <span>Risk: High (&ge;0.70), Medium (0.40–0.70), Low (&lt;0.40)</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-slate-800">3. sentiment_model.joblib</h4>
                  <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-semibold">
                    TF-IDF + LogisticRegression
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-2">
                  NLP classifier for raw text feedback. Outputs positive, neutral, or negative.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-slate-800">4. issue_model.joblib</h4>
                  <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                    Root-Cause Classifier
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-2">
                  Trained strictly on negative feedback. Maps complaints into out_of_stock, card_reader, product_stuck, expired, price, or other.
                </p>
              </div>
            </div>

            <div className="mt-5 text-right">
              <button
                onClick={() => setShowModelModal(false)}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold hover:bg-slate-700 transition"
              >
                Close Info
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
