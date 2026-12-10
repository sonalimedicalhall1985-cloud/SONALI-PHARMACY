import { useEffect, useMemo, useRef, useState } from 'react';
import {
  auth,
  googleProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from '../firebase';
import {
  DEFAULT_CENTER_SETTINGS,
  resolveUserStaffAccess,
  saveUserThemePreference,
  subscribeAuditLogs,
  subscribeCenterSettings,
  subscribeDashboardCollections,
  subscribeDoctors,
  subscribeStaffDirectory,
  writeAuditLog,
} from '../services/firestoreService';
import { translate } from '../locales';
import { isValidThemeId } from '../themes';
import type {
  ActiveRouteId,
  AppLanguage,
  AppointmentRecord,
  AuditLogEntry,
  CenterSettings,
  DoctorRecord,
  LabReportRecord,
  PatientRecord,
  StaffAccessRecord,
  ThemeId,
  UserRole,
} from '../types';
import type { FullInvoiceRecord } from '../features/billing/types';
import { buildPendingWorkAlerts } from '../utils/pendingWorkAlerts';
import { useKitsAndMessagesSync } from './useKitsAndMessagesSync';

export function useAppSessionData(params: {
  language: AppLanguage;
  onSyncPreferredTheme: (themeId: ThemeId) => void;
}) {
  const { language, onSyncPreferredTheme } = params;

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [staffRecord, setStaffRecord] = useState<StaffAccessRecord | null>(null);
  const [isResolvingRole, setIsResolvingRole] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole>('owner');

  const [settings, setSettings] = useState<CenterSettings>(DEFAULT_CENTER_SETTINGS);
  const [staffList, setStaffList] = useState<StaffAccessRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [doctors, setDoctors] = useState<DoctorRecord[]>([]);
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [invoices, setInvoices] = useState<FullInvoiceRecord[]>([]);
  const [labReports, setLabReports] = useState<LabReportRecord[]>([]);

  const loggedSessionUidRef = useRef<string | null>(null);
  const onSyncThemeRef = useRef(onSyncPreferredTheme);
  onSyncThemeRef.current = onSyncPreferredTheme;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (!user) {
        setStaffRecord(null);
        setAuthReady(true);
        setIsResolvingRole(false);
        return;
      }

      setIsResolvingRole(true);
      try {
        const access = await resolveUserStaffAccess(user.email, user.uid, user.displayName);
        setStaffRecord(access);
        if (access && access.active) {
          setPreviewRole(access.role);
          if (isValidThemeId(access.preferredTheme)) {
            onSyncThemeRef.current(access.preferredTheme);
          }
          const sessionKey = `sonali_dc_login_${user.uid}`;
          if (sessionStorage.getItem(sessionKey) !== '1' && loggedSessionUidRef.current !== user.uid) {
            loggedSessionUidRef.current = user.uid;
            sessionStorage.setItem(sessionKey, '1');
            void writeAuditLog({
              action: 'login',
              actorRole: access.role,
              targetId: access.email,
              details: `Signed in as ${access.role}`,
            });
          }
        }
      } catch (err) {
        console.error('Role resolution error:', err);
        setStaffRecord(null);
      } finally {
        setIsResolvingRole(false);
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  const isAuthorizedStaff = Boolean(staffRecord && staffRecord.active);
  const actualRole: UserRole = staffRecord?.role ?? 'reception';
  const effectiveRole: UserRole = actualRole === 'owner' ? previewRole : actualRole;

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    return subscribeCenterSettings((next) => setSettings(next));
  }, [authReady, firebaseUser?.uid]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isAuthorizedStaff || actualRole !== 'owner') {
      setStaffList([]);
      setAuditLogs([]);
      return;
    }
    const unsubStaff = subscribeStaffDirectory(true, setStaffList);
    const unsubAudit = subscribeAuditLogs(true, setAuditLogs);
    return () => {
      unsubStaff();
      unsubAudit();
    };
  }, [authReady, firebaseUser?.uid, isAuthorizedStaff, actualRole]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isAuthorizedStaff) {
      setDoctors([]);
      return;
    }
    const unsubDoctors = subscribeDoctors(true, setDoctors);
    const unsubCollections = subscribeDashboardCollections({
      role: actualRole,
      enabled: true,
      onPatients: setPatients,
      onAppointments: setAppointments,
      onInvoices: setInvoices,
      onLabReports: setLabReports,
      onReady: () => {},
    });
    return () => {
      unsubDoctors();
      unsubCollections();
    };
  }, [authReady, firebaseUser?.uid, isAuthorizedStaff, actualRole]);

  const kitsAndMessages = useKitsAndMessagesSync({
    enabled: authReady && Boolean(firebaseUser) && isAuthorizedStaff,
    actualRole,
  });

  const pendingWorkItems = useMemo(
    () => buildPendingWorkAlerts({ language, appointments, labReports, invoices }),
    [appointments, labReports, invoices, language]
  );

  const handleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setAuthError(
        code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'
          ? translate(language, 'authPopupClosed')
          : translate(language, 'authErrorGeneric')
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async (onResetRoute: () => void) => {
    if (firebaseUser) {
      try {
        sessionStorage.removeItem(`sonali_dc_login_${firebaseUser.uid}`);
      } catch {
        // Ignore sessionStorage error
      }
    }
    loggedSessionUidRef.current = null;
    await signOut(auth);
    onResetRoute();
  };

  const syncThemeToProfile = (nextTheme: ThemeId) => {
    if (firebaseUser && isAuthorizedStaff) {
      void saveUserThemePreference(nextTheme);
    }
  };

  return {
    authReady,
    firebaseUser,
    staffRecord,
    isResolvingRole,
    isSigningIn,
    authError,
    previewRole,
    setPreviewRole,
    actualRole,
    effectiveRole,
    settings,
    staffList,
    auditLogs,
    doctors,
    patients,
    appointments,
    invoices,
    labReports,
    labKits: kitsAndMessages.labKits,
    messageTemplates: kitsAndMessages.messageTemplates,
    messageLogs: kitsAndMessages.messageLogs,
    pendingWorkItems,
    handleSignIn,
    handleSignOut,
    syncThemeToProfile,
  };
}

export type AppSessionData = ReturnType<typeof useAppSessionData>;
export type { ActiveRouteId };
