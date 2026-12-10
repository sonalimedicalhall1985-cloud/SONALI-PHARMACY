import React, { useEffect, useState } from 'react';
import type {
  ActiveRouteId,
  AppLanguage,
  BillingHandoffContext,
  MoreModuleId,
  ThemeId,
} from './types';
import { DEFAULT_THEME_ID, getThemeMeta, isValidThemeId } from './themes';
import { isRouteAllowedForRole } from './utils/roles';
import { useAppSessionData } from './hooks/useAppSessionData';
import { AppMainContent } from './components/AppMainContent';
import { AuthGate } from './components/AuthGate';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthLoadingSkeleton } from './components/Skeletons';
import type { BillingEntryIntent } from './features/home/types';

const STORAGE_LANG_KEY = 'sonali_dc_language';
const STORAGE_THEME_KEY = 'sonali_dc_theme_id';

function loadInitialLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === 'en' || saved === 'bn') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'bn';
}

function loadInitialTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (isValidThemeId(saved)) return saved;
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_THEME_ID;
}

export default function App() {
  const [language, setLanguage] = useState<AppLanguage>(loadInitialLanguage);
  const [theme, setTheme] = useState<ThemeId>(loadInitialTheme);
  const [activeRoute, setActiveRoute] = useState<ActiveRouteId>('home');
  const [selectedModuleId, setSelectedModuleId] = useState<MoreModuleId | null>(null);
  const [billingHandoff, setBillingHandoff] = useState<BillingHandoffContext | null>(null);
  const [billingIntent, setBillingIntent] = useState<BillingEntryIntent | null>(null);

  const session = useAppSessionData({
    language,
    onSyncPreferredTheme: setTheme,
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  useEffect(() => {
    const meta = getThemeMeta(theme);
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (meta.isDark) root.classList.add('dark');
    else root.classList.remove('dark');

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) themeColorMeta.setAttribute('content', meta.bg);

    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  useEffect(() => {
    if (!isRouteAllowedForRole(session.effectiveRole, activeRoute)) {
      setActiveRoute('home');
      setSelectedModuleId(null);
    }
  }, [session.effectiveRole, activeRoute]);

  const handleToggleLanguage = () => setLanguage((prev) => (prev === 'bn' ? 'en' : 'bn'));

  const handleSelectTheme = (nextTheme: ThemeId) => {
    setTheme(nextTheme);
    session.syncThemeToProfile(nextTheme);
  };

  const handleNavigate = (route: ActiveRouteId, moduleId?: MoreModuleId) => {
    setActiveRoute(route);
    setSelectedModuleId(moduleId ?? null);
  };

  const handleBillingHandoff = (handoff: BillingHandoffContext) => {
    setBillingHandoff(handoff);
    handleNavigate('billing');
  };

  const handleSignOut = async () => {
    await session.handleSignOut(() => {
      setActiveRoute('home');
      setSelectedModuleId(null);
    });
  };

  const renderScreen = () => {
    if (!session.authReady || session.isResolvingRole) {
      return <AuthLoadingSkeleton />;
    }

    if (!session.firebaseUser) {
      return (
        <AuthGate
          mode="unauthenticated"
          language={language}
          theme={theme}
          onToggleLanguage={handleToggleLanguage}
          onSelectTheme={handleSelectTheme}
          onSignIn={session.handleSignIn}
          onSignOut={handleSignOut}
          isSigningIn={session.isSigningIn}
          authError={session.authError}
          settings={session.settings}
        />
      );
    }

    if (!session.staffRecord || !session.staffRecord.active) {
      return (
        <AuthGate
          mode={session.staffRecord && !session.staffRecord.active ? 'disabled' : 'pending-role'}
          language={language}
          theme={theme}
          onToggleLanguage={handleToggleLanguage}
          onSelectTheme={handleSelectTheme}
          onSignIn={session.handleSignIn}
          onSignOut={handleSignOut}
          isSigningIn={session.isSigningIn}
          authError={session.authError}
          userEmail={session.firebaseUser.email}
          settings={session.settings}
        />
      );
    }

    return (
      <div className="min-h-screen bg-app-bg text-app-text flex flex-col">
        <div className="no-print">
          <OfflineIndicator language={language} />
          <Navbar
            language={language}
            theme={theme}
            activeRoute={activeRoute}
            staffName={session.staffRecord.name}
            actualRole={session.actualRole}
            effectiveRole={session.effectiveRole}
            previewRole={session.previewRole}
            pendingAlerts={session.pendingWorkItems}
            onSelectRoute={(r) => handleNavigate(r)}
            onToggleLanguage={handleToggleLanguage}
            onSelectTheme={handleSelectTheme}
            onChangePreviewRole={session.setPreviewRole}
            onSignOut={handleSignOut}
          />
        </div>

        <main className="no-print flex-1 w-full max-w-6xl mx-auto px-4 pt-3 sm:pt-4 pb-[110px]">
          <AppMainContent
            language={language}
            theme={theme}
            activeRoute={activeRoute}
            selectedModuleId={selectedModuleId}
            actualRole={session.actualRole}
            effectiveRole={session.effectiveRole}
            staffRecord={session.staffRecord}
            settings={session.settings}
            staffList={session.staffList}
            auditLogs={session.auditLogs}
            doctors={session.doctors}
            patients={session.patients}
            appointments={session.appointments}
            invoices={session.invoices}
            labReports={session.labReports}
            labKits={session.labKits}
            messageTemplates={session.messageTemplates}
            messageLogs={session.messageLogs}
            billingHandoff={billingHandoff}
            billingIntent={billingIntent}
            onSetLanguage={setLanguage}
            onSetTheme={handleSelectTheme}
            onNavigate={handleNavigate}
            onBillingHandoff={handleBillingHandoff}
            onClearHandoff={() => setBillingHandoff(null)}
            onSetBillingIntent={setBillingIntent}
          />
        </main>

        <div className="no-print">
          <BottomNav
            language={language}
            activeRoute={activeRoute}
            effectiveRole={session.effectiveRole}
            onSelectTab={(tab) => handleNavigate(tab)}
          />
        </div>
      </div>
    );
  };

  return <ErrorBoundary language={language}>{renderScreen()}</ErrorBoundary>;
}
