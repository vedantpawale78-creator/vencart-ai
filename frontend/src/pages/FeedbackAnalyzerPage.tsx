import React, { useState, useEffect } from 'react';
import {
  MessageSquareText,
  Sparkles,
  Send,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Wrench,
  PackageX,
  CreditCard,
  Tag,
  Clock,
  ThumbsUp,
  Meh,
  ThumbsDown,
} from 'lucide-react';
import { api } from '../services/api';
import { FeedbackPredictionResult, RecentFeedbackItem } from '../types';
import { TableSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../context/ToastContext';

export const FeedbackAnalyzerPage: React.FC = () => {
  const { showToast } = useToast();
  const [inputText, setInputText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [prediction, setPrediction] = useState<FeedbackPredictionResult | null>(null);

  const [loadingRecent, setLoadingRecent] = useState(true);
  const [recentList, setRecentList] = useState<RecentFeedbackItem[]>([]);

  const exampleSentences = [
    'Slot empty again, please refill Pepsi immediately!',
    'Card reader not working, transaction failed 3 times.',
    'Product stuck in coil dispenser and didn’t drop.',
    'Sandwich expired yesterday, bad quality!',
    'Price is too expensive compared to the convenience store.',
    'Cold beverage was refreshing and payment was super fast.',
    'Machine worked fine, average experience.',
  ];

  useEffect(() => {
    fetchRecentFeedback();
  }, []);

  const fetchRecentFeedback = async () => {
    try {
      setLoadingRecent(true);
      const res = await api.getRecentFeedback(30);
      setRecentList(res.feedback);
    } catch (err: any) {
      showToast(err.message || 'Failed to load recent feedback', 'error');
    } finally {
      setLoadingRecent(false);
    }
  };

  const handleAnalyze = async (textToAnalyze?: string) => {
    const text = textToAnalyze || inputText;
    if (!text.trim()) {
      showToast('Please enter feedback text or pick an example sentence', 'info');
      return;
    }

    try {
      setAnalyzing(true);
      const res = await api.predictFeedback(text.trim());
      setPrediction(res);
      showToast('NLP classification completed', 'success');
    } catch (err: any) {
      showToast(err.message || 'Feedback prediction failed', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const getIssueBadge = (issue: string | null) => {
    if (!issue || issue === 'none') return null;

    const issueConfig: Record<string, { label: string; icon: any; color: string }> = {
      out_of_stock: { label: 'Out of Stock', icon: PackageX, color: 'bg-red-100 text-red-800 border-red-200' },
      card_reader: { label: 'Card Reader POS', icon: CreditCard, color: 'bg-amber-100 text-amber-800 border-amber-200' },
      product_stuck: { label: 'Dispenser Stuck', icon: Wrench, color: 'bg-orange-100 text-orange-800 border-orange-200' },
      expired: { label: 'Expired Product', icon: Clock, color: 'bg-purple-100 text-purple-800 border-purple-200' },
      price: { label: 'Pricing Issue', icon: Tag, color: 'bg-blue-100 text-blue-800 border-blue-200' },
      other: { label: 'Other Support Issue', icon: HelpCircle, color: 'bg-slate-100 text-slate-800 border-slate-200' },
    };

    const cfg = issueConfig[issue] || { label: issue, icon: AlertCircle, color: 'bg-slate-100 text-slate-700' };
    const Icon = cfg.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
        <Icon className="w-3.5 h-3.5" />
        <span>{cfg.label}</span>
      </span>
    );
  };

  const getSentimentBadge = (sentiment: string) => {
    if (sentiment === 'positive') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-[#16A34A] border border-emerald-200">
          <ThumbsUp className="w-3.5 h-3.5" />
          <span>Positive</span>
        </span>
      );
    }
    if (sentiment === 'negative') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-[#DC2626] border border-red-200">
          <ThumbsDown className="w-3.5 h-3.5" />
          <span>Negative</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
        <Meh className="w-3.5 h-3.5" />
        <span>Neutral</span>
      </span>
    );
  };

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Customer Feedback & NLP Issue Analyzer</h2>
        <p className="text-xs text-slate-500">
          Two-stage machine learning pipeline: Sentiment model detects polarity &rarr; Issue model isolates root-cause
        </p>
      </div>

      {/* Main Analyzer Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Interactive Input & Examples (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="card-base p-6 bg-white space-y-4">
            <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
              Enter Customer Review or Telemetry Incident Log
            </label>

            <textarea
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="e.g., Slot empty again, please refill Pepsi immediately or refund my money!"
              className="w-full text-sm p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1F6F43]/20 focus:border-[#1F6F43] transition resize-none text-slate-900"
            />

            {/* Clickable Example Prompts */}
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Clickable Test Examples:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {exampleSentences.map((example, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setInputText(example);
                      handleAnalyze(example);
                    }}
                    className="text-left text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 hover:text-[#1F6F43] hover:border-emerald-200 border border-slate-200/80 rounded-lg text-slate-700 transition"
                  >
                    &ldquo;{example}&rdquo;
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => handleAnalyze()}
                disabled={analyzing}
                className="px-6 py-2.5 bg-[#1F6F43] hover:bg-[#175936] text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-900/10 flex items-center gap-2 transition"
              >
                <Sparkles className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
                <span>{analyzing ? 'Analyzing with NLP...' : 'Classify Sentiment & Root Cause'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Output Diagnostic (5 Cols) */}
        <div className="lg:col-span-5">
          {prediction ? (
            <div className="card-base p-6 bg-white space-y-5 animate-fade-in">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Model Diagnostic Output
                </span>
                <p className="text-xs font-medium text-slate-500 italic mt-0.5 line-clamp-2">
                  &ldquo;{prediction.text}&rdquo;
                </p>
              </div>

              {/* Polarity & Confidence */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-500 block mb-1">Sentiment Polarity</span>
                  {getSentimentBadge(prediction.sentiment)}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-500 block mb-1">Model Confidence</span>
                  <div className="text-xl font-extrabold text-slate-900">
                    {(prediction.confidence * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Issue Type if Negative */}
              {prediction.sentiment === 'negative' && (
                <div className="p-4 rounded-xl bg-red-50/70 border border-red-200">
                  <span className="text-xs font-bold text-red-900 uppercase tracking-wider block mb-1.5">
                    Isolated Issue Root Cause
                  </span>
                  <div>{getIssueBadge(prediction.issue)}</div>
                </div>
              )}

              {/* Suggested Operational Action */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#1F6F43] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-bold text-[#1F6F43] uppercase tracking-wider block mb-1">
                      Automated Operational Action
                    </span>
                    <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                      {prediction.suggested_action}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="card-base p-8 text-center bg-white flex flex-col items-center justify-center min-h-[260px]">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <MessageSquareText className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">NLP Engine Ready</h4>
              <p className="text-xs text-slate-500 max-w-xs">
                Select an example or paste custom customer telemetry text to see live classification.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Table of Recent Feedback */}
      <div className="card-base bg-white overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Customer Reviews & Model Labels</h3>
            <p className="text-xs text-slate-500">
              Evaluated with sentiment_model.joblib & issue_model.joblib
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-600">
            Showing latest {recentList.length} feedback items
          </span>
        </div>

        {loadingRecent ? (
          <TableSkeleton rows={8} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Date / Machine</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Customer Review</th>
                  <th className="py-3 px-3 text-center">Predicted Sentiment</th>
                  <th className="py-3 px-3 text-center">Confidence</th>
                  <th className="py-3 px-4 text-center">Issue Category</th>
                  <th className="py-3 px-4">Suggested Operational Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentList.map((item) => (
                  <tr key={item.feedback_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{item.machine_id}</div>
                      <div className="text-[11px] text-slate-400">{item.date}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {item.product_name || item.product_id || 'Fleet Generic'}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-slate-700 italic line-clamp-2">&ldquo;{item.feedback_text}&rdquo;</p>
                    </td>
                    <td className="py-3 px-3 text-center">{getSentimentBadge(item.predicted_sentiment)}</td>
                    <td className="py-3 px-3 text-center font-bold text-slate-700">
                      {(item.confidence * 100).toFixed(0)}%
                    </td>
                    <td className="py-3 px-4 text-center">
                      {item.predicted_issue ? getIssueBadge(item.predicted_issue) : (
                        <span className="text-slate-400 text-[11px]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {item.suggested_action}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
