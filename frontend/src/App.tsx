import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { DashboardPage } from './pages/DashboardPage';
import { RestockPlannerPage } from './pages/RestockPlannerPage';
import { DemandForecastPage } from './pages/DemandForecastPage';
import { FeedbackAnalyzerPage } from './pages/FeedbackAnalyzerPage';
import { DataReportPage } from './pages/DataReportPage';
import { ToastProvider } from './context/ToastContext';
import { api } from './services/api';
import { MetaData } from './types';

const MainLayout: React.FC<{ meta: MetaData | null }> = ({ meta }) => {
  const location = useLocation();

  const getPageInfo = () => {
    switch (location.pathname) {
      case '/':
        return {
          title: 'Fleet Operations Dashboard',
          subtitle: 'Live restock risk monitoring & revenue telemetry across 30 vending units',
        };
      case '/restock':
        return {
          title: 'Automated Restock Planner',
          subtitle: 'Machine × product slot scoring, probability risk bands & dispatch priority',
        };
      case '/forecast':
        return {
          title: 'Demand & Risk Simulator',
          subtitle: 'What-If multi-variable inference with 14 non-leaky input features',
        };
      case '/feedback':
        return {
          title: 'Customer Feedback & NLP Root-Cause',
          subtitle: 'Two-stage sentiment classification & automated technician dispatch recommendations',
        };
      case '/report':
        return {
          title: 'Exploratory Data Analysis',
          subtitle: 'YData profiling analysis across 130,000+ vending machine records',
        };
      default:
        return {
          title: 'Ven-Cart AI Dashboard',
          subtitle: 'Fleet restocking and demand intelligence',
        };
    }
  };

  const pageInfo = getPageInfo();

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header title={pageInfo.title} subtitle={pageInfo.subtitle} meta={meta} />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/restock" element={<RestockPlannerPage />} />
            <Route path="/forecast" element={<DemandForecastPage />} />
            <Route path="/feedback" element={<FeedbackAnalyzerPage />} />
            <Route path="/report" element={<DataReportPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  const [meta, setMeta] = useState<MetaData | null>(null);

  useEffect(() => {
    api.getMeta().then(setMeta).catch(console.error);
  }, []);

  return (
    <ToastProvider>
      <BrowserRouter>
        <MainLayout meta={meta} />
      </BrowserRouter>
    </ToastProvider>
  );
};

export default App;
