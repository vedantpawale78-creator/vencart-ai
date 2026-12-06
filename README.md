# 🛒 VenCart AI
### AI-Powered Vending Machine Intelligence & Fleet Management System

VenCart AI is an intelligent vending machine management platform that combines Machine Learning, Natural Language Processing (NLP), and data analytics to optimize vending machine operations.

The platform helps vending machine operators forecast product demand, predict stockout risks, automate restocking priorities, analyze customer feedback, and monitor fleet performance through an interactive dashboard.

Instead of relying on manual inventory monitoring, VenCart AI uses predictive machine learning models to support smarter, data-driven operational decisions.

---

## 🚀 Key Features

### 1. 📊 Fleet Operations Dashboard
- Monitor vending machine fleet performance.
- Track total revenue and units sold.
- Monitor stockout rates and customer complaints.
- Visualize revenue trends over time.
- Analyze revenue by city and location type.
- Identify top-performing vending machines.
- Monitor inventory risk across the fleet.

### 2. 🤖 AI-Powered Demand Forecasting
Uses a trained Random Forest Regression model to predict expected product sales.

**Features include:**
- Predict next-day product demand.
- Analyze historical sales patterns.
- Consider location, city, temperature, and rainfall.
- Consider product pricing and inventory levels.
- Use previous-day sales and seven-day average sales as features.

### 3. ⚠️ Stockout Risk Prediction
Uses a Random Forest Classification model to estimate the probability of a product running out of stock within three days.

**Risk classification:**

| Risk Level | Probability | Recommendation |
|---|---|---|
| 🟢 Low | Below 40% | Normal monitoring |
| 🟡 Medium | 40%–70% | Schedule replenishment |
| 🔴 High | 70% or above | Prioritize urgent restocking |

### 4. 📦 Automated Restock Planner
Automatically generates a restocking plan for machine-product combinations.

- Predict product demand.
- Calculate stockout probabilities.
- Classify inventory risk.
- Calculate suggested refill quantities.
- Rank vending machines by restocking priority.
- Identify machines requiring immediate attention.

### 5. 💬 NLP-Based Customer Feedback Analysis

Uses Natural Language Processing to understand customer feedback.

**Two-stage ML pipeline:**

**Stage 1: Sentiment Classification**
- Positive
- Neutral
- Negative

Uses TF-IDF and Logistic Regression.

**Stage 2: Issue Classification**

For negative feedback, a second trained model identifies the issue category:

- Out of Stock
- Card Reader Problems
- Product Stuck
- Expired Products
- Pricing Issues
- Other Issues

The system also generates suggested operational actions based on the detected issue.

### 6. 🔬 Exploratory Data Analysis
- Interactive data analysis report.
- Historical vending machine sales analysis.
- Customer feedback analysis.
- Inventory and refill analysis.
- Data profiling and statistical insights.

---

## 🏗️ System Architecture

```text
              ┌─────────────────────────┐
              │       React UI          │
              │   TypeScript + Vite     │
              └────────────┬────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │      FastAPI Backend    │
              │                         │
              │       REST APIs         │
              └────────────┬────────────┘
                           │
             ┌─────────────┼──────────────┐
             │             │              │
             ▼             ▼              ▼
       ┌──────────┐  ┌───────────┐  ┌─────────────┐
       │ Demand   │  │ Stockout  │  │ Sentiment   │
       │ Forecast │  │ Prediction│  │ Analysis    │
       └──────────┘  └───────────┘  └─────────────┘
             │             │              │
             └─────────────┼──────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │    Inventory Engine     │
              │                         │
              │  Restock Prioritization │
              │  Risk Classification    │
              │  Suggested Refills      │
              └────────────┬────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │     Dashboard & Reports │
              └─────────────────────────┘
```

---

## 🛠️ Technology Stack

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- Lucide React

### Backend
- Python
- FastAPI
- Uvicorn
- Pydantic

### Machine Learning & NLP
- Scikit-learn
- Pandas
- NumPy
- Joblib
- TF-IDF Vectorization
- Random Forest Regression
- Random Forest Classification
- Logistic Regression

### Data Analysis
- Jupyter Notebook
- Pandas
- YData Profiling

---

## 📁 Project Structure

```text
VenCart-AI/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   │
│   ├── data/
│   │   ├── daily_sales.csv
│   │   ├── feedback.csv
│   │   ├── refills.csv
│   │   └── data_report.html
│   │
│   └── models/
│       ├── units_sold_model_v2.pkl
│       ├── stockout_classifier_v2.pkl
│       ├── sentiment_model.joblib
│       └── issue_model.joblib
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── context/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── Daily_sales.ipynb
├── feedback_sentiment_model.ipynb
├── daily_sales.csv
├── feedback.csv
├── refills.csv
│
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Python 3.10+
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/vencart-ai.git

cd vencart-ai
```

### 2. Setup Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the environment.

**Windows:**

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

Backend will run at:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Setup Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend will run at:

```text
http://localhost:5173
```

The Vite development server proxies `/api` requests to the FastAPI backend running on port 8000.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/meta` | Retrieve fleet and product metadata |
| GET | `/api/fleet/summary` | Retrieve fleet performance KPIs |
| GET | `/api/fleet/restock-plan` | Retrieve AI-generated restocking plan |
| GET | `/api/slot-defaults` | Retrieve machine-product telemetry |
| POST | `/api/predict/demand` | Predict product demand |
| POST | `/api/predict/stockout` | Predict stockout probability |
| POST | `/api/predict/simulate` | Simulate demand and inventory risk |
| POST | `/api/predict/feedback` | Analyze customer feedback |
| GET | `/api/feedback/recent` | Retrieve recent customer feedback |
| GET | `/api/data-report` | Retrieve data analysis report |

---

## 📈 Machine Learning Models

| Model | Algorithm | Purpose |
|---|---|---|
| Demand Forecasting | Random Forest Regressor | Predict expected product sales |
| Stockout Prediction | Random Forest Classifier | Estimate stockout probability |
| Sentiment Analysis | Logistic Regression + TF-IDF | Classify customer sentiment |
| Issue Classification | Trained ML Classifier | Identify customer complaint categories |

The backend loads the trained models and datasets during application startup.

---

## 🎯 Project Objectives

1. Reduce manual inventory monitoring.
2. Improve vending machine stock availability.
3. Predict future product demand.
4. Identify high-risk inventory slots.
5. Optimize restocking priorities.
6. Understand customer satisfaction through NLP.
7. Support data-driven vending machine fleet management.

---

## 🔮 Future Enhancements

- Real-time IoT integration with vending machines.
- Live inventory monitoring using sensors.
- Automated restocking notifications.
- Weather API integration for dynamic demand forecasting.
- Advanced time-series forecasting models.
- LLM-powered operational insights.
- Cloud deployment and centralized fleet monitoring.
- Automated maintenance and anomaly detection.

---

## 👨‍💻 Author

**Vedant Pawale**

Machine Learning | Artificial Intelligence | Full-Stack Development

---

## ⭐ Support

If you find this project interesting, consider giving the repository a star!

Contributions, suggestions, and feedback are welcome.
