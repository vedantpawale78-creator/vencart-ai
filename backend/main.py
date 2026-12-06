import os
from pathlib import Path
from typing import Dict, List, Optional
import numpy as np
import pandas as pd
import joblib
from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field, field_validator

# Base Paths
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"

# Reference Products dictionary
PRODUCT_METADATA: Dict[str, Dict[str, any]] = {
    "P01": {"name": "Coca-Cola 300ml", "category": "Beverages", "price": 30.0},
    "P02": {"name": "Pepsi 300ml", "category": "Beverages", "price": 30.0},
    "P03": {"name": "Bisleri Water 1L", "category": "Water", "price": 20.0},
    "P04": {"name": "Iced Tea 250ml", "category": "Beverages", "price": 35.0},
    "P05": {"name": "Frooti Mango 200ml", "category": "Juices", "price": 20.0},
    "P06": {"name": "Monster Energy 350ml", "category": "Energy Drinks", "price": 110.0},
    "P07": {"name": "Lays Classic", "category": "Snacks", "price": 20.0},
    "P08": {"name": "Kurkure Masala", "category": "Snacks", "price": 20.0},
    "P09": {"name": "Dairy Milk", "category": "Chocolates", "price": 40.0},
    "P10": {"name": "Oreo Biscuits", "category": "Biscuits", "price": 30.0},
    "P11": {"name": "Protein Bar", "category": "Healthy Snacks", "price": 90.0},
    "P12": {"name": "Veg Sandwich", "category": "Fresh Food", "price": 60.0},
    "P13": {"name": "Fruit Cup", "category": "Fresh Food", "price": 50.0},
}

SUGGESTED_ACTIONS = {
    "out_of_stock": "Dispatch restock team immediately & log inventory replenishment",
    "card_reader": "Send hardware technician to inspect POS terminal & card reader",
    "product_stuck": "Inspect dispenser coil mechanism & clear drop chute blockage",
    "expired": "Quarantine slot & conduct immediate batch expiry date audit",
    "price": "Review pricing tier with category manager against local retail",
    "other": "Route to customer support operations for investigation",
}

app = FastAPI(
    title="Ven-Cart AI Backend",
    description="AI restock and demand dashboard for vending machine fleets",
    version="2.0.0",
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage loaded once at startup
app_state: Dict[str, any] = {}


def load_assets():
    """Load the 4 scikit-learn models and CSV datasets into memory once at startup."""
    print("Loading models and datasets...")

    # Load models
    units_model_path = MODELS_DIR / "units_sold_model_v2.pkl"
    stockout_model_path = MODELS_DIR / "stockout_classifier_v2.pkl"
    sentiment_model_path = MODELS_DIR / "sentiment_model.joblib"
    issue_model_path = MODELS_DIR / "issue_model.joblib"

    app_state["units_model"] = joblib.load(units_model_path)
    app_state["stockout_model"] = joblib.load(stockout_model_path)
    app_state["sentiment_model"] = joblib.load(sentiment_model_path)
    app_state["issue_model"] = joblib.load(issue_model_path)

    # Load CSV data
    df_sales = pd.read_csv(DATA_DIR / "daily_sales.csv")
    df_feedback = pd.read_csv(DATA_DIR / "feedback.csv")
    df_refills = pd.read_csv(DATA_DIR / "refills.csv")

    df_sales["date_dt"] = pd.to_datetime(df_sales["date"])
    df_feedback["date_dt"] = pd.to_datetime(df_feedback["date"])
    if "date" in df_refills.columns:
        df_refills["date_dt"] = pd.to_datetime(df_refills["date"])

    app_state["df_sales"] = df_sales
    app_state["df_feedback"] = df_feedback
    app_state["df_refills"] = df_refills

    # Pre-derive machines
    machine_locs = (
        df_sales[["machine_id", "location_type", "city"]]
        .drop_duplicates()
        .sort_values("machine_id")
    )
    machines = []
    for _, row in machine_locs.iterrows():
        mid = row["machine_id"]
        loc = row["location_type"]
        city = row["city"]
        machines.append({
            "machine_id": mid,
            "location_type": loc,
            "city": city,
            "name": f"{mid} ({city.capitalize()} - {loc.capitalize()})",
        })
    app_state["machines"] = machines
    app_state["machine_map"] = {m["machine_id"]: m for m in machines}

    # Precalculate capacities per (machine_id, product_id)
    app_state["capacities"] = (
        df_sales.groupby(["machine_id", "product_id"])["opening_stock"].max().to_dict()
    )

    # Precompute Restock Plan
    compute_restock_plan()
    print("Startup complete. Restock plan generated.")


def compute_restock_plan():
    """Score every machine x product slot using the last row as today and next day as forecast."""
    df_sales: pd.DataFrame = app_state["df_sales"]
    units_model = app_state["units_model"]
    stockout_model = app_state["stockout_model"]
    capacities = app_state["capacities"]

    max_date = df_sales["date_dt"].max()
    next_date = max_date + pd.Timedelta(days=1)
    day_of_week = next_date.dayofweek
    month = next_date.month
    is_weekend = 1 if day_of_week in [5, 6] else 0
    is_holiday = 0

    # City 7-day average weather
    last_7d_date = max_date - pd.Timedelta(days=6)
    df_last_7d = df_sales[df_sales["date_dt"] >= last_7d_date]
    city_weather = (
        df_last_7d.groupby("city")[["temp_c", "rain_mm"]].mean().to_dict("index")
    )

    # Last 7 days units sold for each pair
    pair_7d_mean = (
        df_last_7d.groupby(["machine_id", "product_id"])["units_sold"].mean().to_dict()
    )

    # Last row for each pair
    df_sorted = df_sales.sort_values("date")
    last_rows = df_sorted.groupby(["machine_id", "product_id"]).last().reset_index()

    plan_rows = []
    for _, r in last_rows.iterrows():
        m_id = r["machine_id"]
        p_id = r["product_id"]
        loc_type = r["location_type"]
        city = r["city"]
        opening_stock = float(r["closing_stock"])
        days_since_refill = float(r["days_since_refill"] + 1)
        price_inr = float(r["price_inr"])
        sales_lag_1 = float(r["units_sold"])
        sales_avg_7d = float(pair_7d_mean.get((m_id, p_id), r["units_sold"]))
        w = city_weather.get(city, {"temp_c": 28.0, "rain_mm": 0.0})
        cap = float(capacities.get((m_id, p_id), 30))

        p_info = PRODUCT_METADATA.get(
            p_id, {"name": p_id, "category": "General", "price": price_inr}
        )

        plan_rows.append({
            "machine_id": m_id,
            "machine_name": f"{m_id} ({city} - {loc_type})",
            "product_id": p_id,
            "product_name": p_info["name"],
            "product_category": p_info["category"],
            "location_type": loc_type,
            "city": city,
            "day_of_week": day_of_week,
            "is_weekend": is_weekend,
            "is_holiday": is_holiday,
            "month": month,
            "temp_c": round(float(w["temp_c"]), 1),
            "rain_mm": round(float(w["rain_mm"]), 1),
            "opening_stock": opening_stock,
            "capacity": cap,
            "days_since_refill": days_since_refill,
            "price_inr": price_inr,
            "sales_lag_1": sales_lag_1,
            "sales_avg_7d": round(sales_avg_7d, 2),
        })

    df_plan = pd.DataFrame(plan_rows)
    feature_cols = [
        "location_type",
        "city",
        "product_id",
        "day_of_week",
        "is_weekend",
        "is_holiday",
        "month",
        "temp_c",
        "rain_mm",
        "opening_stock",
        "days_since_refill",
        "price_inr",
        "sales_lag_1",
        "sales_avg_7d",
    ]

    pred_units = units_model.predict(df_plan[feature_cols])
    pred_stockout = stockout_model.predict_proba(df_plan[feature_cols])[:, 1]

    df_plan["predicted_units"] = np.round(np.maximum(0.0, pred_units), 1)
    df_plan["stockout_prob"] = np.round(pred_stockout, 3)
    df_plan["risk_band"] = np.where(
        df_plan["stockout_prob"] >= 0.70,
        "High",
        np.where(df_plan["stockout_prob"] >= 0.40, "Medium", "Low"),
    )
    df_plan["suggested_refill_units"] = np.maximum(
        0, (df_plan["capacity"] - df_plan["opening_stock"]).astype(int)
    )

    # Sort plan by stockout_prob descending
    df_plan = df_plan.sort_values(
        by=["stockout_prob", "suggested_refill_units"], ascending=[False, False]
    )

    # Machine Priority Ranking
    mach_priority = []
    grouped = df_plan.groupby("machine_id")
    for m_id, grp in grouped:
        high_cnt = int((grp["risk_band"] == "High").sum())
        med_cnt = int((grp["risk_band"] == "Medium").sum())
        low_cnt = int((grp["risk_band"] == "Low").sum())
        total_refill = int(grp["suggested_refill_units"].sum())
        curr_stock = int(grp["opening_stock"].sum())
        tot_cap = int(grp["capacity"].sum())
        first_row = grp.iloc[0]
        mach_priority.append({
            "machine_id": m_id,
            "machine_name": first_row["machine_name"],
            "city": first_row["city"],
            "location_type": first_row["location_type"],
            "high_risk_slots": high_cnt,
            "medium_risk_slots": med_cnt,
            "low_risk_slots": low_cnt,
            "total_slots": len(grp),
            "total_refill_units": total_refill,
            "current_stock": curr_stock,
            "total_capacity": tot_cap,
            "stock_fill_pct": round((curr_stock / tot_cap * 100) if tot_cap else 0, 1),
        })

    # Sort machine priority by high_risk_slots desc, then total_refill_units desc
    mach_priority.sort(
        key=lambda x: (x["high_risk_slots"], x["total_refill_units"]), reverse=True
    )
    for idx, item in enumerate(mach_priority):
        item["priority_rank"] = idx + 1
        if item["high_risk_slots"] >= 4:
            item["status"] = "Critical"
        elif item["high_risk_slots"] >= 1:
            item["status"] = "Attention"
        else:
            item["status"] = "Normal"

    app_state["restock_plan_df"] = df_plan
    app_state["restock_plan_list"] = df_plan.to_dict(orient="records")
    app_state["machine_priorities"] = mach_priority


@app.on_event("startup")
def startup_event():
    load_assets()


# --- Pydantic Request Models ---
class DemandStockoutInput(BaseModel):
    location_type: str = Field(
        ...,
        description="office, mall, campus, hospital",
        examples=["office"],
    )
    city: str = Field(
        ...,
        description="Pune, Mumbai, Bengaluru, Delhi",
        examples=["Pune"],
    )
    product_id: str = Field(
        ...,
        description="Product ID (P01-P13)",
        examples=["P01"],
    )
    day_of_week: int = Field(
        ..., ge=0, le=6, description="0=Mon ... 6=Sun", examples=[0]
    )
    is_weekend: int = Field(..., ge=0, le=1, description="0 or 1", examples=[0])
    is_holiday: int = Field(..., ge=0, le=1, description="0 or 1", examples=[0])
    month: int = Field(..., ge=1, le=12, description="1-12", examples=[10])
    temp_c: float = Field(..., description="Temperature in Celsius", examples=[28.5])
    rain_mm: float = Field(
        ..., ge=0.0, description="Rainfall in millimeters", examples=[0.0]
    )
    opening_stock: float = Field(
        ..., ge=0.0, description="Opening stock units", examples=[25.0]
    )
    days_since_refill: float = Field(
        ..., ge=0.0, description="Days since last refill", examples=[3.0]
    )
    price_inr: float = Field(
        ..., gt=0.0, description="Product price in INR", examples=[30.0]
    )
    sales_lag_1: float = Field(
        ..., ge=0.0, description="Units sold yesterday", examples=[5.0]
    )
    sales_avg_7d: float = Field(
        ..., ge=0.0, description="Average daily units over last 7 days", examples=[6.2]
    )

    @field_validator("location_type")
    @classmethod
    def validate_location(cls, v: str) -> str:
        valid = ["office", "mall", "campus", "hospital"]
        if v.lower() not in valid:
            raise ValueError(
                f"location_type must be one of {valid}. Received: '{v}'"
            )
        return v.lower()

    @field_validator("city")
    @classmethod
    def validate_city(cls, v: str) -> str:
        valid = ["Pune", "Mumbai", "Bengaluru", "Delhi"]
        # Match case-insensitively to valid cities
        for c in valid:
            if c.lower() == v.lower():
                return c
        raise ValueError(f"city must be one of {valid}. Received: '{v}'")

    @field_validator("product_id")
    @classmethod
    def validate_product(cls, v: str) -> str:
        v_upper = v.upper()
        if v_upper not in PRODUCT_METADATA:
            raise ValueError(
                f"product_id must be between P01 and P13. Received: '{v}'"
            )
        return v_upper

    def to_df(self) -> pd.DataFrame:
        return pd.DataFrame([{
            "location_type": self.location_type,
            "city": self.city,
            "product_id": self.product_id,
            "day_of_week": self.day_of_week,
            "is_weekend": self.is_weekend,
            "is_holiday": self.is_holiday,
            "month": self.month,
            "temp_c": self.temp_c,
            "rain_mm": self.rain_mm,
            "opening_stock": self.opening_stock,
            "days_since_refill": self.days_since_refill,
            "price_inr": self.price_inr,
            "sales_lag_1": self.sales_lag_1,
            "sales_avg_7d": self.sales_avg_7d,
        }])


class FeedbackInput(BaseModel):
    text: str = Field(
        ...,
        min_length=1,
        max_length=1000,
        description="Feedback text to classify",
        examples=["The machine is out of Coca-Cola! Please restock soon."],
    )


# --- API Routes ---


@app.get("/api/meta")
def get_metadata():
    """Return fleet machines, product catalogue, cities, location types, and model metrics."""
    products_list = [
        {
            "product_id": pid,
            "name": p["name"],
            "category": p["category"],
            "price": p["price"],
        }
        for pid, p in PRODUCT_METADATA.items()
    ]

    return {
        "machines": app_state["machines"],
        "products": products_list,
        "cities": ["Bengaluru", "Delhi", "Mumbai", "Pune"],
        "location_types": ["campus", "hospital", "mall", "office"],
        "model_metrics": {
            "units_sold_model": {
                "name": "units_sold_model_v2 (RandomForestRegressor Pipeline)",
                "description": "Predicts next-day unit sales without leaky closing stock or simulated columns",
                "r2": 0.60,
                "mae": 2.2,
                "features_count": 14,
            },
            "stockout_classifier": {
                "name": "stockout_classifier_v2 (RandomForestClassifier Pipeline)",
                "description": "Estimates 3-day stockout probability using pre-event lag and telemetry features",
                "auc": 0.89,
                "risk_thresholds": {
                    "high": ">= 0.70 (Red #DC2626)",
                    "medium": "0.40 - 0.70 (Amber #D97706)",
                    "low": "< 0.40 (Green #16A34A)",
                },
            },
            "sentiment_model": {
                "name": "sentiment_model (LogisticRegression + TF-IDF)",
                "classes": ["positive", "neutral", "negative"],
            },
            "issue_model": {
                "name": "issue_model (Trained on negative feedback)",
                "classes": [
                    "card_reader",
                    "expired",
                    "other",
                    "out_of_stock",
                    "price",
                    "product_stuck",
                ],
            },
        },
    }


@app.post("/api/predict/demand")
def predict_demand(input_data: DemandStockoutInput):
    """Predict expected units sold using units_sold_model_v2."""
    units_model = app_state.get("units_model")
    if not units_model:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model not loaded yet",
        )

    df_row = input_data.to_df()
    pred_val = float(units_model.predict(df_row)[0])
    pred_units = max(0.0, round(pred_val, 1))

    return {
        "predicted_units": pred_units,
        "input_summary": {
            "product_id": input_data.product_id,
            "location_type": input_data.location_type,
            "city": input_data.city,
            "opening_stock": input_data.opening_stock,
            "sales_lag_1": input_data.sales_lag_1,
            "sales_avg_7d": input_data.sales_avg_7d,
        },
    }


@app.post("/api/predict/stockout")
def predict_stockout(input_data: DemandStockoutInput):
    """Predict 3-day stockout risk and probability using stockout_classifier_v2."""
    stockout_model = app_state.get("stockout_model")
    if not stockout_model:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model not loaded yet",
        )

    df_row = input_data.to_df()
    proba = float(stockout_model.predict_proba(df_row)[0, 1])
    proba_rounded = round(proba, 3)

    if proba_rounded >= 0.70:
        risk_band = "High"
        risk_color = "#DC2626"
    elif proba_rounded >= 0.40:
        risk_band = "Medium"
        risk_color = "#D97706"
    else:
        risk_band = "Low"
        risk_color = "#16A34A"

    return {
        "stockout_probability": proba_rounded,
        "risk_band": risk_band,
        "risk_color": risk_color,
    }


@app.post("/api/predict/simulate")
def predict_both_what_if(input_data: DemandStockoutInput):
    """Simulate both demand forecast and stockout risk for what-if scenarios."""
    units_model = app_state.get("units_model")
    stockout_model = app_state.get("stockout_model")
    if not units_model or not stockout_model:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Models not loaded yet",
        )

    df_row = input_data.to_df()
    pred_val = float(units_model.predict(df_row)[0])
    predicted_units = max(0.0, round(pred_val, 1))

    proba = float(stockout_model.predict_proba(df_row)[0, 1])
    proba_rounded = round(proba, 3)

    if proba_rounded >= 0.70:
        risk_band = "High"
        risk_color = "#DC2626"
    elif proba_rounded >= 0.40:
        risk_band = "Medium"
        risk_color = "#D97706"
    else:
        risk_band = "Low"
        risk_color = "#16A34A"

    # Dynamic recommendation formulation
    p_info = PRODUCT_METADATA.get(input_data.product_id, {})
    p_name = p_info.get("name", input_data.product_id)

    curr_stock = input_data.opening_stock
    if risk_band == "High":
        if curr_stock <= predicted_units:
            rec = f"Critical risk! Current stock ({int(curr_stock)}) is below projected demand ({predicted_units}). Dispatch restock urgently."
        else:
            rec = f"High stockout probability ({round(proba_rounded*100, 1)}%) within 3 days. Schedule refill within 24 hours."
    elif risk_band == "Medium":
        rec = f"Moderate stockout risk ({round(proba_rounded*100, 1)}%). Monitor replenishment cycle; refill during next scheduled route."
    else:
        rec = f"Healthy inventory level. Slot has sufficient buffer ({int(curr_stock)} units) against demand ({predicted_units} units/day)."

    return {
        "predicted_units": predicted_units,
        "stockout_probability": proba_rounded,
        "risk_band": risk_band,
        "risk_color": risk_color,
        "product_name": p_name,
        "opening_stock": curr_stock,
        "recommendation": rec,
    }


@app.post("/api/predict/feedback")
def predict_feedback(input_data: FeedbackInput):
    """Analyze customer feedback text for sentiment, confidence, and issue category."""
    text = input_data.text.strip()
    if not text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Feedback text cannot be empty.",
        )

    sent_model = app_state.get("sentiment_model")
    issue_model = app_state.get("issue_model")
    if not sent_model or not issue_model:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Feedback models not loaded yet",
        )

    # Sentiment prediction
    pred_sent = str(sent_model.predict([text])[0])
    probas = sent_model.predict_proba([text])[0]
    confidence = round(float(np.max(probas)), 3)

    issue = None
    suggested_action = None

    if pred_sent == "negative":
        # Only call issue_model when sentiment is negative
        issue = str(issue_model.predict([text])[0])
        suggested_action = SUGGESTED_ACTIONS.get(
            issue, "Review feedback in customer support operations queue"
        )
    elif pred_sent == "positive":
        suggested_action = "Customer satisfied — log feedback into loyalty rewards."
    else:
        suggested_action = (
            "Neutral customer comment — monitor telemetry for service quality."
        )

    return {
        "text": text,
        "sentiment": pred_sent,
        "confidence": confidence,
        "issue": issue,
        "suggested_action": suggested_action,
    }


@app.get("/api/slot-defaults")
def get_slot_defaults(
    machine_id: str = Query(..., description="e.g. M001"),
    product_id: str = Query(..., description="e.g. P01"),
):
    """Retrieve the latest slot telemetry to prefill the what-if forecast form."""
    df_sales: pd.DataFrame = app_state.get("df_sales")
    if df_sales is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Data not loaded"
        )

    mid = machine_id.upper()
    pid = product_id.upper()

    mach_info = app_state["machine_map"].get(mid)
    if not mach_info:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Machine {machine_id} not found",
        )
    if pid not in PRODUCT_METADATA:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Product {product_id} not found",
        )

    # Filter sales data for this pair
    sub = df_sales[
        (df_sales["machine_id"] == mid) & (df_sales["product_id"] == pid)
    ].sort_values("date")

    max_date = df_sales["date_dt"].max()
    next_date = max_date + pd.Timedelta(days=1)
    day_of_week = next_date.dayofweek
    month = next_date.month
    is_weekend = 1 if day_of_week in [5, 6] else 0
    is_holiday = 0

    # City weather
    last_7d_date = max_date - pd.Timedelta(days=6)
    city_recent = df_sales[
        (df_sales["city"] == mach_info["city"])
        & (df_sales["date_dt"] >= last_7d_date)
    ]
    mean_temp = (
        float(city_recent["temp_c"].mean()) if not city_recent.empty else 28.0
    )
    mean_rain = (
        float(city_recent["rain_mm"].mean()) if not city_recent.empty else 0.0
    )

    p_meta = PRODUCT_METADATA[pid]

    if not sub.empty:
        last_row = sub.iloc[-1]
        last_7_sub = sub[sub["date_dt"] >= last_7d_date]
        sales_avg_7d = (
            float(last_7_sub["units_sold"].mean())
            if not last_7_sub.empty
            else float(last_row["units_sold"])
        )

        return {
            "machine_id": mid,
            "machine_name": mach_info["name"],
            "product_id": pid,
            "product_name": p_meta["name"],
            "location_type": mach_info["location_type"],
            "city": mach_info["city"],
            "day_of_week": day_of_week,
            "is_weekend": is_weekend,
            "is_holiday": is_holiday,
            "month": month,
            "temp_c": round(mean_temp, 1),
            "rain_mm": round(mean_rain, 1),
            "opening_stock": float(last_row["closing_stock"]),
            "days_since_refill": float(last_row["days_since_refill"] + 1),
            "price_inr": float(last_row["price_inr"]),
            "sales_lag_1": float(last_row["units_sold"]),
            "sales_avg_7d": round(sales_avg_7d, 2),
            "capacity": float(app_state["capacities"].get((mid, pid), 30)),
        }
    else:
        # Fallback if machine doesn't stock this product
        return {
            "machine_id": mid,
            "machine_name": mach_info["name"],
            "product_id": pid,
            "product_name": p_meta["name"],
            "location_type": mach_info["location_type"],
            "city": mach_info["city"],
            "day_of_week": day_of_week,
            "is_weekend": is_weekend,
            "is_holiday": is_holiday,
            "month": month,
            "temp_c": round(mean_temp, 1),
            "rain_mm": round(mean_rain, 1),
            "opening_stock": 20.0,
            "days_since_refill": 2.0,
            "price_inr": p_meta["price"],
            "sales_lag_1": 4.0,
            "sales_avg_7d": 4.5,
            "capacity": 30.0,
        }


@app.get("/api/fleet/summary")
def get_fleet_summary():
    """Compute 30-day KPIs, 90-day revenue curve, location revenue, sentiment distribution, and top machines."""
    df_sales: pd.DataFrame = app_state["df_sales"]
    df_feedback: pd.DataFrame = app_state["df_feedback"]
    restock_plan = app_state["restock_plan_df"]
    machine_priorities = app_state["machine_priorities"]

    max_date = df_sales["date_dt"].max()
    d30_date = max_date - pd.Timedelta(days=29)
    d90_date = max_date - pd.Timedelta(days=89)

    s30 = df_sales[df_sales["date_dt"] >= d30_date]
    s90 = df_sales[df_sales["date_dt"] >= d90_date]
    f30 = df_feedback[df_feedback["date_dt"] >= d30_date]

    rev_30d = float(s30["revenue_inr"].sum())
    units_30d = int(s30["units_sold"].sum())
    stockout_rate_30d = round(float((s30["stockout_flag"] == 1).mean() * 100), 2)
    complaints_30d = int((f30["sentiment_label"] == "negative").sum())

    high_risk_slots_count = int((restock_plan["risk_band"] == "High").sum())
    med_risk_slots_count = int((restock_plan["risk_band"] == "Medium").sum())
    low_risk_slots_count = int((restock_plan["risk_band"] == "Low").sum())
    total_suggested_refills = int(restock_plan["suggested_refill_units"].sum())

    # 90-day daily aggregated revenue series
    daily_90 = (
        s90.groupby("date")
        .agg(revenue=("revenue_inr", "sum"), units=("units_sold", "sum"))
        .reset_index()
    )
    revenue_series_90d = daily_90.to_dict(orient="records")

    # Revenue by Location Type (last 30d)
    rev_by_location = (
        s30.groupby("location_type")["revenue_inr"]
        .sum()
        .reset_index()
        .rename(columns={"revenue_inr": "revenue"})
    )
    rev_by_location["percentage"] = (
        round(rev_by_location["revenue"] / rev_30d * 100, 1)
        if rev_30d > 0
        else 0
    )
    rev_by_location_list = rev_by_location.to_dict(orient="records")

    # Revenue by City (last 30d)
    rev_by_city = (
        s30.groupby("city")["revenue_inr"]
        .sum()
        .reset_index()
        .rename(columns={"revenue_inr": "revenue"})
    )
    rev_by_city["percentage"] = (
        round(rev_by_city["revenue"] / rev_30d * 100, 1)
        if rev_30d > 0
        else 0
    )

    # Sentiment counts
    sent_counts_raw = df_feedback["sentiment_label"].value_counts().to_dict()
    total_feedbacks = len(df_feedback)
    sentiment_counts = {
        "positive": int(sent_counts_raw.get("positive", 0)),
        "neutral": int(sent_counts_raw.get("neutral", 0)),
        "negative": int(sent_counts_raw.get("negative", 0)),
        "total": total_feedbacks,
        "positive_pct": round(sent_counts_raw.get("positive", 0) / total_feedbacks * 100, 1),
        "negative_pct": round(sent_counts_raw.get("negative", 0) / total_feedbacks * 100, 1),
        "neutral_pct": round(sent_counts_raw.get("neutral", 0) / total_feedbacks * 100, 1),
    }

    # Top 5 Machines Needing Restock (from priority ranking)
    top_5_refill = machine_priorities[:5]

    # Top 5 Revenue Machines (last 30d)
    mach_rev_30 = (
        s30.groupby("machine_id")["revenue_inr"]
        .sum()
        .sort_values(ascending=False)
        .head(5)
        .reset_index()
    )
    top_5_revenue = []
    for _, r in mach_rev_30.iterrows():
        mid = r["machine_id"]
        info = app_state["machine_map"].get(mid, {})
        top_5_revenue.append({
            "machine_id": mid,
            "city": info.get("city", "N/A"),
            "location_type": info.get("location_type", "N/A"),
            "revenue": float(r["revenue_inr"]),
        })

    return {
        "kpis": {
            "revenue_30d": rev_30d,
            "units_30d": units_30d,
            "stockout_rate_30d": stockout_rate_30d,
            "high_risk_slots": high_risk_slots_count,
            "complaints_30d": complaints_30d,
            "medium_risk_slots": med_risk_slots_count,
            "low_risk_slots": low_risk_slots_count,
            "total_slots": len(restock_plan),
            "total_suggested_refills": total_suggested_refills,
        },
        "revenue_series_90d": revenue_series_90d,
        "revenue_by_location": rev_by_location_list,
        "revenue_by_city": rev_by_city.to_dict(orient="records"),
        "sentiment_counts": sentiment_counts,
        "top_5_refill_machines": top_5_refill,
        "top_5_revenue_machines": top_5_revenue,
    }


@app.get("/api/fleet/restock-plan")
def get_restock_plan(
    risk: Optional[str] = Query(None, description="High, Medium, Low"),
    machine_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    """Retrieve full AI Restock Plan across all machine-product slots with priority rankings."""
    plan_list = app_state["restock_plan_list"]
    machine_priorities = app_state["machine_priorities"]

    filtered = plan_list
    if risk:
        r_clean = risk.strip().capitalize()
        filtered = [row for row in filtered if row["risk_band"] == r_clean]

    if machine_id:
        m_clean = machine_id.strip().upper()
        filtered = [row for row in filtered if row["machine_id"] == m_clean]

    if search:
        s_clean = search.strip().lower()
        filtered = [
            row
            for row in filtered
            if s_clean in row["machine_id"].lower()
            or s_clean in row["product_name"].lower()
            or s_clean in row["city"].lower()
            or s_clean in row["location_type"].lower()
            or s_clean in row["product_id"].lower()
        ]

    summary = {
        "total_slots": len(app_state["restock_plan_list"]),
        "filtered_slots": len(filtered),
        "high_risk_count": int(
            (app_state["restock_plan_df"]["risk_band"] == "High").sum()
        ),
        "medium_risk_count": int(
            (app_state["restock_plan_df"]["risk_band"] == "Medium").sum()
        ),
        "low_risk_count": int(
            (app_state["restock_plan_df"]["risk_band"] == "Low").sum()
        ),
        "total_suggested_refills": int(
            app_state["restock_plan_df"]["suggested_refill_units"].sum()
        ),
    }

    return {
        "summary": summary,
        "slots": filtered,
        "machine_priorities": machine_priorities,
    }


@app.get("/api/feedback/recent")
def get_recent_feedback(limit: int = Query(50, ge=5, le=200)):
    """Retrieve recent customer feedback rows with predicted sentiment, confidence, and issue actions."""
    df_feedback: pd.DataFrame = app_state["df_feedback"]
    sent_model = app_state["sentiment_model"]
    issue_model = app_state["issue_model"]

    # Sort descending by date
    sorted_df = df_feedback.sort_values("date", ascending=False).head(limit)
    texts = sorted_df["feedback_text"].tolist()

    # Score with the models
    preds_sent = sent_model.predict(texts)
    probas = sent_model.predict_proba(texts)
    confidences = np.max(probas, axis=1)

    # For negative, predict issue with issue_model
    results = []
    for idx, (_, row) in enumerate(sorted_df.iterrows()):
        s_pred = str(preds_sent[idx])
        conf = round(float(confidences[idx]), 3)
        txt = row["feedback_text"]
        p_id = row.get("product_id")
        p_info = PRODUCT_METADATA.get(str(p_id), {}) if p_id else {}

        if s_pred == "negative":
            iss = str(issue_model.predict([txt])[0])
            act = SUGGESTED_ACTIONS.get(iss, "Review issue in support queue")
        else:
            iss = None
            act = (
                "Customer satisfied — positive record"
                if s_pred == "positive"
                else "Neutral feedback recorded"
            )

        results.append({
            "feedback_id": row["feedback_id"],
            "date": str(row["date"]),
            "machine_id": row["machine_id"],
            "product_id": p_id,
            "product_name": p_info.get("name", "N/A"),
            "feedback_text": txt,
            "rating": int(row.get("rating", 3)),
            "actual_sentiment": row.get("sentiment_label"),
            "actual_issue": row.get("issue_type"),
            "predicted_sentiment": s_pred,
            "confidence": conf,
            "predicted_issue": iss,
            "suggested_action": act,
        })

    return {"count": len(results), "feedback": results}


@app.get("/api/data-report")
def get_data_report():
    """Serve the YData Profiling report HTML file."""
    report_path = DATA_DIR / "data_report.html"
    if not report_path.exists():
        # Fallback to root index.html
        root_report = BASE_DIR.parent / "index.html"
        if root_report.exists():
            report_path = root_report
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Data profiling report not found",
            )

    with open(report_path, "r", encoding="utf-8") as f:
        html_content = f.read()

    return HTMLResponse(content=html_content)


@app.get("/")
def root():
    return {
        "app": "Ven-Cart AI Backend",
        "status": "online",
        "docs": "/docs",
        "endpoints": [
            "/api/meta",
            "/api/fleet/summary",
            "/api/fleet/restock-plan",
            "/api/slot-defaults",
            "/api/predict/demand",
            "/api/predict/stockout",
            "/api/predict/simulate",
            "/api/predict/feedback",
            "/api/feedback/recent",
            "/api/data-report",
        ],
    }
