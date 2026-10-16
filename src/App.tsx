import React, { useState, useEffect, useMemo } from 'react';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { OverviewPage } from './pages/OverviewPage';
import { ForecastExplorerPage } from './pages/ForecastExplorerPage';
import { ModelComparisonPage } from './pages/ModelComparisonPage';
import { AlertsPage } from './pages/AlertsPage';
import { SystemStatusPage } from './pages/SystemStatusPage';
import { energyApi } from './services/api';
import {
  DataPoint,
  KpiOverview,
  ModelMetrics,
  PeakAlertItem,
  SystemStatusData,
  TrainingLossPoint,
  ActualVsPredictedPoint,
} from './types/energy';
import {
  initialKpis,
  mockTimeSeriesData,
  mockModelMetrics,
  mockTrainingLoss,
  mockActualVsPredicted,
  mockSystemStatus,
  computeAlertsForThreshold,
} from './mock/energyData';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Core state
  const [thresholdKw, setThresholdKw] = useState<number>(550);
  const [timeSeriesData, setTimeSeriesData] = useState<DataPoint[]>(mockTimeSeriesData);
  const [modelMetrics, setModelMetrics] = useState<ModelMetrics[]>(mockModelMetrics);
  const [trainingLoss, setTrainingLoss] = useState<TrainingLossPoint[]>(mockTrainingLoss);
  const [actualVsPred, setActualVsPred] = useState<ActualVsPredictedPoint[]>(mockActualVsPredicted);
  const [systemStatus, setSystemStatus] = useState<SystemStatusData>(mockSystemStatus);

  // Dynamically computed alerts based on user-controlled threshold
  const activeAlerts = useMemo(() => {
    return computeAlertsForThreshold(thresholdKw);
  }, [thresholdKw]);

  // Dynamically computed KPIs reflecting the current threshold
  const kpis: KpiOverview = useMemo(() => {
    return {
      ...initialKpis,
      thresholdKw,
      peakRiskPeriodsCount: activeAlerts.length,
    };
  }, [thresholdKw, activeAlerts.length]);

  // Top/most critical alert for the hero banner on Overview
  const topAlert = useMemo(() => {
    return activeAlerts.length > 0 ? activeAlerts[0] : null;
  }, [activeAlerts]);

  // Simulate refresh telemetry action
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await energyApi.getHealth();
      // Slight simulated jitter to make live telemetry feel responsive
      setTimeSeriesData((prev) =>
        prev.map((pt) => {
          if (!pt.isForecast) return pt;
          const jitter = (Math.random() - 0.5) * 4;
          return {
            ...pt,
            lstmDemand: pt.lstmDemand ? Math.round(pt.lstmDemand + jitter) : pt.lstmDemand,
            mlpDemand: pt.mlpDemand ? Math.round(pt.mlpDemand + jitter) : pt.mlpDemand,
          };
        })
      );
    } catch (err) {
      console.error('Refresh error:', err);
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        alertCount={activeAlerts.length}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-x-hidden min-w-0">
        {/* Top Header */}
        <TopHeader
          activeTab={activeTab}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onRefreshData={handleRefresh}
          isRefreshing={isRefreshing}
          thresholdKw={thresholdKw}
          onNavigateToAlerts={() => setActiveTab('alerts')}
        />

        {/* Dynamic Viewport Frame */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewPage
              kpis={kpis}
              timeSeriesData={timeSeriesData}
              topAlert={topAlert}
              onNavigateToAlerts={() => setActiveTab('alerts')}
              onNavigateToExplorer={() => setActiveTab('explorer')}
              thresholdKw={thresholdKw}
            />
          )}

          {activeTab === 'explorer' && (
            <ForecastExplorerPage
              timeSeriesData={timeSeriesData}
              thresholdKw={thresholdKw}
              onNavigateToAlerts={() => setActiveTab('alerts')}
            />
          )}

          {activeTab === 'comparison' && (
            <ModelComparisonPage
              metrics={modelMetrics}
              lossCurves={trainingLoss}
              actualVsPredicted={actualVsPred}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsPage
              alerts={activeAlerts}
              thresholdKw={thresholdKw}
              onThresholdChange={(val) => setThresholdKw(val)}
            />
          )}

          {activeTab === 'status' && (
            <SystemStatusPage
              status={systemStatus}
              onRefresh={handleRefresh}
              isRefreshing={isRefreshing}
            />
          )}
        </main>

        {/* Clean, quiet footer */}
        <footer className="border-t border-slate-200/80 bg-white/70 py-4 px-6 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-800">PowerPulse</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>Building Energy Demand Intelligence</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>LSTM & MLP Architecture</span>
            </div>

            <div className="flex items-center gap-4 text-slate-400">
              <span>ASHRAE Great Energy Predictor III</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>Building #102</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
