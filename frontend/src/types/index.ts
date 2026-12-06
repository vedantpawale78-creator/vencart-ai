export interface Machine {
  machine_id: string;
  location_type: 'office' | 'mall' | 'campus' | 'hospital' | string;
  city: 'Pune' | 'Mumbai' | 'Bengaluru' | 'Delhi' | string;
  name: string;
}

export interface Product {
  product_id: string;
  name: string;
  category: string;
  price: number;
}

export interface ModelMetrics {
  units_sold_model: {
    name: string;
    description: string;
    r2: number;
    mae: number;
    features_count: number;
  };
  stockout_classifier: {
    name: string;
    description: string;
    auc: number;
    risk_thresholds: {
      high: string;
      medium: string;
      low: string;
    };
  };
  sentiment_model: {
    name: string;
    classes: string[];
  };
  issue_model: {
    name: string;
    classes: string[];
  };
}

export interface MetaData {
  machines: Machine[];
  products: Product[];
  cities: string[];
  location_types: string[];
  model_metrics: ModelMetrics;
}

export interface FleetSummaryKPIs {
  revenue_30d: number;
  units_30d: number;
  stockout_rate_30d: number;
  high_risk_slots: number;
  complaints_30d: number;
  medium_risk_slots: number;
  low_risk_slots: number;
  total_slots: number;
  total_suggested_refills: number;
}

export interface RevenueSeriesItem {
  date: string;
  revenue: number;
  units: number;
}

export interface LocationRevenue {
  location_type: string;
  revenue: number;
  percentage: number;
}

export interface CityRevenue {
  city: string;
  revenue: number;
  percentage: number;
}

export interface SentimentCounts {
  positive: number;
  neutral: number;
  negative: number;
  total: number;
  positive_pct: number;
  negative_pct: number;
  neutral_pct: number;
}

export interface MachinePriority {
  machine_id: string;
  machine_name: string;
  city: string;
  location_type: string;
  high_risk_slots: number;
  medium_risk_slots: number;
  low_risk_slots: number;
  total_slots: number;
  total_refill_units: number;
  current_stock: number;
  total_capacity: number;
  stock_fill_pct: number;
  priority_rank: number;
  status: 'Critical' | 'Attention' | 'Normal';
}

export interface TopRevenueMachine {
  machine_id: string;
  city: string;
  location_type: string;
  revenue: number;
}

export interface FleetSummaryResponse {
  kpis: FleetSummaryKPIs;
  revenue_series_90d: RevenueSeriesItem[];
  revenue_by_location: LocationRevenue[];
  revenue_by_city: CityRevenue[];
  sentiment_counts: SentimentCounts;
  top_5_refill_machines: MachinePriority[];
  top_5_revenue_machines: TopRevenueMachine[];
}

export interface RestockSlot {
  machine_id: string;
  machine_name: string;
  product_id: string;
  product_name: string;
  product_category: string;
  location_type: string;
  city: string;
  day_of_week: number;
  is_weekend: number;
  is_holiday: number;
  month: number;
  temp_c: number;
  rain_mm: number;
  opening_stock: number;
  capacity: number;
  days_since_refill: number;
  price_inr: number;
  sales_lag_1: number;
  sales_avg_7d: number;
  predicted_units: number;
  stockout_prob: number;
  risk_band: 'High' | 'Medium' | 'Low';
  suggested_refill_units: number;
}

export interface RestockPlanResponse {
  summary: {
    total_slots: number;
    filtered_slots: number;
    high_risk_count: number;
    medium_risk_count: number;
    low_risk_count: number;
    total_suggested_refills: number;
  };
  slots: RestockSlot[];
  machine_priorities: MachinePriority[];
}

export interface SlotDefaults {
  machine_id: string;
  machine_name: string;
  product_id: string;
  product_name: string;
  location_type: string;
  city: string;
  day_of_week: number;
  is_weekend: number;
  is_holiday: number;
  month: number;
  temp_c: number;
  rain_mm: number;
  opening_stock: number;
  days_since_refill: number;
  price_inr: number;
  sales_lag_1: number;
  sales_avg_7d: number;
  capacity: number;
}

export interface ForecastInput {
  location_type: string;
  city: string;
  product_id: string;
  day_of_week: number;
  is_weekend: number;
  is_holiday: number;
  month: number;
  temp_c: number;
  rain_mm: number;
  opening_stock: number;
  days_since_refill: number;
  price_inr: number;
  sales_lag_1: number;
  sales_avg_7d: number;
}

export interface SimulationResult {
  predicted_units: number;
  stockout_probability: number;
  risk_band: 'High' | 'Medium' | 'Low';
  risk_color: string;
  product_name: string;
  opening_stock: number;
  recommendation: string;
}

export interface FeedbackPredictionResult {
  text: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
  issue: string | null;
  suggested_action: string;
}

export interface RecentFeedbackItem {
  feedback_id: string;
  date: string;
  machine_id: string;
  product_id: string | null;
  product_name: string;
  feedback_text: string;
  rating: number;
  actual_sentiment: string;
  actual_issue: string;
  predicted_sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
  predicted_issue: string | null;
  suggested_action: string;
}
