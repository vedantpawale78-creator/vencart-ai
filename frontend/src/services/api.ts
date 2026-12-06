import type {
  MetaData,
  FleetSummaryResponse,
  RestockPlanResponse,
  SlotDefaults,
  ForecastInput,
  SimulationResult,
  FeedbackPredictionResult,
  RecentFeedbackItem,
} from '../types';

const API_BASE = '/api';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errorDetail = 'Network request failed';
    try {
      const errorJson = await res.json();
      if (typeof errorJson.detail === 'string') {
        errorDetail = errorJson.detail;
      } else if (Array.isArray(errorJson.detail)) {
        errorDetail = errorJson.detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ');
      }
    } catch {
      errorDetail = `HTTP ${res.status}: ${res.statusText}`;
    }
    throw new Error(errorDetail);
  }
  return res.json();
}

export const api = {
  getMeta: async (): Promise<MetaData> => {
    const res = await fetch(`${API_BASE}/meta`);
    return handleResponse<MetaData>(res);
  },

  getFleetSummary: async (): Promise<FleetSummaryResponse> => {
    const res = await fetch(`${API_BASE}/fleet/summary`);
    return handleResponse<FleetSummaryResponse>(res);
  },

  getRestockPlan: async (params?: {
    risk?: string;
    machine_id?: string;
    search?: string;
  }): Promise<RestockPlanResponse> => {
    const query = new URLSearchParams();
    if (params?.risk && params.risk !== 'All') query.append('risk', params.risk);
    if (params?.machine_id && params.machine_id !== 'All') query.append('machine_id', params.machine_id);
    if (params?.search) query.append('search', params.search);

    const queryString = query.toString();
    const url = `${API_BASE}/fleet/restock-plan${queryString ? `?${queryString}` : ''}`;
    const res = await fetch(url);
    return handleResponse<RestockPlanResponse>(res);
  },

  getSlotDefaults: async (machineId: string, productId: string): Promise<SlotDefaults> => {
    const res = await fetch(
      `${API_BASE}/slot-defaults?machine_id=${encodeURIComponent(machineId)}&product_id=${encodeURIComponent(productId)}`
    );
    return handleResponse<SlotDefaults>(res);
  },

  predictDemand: async (input: ForecastInput): Promise<{ predicted_units: number }> => {
    const res = await fetch(`${API_BASE}/predict/demand`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return handleResponse<{ predicted_units: number }>(res);
  },

  predictStockout: async (
    input: ForecastInput
  ): Promise<{ stockout_probability: number; risk_band: 'High' | 'Medium' | 'Low'; risk_color: string }> => {
    const res = await fetch(`${API_BASE}/predict/stockout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return handleResponse<{
      stockout_probability: number;
      risk_band: 'High' | 'Medium' | 'Low';
      risk_color: string;
    }>(res);
  },

  simulateForecast: async (input: ForecastInput): Promise<SimulationResult> => {
    const res = await fetch(`${API_BASE}/predict/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return handleResponse<SimulationResult>(res);
  },

  predictFeedback: async (text: string): Promise<FeedbackPredictionResult> => {
    const res = await fetch(`${API_BASE}/predict/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    return handleResponse<FeedbackPredictionResult>(res);
  },

  getRecentFeedback: async (limit: number = 50): Promise<{ count: number; feedback: RecentFeedbackItem[] }> => {
    const res = await fetch(`${API_BASE}/feedback/recent?limit=${limit}`);
    return handleResponse<{ count: number; feedback: RecentFeedbackItem[] }>(res);
  },
};
