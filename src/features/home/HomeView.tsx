import React, { useCallback, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import type {
  AppLanguage, AppointmentRecord, AuditLogEntry, CenterSettings,
  LabReportRecord, PatientRecord, StaffAccessRecord, UserRole,
} from '../../types';
import { loadOfflineInvoiceQueue } from '../billing/services/localHoldAndQueue';
import type { LabKitRecord } from '../kits/types';
import { ActivityFeed } from './components/ActivityFeed';
import { AlertFilterModal } from './components/AlertFilterModal';
import { AlertStrip } from './components/AlertStrip';
import { ClinicalStaffSummary } from './components/ClinicalStaffSummary';
import { HeroSalesCard } from './components/HeroSalesCard';
import { HomeEmptyState } from './components/HomeEmptyState';
import { HomeErrorCard } from './components/HomeErrorCard';
import { HomeHeader } from './components/HomeHeader';
import { HomeSkeleton } from './components/HomeSkeleton';
import { getHomeKitAlertSummary } from './components/KitAlertPanel';
import { LowStockCard } from './components/LowStockCard';
import { QuickActions } from './components/QuickActions';
import { ScheduleCard } from './components/ScheduleCard';
import { useHomeLiveData } from './hooks/useHomeLiveData';
import { usePullToRefresh } from './hooks/usePullToRefresh';
import { tHome } from './i18n';
import {
  addSupplierTask,
  deleteSupplierTask,
  loadSupplierTasks,
  toggleSupplierTaskDone,
} from './services/supplierScheduleStore';
import type {
  AlertFilterKind,
  HomeNavigateOptions,
  SupplierScheduleTask,
} from './types';

interface HomeViewProps {
  language: AppLanguage;
  actualRole?: UserRole;
  effectiveRole: UserRole;
  staffName: string;
  settings: CenterSettings;
  patients: ReadonlyArray<PatientRecord>;
  appointments: ReadonlyArray<AppointmentRecord>;
  labReports: ReadonlyArray<LabReportRecord>;
  labKits?: ReadonlyArray<LabKitRecord>;
  staffList: ReadonlyArray<StaffAccessRecord>;
  auditLogs: ReadonlyArray<AuditLogEntry>;
  onNavigate: (opts: HomeNavigateOptions) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  language, actualRole = 'reception', effectiveRole, staffName, settings,
  patients, appointments, labReports, labKits = [], staffList, auditLogs, onNavigate,
}) => {
  const isOnline = useOnlineStatus();
  const canViewCashInHand =
    effectiveRole === 'owner' || effectiveRole === 'accounts';

  const [supplierTasks, setSupplierTasks] = useState<SupplierScheduleTask[]>(loadSupplierTasks);
  const [offlineCount, setOfflineCount] = useState(() => loadOfflineInvoiceQueue().length);
  const [alertModalKind, setAlertModalKind] = useState<AlertFilterKind | null>(null);

  const live = useHomeLiveData({
    language, patients, appointments, labReports, staffList, auditLogs, settings,
  });

  const handleRefresh = useCallback(() => {
    setSupplierTasks(loadSupplierTasks());
    setOfflineCount(loadOfflineInvoiceQueue().length);
  }, []);

  const pull = usePullToRefresh(handleRefresh);
  const kitAlerts = getHomeKitAlertSummary(labKits);
  const pendingOrderCount = supplierTasks.filter((t) => !t.done).length;
  const totalAlertCount =
    live.lowStockItems.length + live.expiringBatches.length +
    kitAlerts.lowKits.length + kitAlerts.expiringKits.length +
    live.todayDueInvoices.length + pendingOrderCount;

  const handleAddTask = (supplier: string, summary: string) =>
    setSupplierTasks(addSupplierTask(supplier, summary));
  const handleToggleTask = (taskId: string) =>
    setSupplierTasks(toggleSupplierTaskDone(taskId));
  const handleDeleteTask = (taskId: string) =>
    setSupplierTasks(deleteSupplierTask(taskId));

  if (live.isHydrating) return <HomeSkeleton />;
  if (live.hasError) return <HomeErrorCard language={language} onRetry={live.retry} />;

  return (
    <div
      {...pull.touchHandlers}
      className="space-y-4 sm:space-y-5"
    >
      {/* Mobile Pull-to-Refresh Indicator */}
      {(pull.pullDistance > 12 || pull.isRefreshing) && (
        <div className="lg:hidden flex items-center justify-center gap-2 py-2 text-xs font-semibold text-app-accent">
          <RefreshCw
            className={`w-4 h-4 ${pull.isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>
            {pull.isRefreshing
              ? tHome(language, 'refreshingLabel')
              : tHome(language, 'pullToRefreshHint')}
          </span>
        </div>
      )}

      <HomeHeader
        language={language}
        centerName={settings.centerName}
        staffName={staffName}
        isOnline={isOnline}
        pendingSyncCount={offlineCount}
        alertCount={totalAlertCount}
        onOpenAlerts={() => setAlertModalKind('low_stock')}
      />

      {!live.hasAnyInvoices ? (
        <div className="space-y-5">
          <HomeEmptyState language={language} onNavigate={onNavigate} />
          <ClinicalStaffSummary
            language={language}
            effectiveRole={effectiveRole}
            summary={live.clinical}
            onNavigate={onNavigate}
          />
          <ScheduleCard
            language={language}
            tasks={supplierTasks}
            onAddTask={handleAddTask}
            onToggleDone={handleToggleTask}
            onDeleteTask={handleDeleteTask}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Desktop Left 8 Cols / Mobile Top Stack */}
          <div className="lg:col-span-8 space-y-5">
            <HeroSalesCard
              language={language}
              todaySales={live.todaySales}
              percentChange={live.percentChange}
              billsTodayCount={live.billsTodayCount}
              cashInHandToday={live.cashInHandToday}
              totalDue={live.totalDue}
              canViewCashInHand={canViewCashInHand}
              chart7d={live.chart7d}
            />

            <QuickActions language={language} onNavigate={onNavigate} />

            <ClinicalStaffSummary
              language={language}
              effectiveRole={effectiveRole}
              summary={live.clinical}
              onNavigate={onNavigate}
            />

            <div className="lg:hidden space-y-5">
              <AlertStrip
                language={language} variant="mobile"
                lowStockCount={live.lowStockItems.length} expiringCount={live.expiringBatches.length}
                kitLowCount={kitAlerts.lowKits.length} kitExpiringCount={kitAlerts.expiringKits.length}
                todayDueCount={live.todayDueInvoices.length} orderDayCount={pendingOrderCount}
                onSelectAlert={setAlertModalKind}
              />
              <ScheduleCard
                language={language} tasks={supplierTasks}
                onAddTask={handleAddTask} onToggleDone={handleToggleTask} onDeleteTask={handleDeleteTask}
              />
            </div>

            <ActivityFeed language={language} bills={live.recentBills} onNavigate={onNavigate} />
          </div>

          {/* Desktop Right 4 Cols */}
          <div className="hidden lg:block lg:col-span-4 space-y-5">
            <AlertStrip
              language={language} variant="desktop"
              lowStockCount={live.lowStockItems.length} expiringCount={live.expiringBatches.length}
              kitLowCount={kitAlerts.lowKits.length} kitExpiringCount={kitAlerts.expiringKits.length}
              todayDueCount={live.todayDueInvoices.length} orderDayCount={pendingOrderCount}
              onSelectAlert={setAlertModalKind}
            />
            <ScheduleCard
              language={language} tasks={supplierTasks}
              onAddTask={handleAddTask} onToggleDone={handleToggleTask} onDeleteTask={handleDeleteTask}
            />
            <LowStockCard language={language} items={live.lowStockItems} onNavigate={onNavigate} />
          </div>
        </div>
      )}

      <AlertFilterModal
        language={language} activeFilter={alertModalKind}
        lowStockItems={live.lowStockItems} expiringBatches={live.expiringBatches}
        labKits={labKits} centerName={settings.centerName} actorRole={actualRole}
        todayDueInvoices={live.todayDueInvoices} supplierTasks={supplierTasks}
        onSelectFilter={setAlertModalKind} onToggleTask={handleToggleTask}
        onNavigate={onNavigate} onClose={() => setAlertModalKind(null)}
      />
    </div>
  );
};
