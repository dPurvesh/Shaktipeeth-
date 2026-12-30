import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import i18n from "../i18n/index";
import type { Role, Trial, TrialStatus } from "../types";
import {
  createTrial,
  deleteTrialRecord,
  fetchMyApplications,
  fetchTrials,
  fetchStakeholderVerificationStatus,
  getCurrentUser,
  signIn,
  signUpPatient,
  signUpStakeholder,
  signUpAdvocate,
  signOut,
  submitContactMessage as submitContactMessageRecord,
  submitEventRegistration as submitEventRegistrationRecord,
  submitMembershipApplication as submitMembershipApplicationRecord,
  submitPatientRegistration as submitPatientRegistrationRecord,
  submitTrialApplication,
  submitStakeholderTrialProposal as submitStakeholderTrialProposalRecord,
  submitStakeholderVerification as submitStakeholderVerificationRecord,
  submitAdvocateVerification as submitAdvocateVerificationRecord,
  submitTrialInquiry as submitTrialInquiryRecord,
  updateTrialRecord,
  updateTrialStatusRecord,
  type ContactMessagePayload,
  type EventRegistrationPayload,
  type MembershipApplicationPayload,
  type PatientRegistrationPayload,
  type StakeholderTrialProposalPayload,
  type StakeholderVerificationPayload,
  type AdvocateVerificationPayload,
  type TrialInquiryPayload,
} from "../lib/supabaseApi";
import { isSupabaseConfigured } from "../lib/supabase";

type ToastType = "success" | "info" | "error";

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface User {
  name: string;
  email: string;
  role: Role;
}

interface Application {
  id: string;
  trialId: string;
  trialTitle: string;
  status: string;
  submittedAt: string;
}

interface AppContextValue {
  applications: Application[];
  applyToTrial: (trial: Trial) => Promise<boolean>;
  authLoading: boolean;
  addTrial: (trial: Trial) => Promise<void>;
  deleteTrial: (trialId: string) => Promise<void>;
  dismissToast: (id: string) => void;
  highContrast: boolean;
  language: "English" | "Hindi";
  login: (email: string, password: string, role: Role) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshTrials: () => Promise<void>;
  setLanguage: (language: "English" | "Hindi") => void;
  showToast: (message: string, type?: ToastType) => void;
  submitContactMessage: (payload: ContactMessagePayload) => Promise<boolean>;
  submitEventRegistration: (payload: EventRegistrationPayload) => Promise<boolean>;
  submitMembershipApplication: (payload: MembershipApplicationPayload) => Promise<boolean>;
  submitPatientRegistration: (payload: PatientRegistrationPayload) => Promise<boolean>;
  submitStakeholderTrialProposal: (payload: StakeholderTrialProposalPayload) => Promise<boolean>;
  submitStakeholderVerification: (payload: StakeholderVerificationPayload) => Promise<boolean>;
  submitAdvocateVerification: (payload: AdvocateVerificationPayload) => Promise<boolean>;
  submitTrialInquiry: (payload: TrialInquiryPayload) => Promise<boolean>;
  toasts: Toast[];
  toggleHighContrast: () => void;
  trials: Trial[];
  updateTrial: (trial: Trial) => Promise<void>;
  updateTrialStatus: (trialId: string, status: TrialStatus) => Promise<void>;
  user: User | null;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export function AppProvider({ children }: { children: ReactNode }) {
  const [trials, setTrials] = useState<Trial[]>([]);
  const [highContrast, setHighContrast] = useState(() => localStorage.getItem("shaktipeeth-contrast") === "true");
  const [language, setLanguageState] = useState<"English" | "Hindi">(() =>
    localStorage.getItem("shaktipeeth-language") === "Hindi" ? "Hindi" : "English",
  );
  const setLanguage = useCallback((next: "English" | "Hindi") => {
    setLanguageState(next);
    localStorage.setItem("shaktipeeth-language", next);
    const code = next === "Hindi" ? "hi" : "en";
    document.documentElement.lang = code;
    void i18n.changeLanguage(code);
  }, []);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [applications, setApplications] = useState<Application[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      const id = createId();
      setToasts((current) => [...current, { id, type, message }]);
      window.setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast],
  );

  useEffect(() => {
    let active = true;

    const loadInitialTrials = async () => {
      try {
        const remoteTrials = await fetchTrials();
        if (active && remoteTrials && remoteTrials.length > 0) {
          setTrials(remoteTrials);
        }
      } catch (error) {
        console.error("Error loading initial trials:", error);
      }
    };

    const loadSession = async () => {
      if (!isSupabaseConfigured) {
        if (active) setAuthLoading(false);
        return;
      }
      try {
        const currentUser = await getCurrentUser().catch(() => null);
        if (!active) return;

        if (currentUser) {
          setUser(currentUser);
          if (currentUser.role === "Patient") {
            const remoteApplications = await fetchMyApplications().catch(() => []);
            if (active) {
              setApplications(remoteApplications);
            }
          }
        }
      } catch (error) {
        console.error("Error restoring user session:", error);
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    void loadInitialTrials();
    void loadSession();

    return () => {
      active = false;
    };
  }, []);

  const refreshTrials = useCallback(async () => {
    try {
      const remoteTrials = await fetchTrials();
      if (remoteTrials && remoteTrials.length > 0) {
        setTrials(remoteTrials);
      }
    } catch (error) {
      console.error(error);
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("high-contrast", highContrast);
    localStorage.setItem("shaktipeeth-contrast", String(highContrast));
  }, [highContrast]);

  const login = useCallback(
    async (email: string, password: string, role: Role) => {
      try {
        const authenticatedUser = await signIn(email, password, role);
        setUser(authenticatedUser);
        if (role === "Patient") {
          const remoteApplications = await fetchMyApplications().catch(() => []);
          setApplications(remoteApplications);
        } else {
          setApplications([]);
        }
        showToast(`${role} login successful.`, "success");
        return true;
      } catch (error) {
        console.error(error);
        showToast(error instanceof Error ? error.message : "Login failed. Please check your credentials.", "error");
        return false;
      }
    },
    [showToast],
  );

  const logout = useCallback(async () => {
    const emailKey = user?.email ? user.email.trim().toLowerCase() : null;
    if (isSupabaseConfigured) {
      await signOut().catch((error) => console.error(error));
    }
    localStorage.removeItem("doc_content_latest");
    localStorage.removeItem("doc_name_latest");
    if (emailKey) {
      localStorage.removeItem(`doc_content_latest:${emailKey}`);
      localStorage.removeItem(`doc_name_latest:${emailKey}`);
    }
    setUser(null);
    setApplications([]);
    showToast("You have been logged out.", "info");
  }, [showToast, user?.email]);

  const applyToTrial = useCallback(
    async (trial: Trial) => {
      const exists = applications.some((application) => application.trialId === trial.id);
      if (exists) {
        showToast("Your interest in this trial is already recorded.", "info");
        return false;
      }

      try {
        const remoteApplication = await submitTrialApplication(trial, user?.email);
        setApplications((current) => [remoteApplication, ...current]);
        showToast("Your interest has been submitted to the patient navigation team.", "success");
        return true;
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : "";
        const hint = message.toLowerCase().includes("trial_applications") || message.toLowerCase().includes("permission")
          ? " Please check your account permissions or contact support."
          : "";
        showToast(`Could not save your trial application.${hint}`, "error");
        return false;
      }
    },
    [applications, showToast, user?.email],
  );

  const addTrial = useCallback(
    async (trial: Trial) => {
      try {
        const remoteTrial = await createTrial(trial);
        setTrials((current) => [remoteTrial, ...current]);
        showToast("Trial added to Supabase.", "success");
      } catch (error) {
        console.error(error);
        showToast("Could not add trial. Check Supabase admin permissions or tables.", "error");
      }
    },
    [showToast],
  );

  const updateTrialStatus = useCallback(
    async (trialId: string, status: TrialStatus) => {
      const previousTrials = trials;
      setTrials((current) => current.map((trial) => (trial.id === trialId ? { ...trial, status } : trial)));
      try {
        await updateTrialStatusRecord(trialId, status);
        showToast("Trial status updated in Supabase.", "success");
      } catch (error) {
        console.error(error);
        setTrials(previousTrials);
        showToast("Could not update Supabase. Check admin RLS permissions.", "error");
      }
    },
    [showToast, trials],
  );

  const updateTrial = useCallback(
    async (trial: Trial) => {
      const previousTrials = trials;
      setTrials((current) => current.map((item) => (item.id === trial.id ? trial : item)));
      try {
        const remoteTrial = await updateTrialRecord(trial);
        setTrials((current) => current.map((item) => (item.id === remoteTrial.id ? remoteTrial : item)));
        showToast("Trial details updated in Supabase.", "success");
      } catch (error) {
        console.error(error);
        setTrials(previousTrials);
        showToast("Could not update trial. Check admin RLS permissions.", "error");
      }
    },
    [showToast, trials],
  );

  const deleteTrial = useCallback(
    async (trialId: string) => {
      const previousTrials = trials;
      setTrials((current) => current.filter((trial) => trial.id !== trialId));
      try {
        await deleteTrialRecord(trialId);
        showToast("Trial removed from Supabase.", "info");
      } catch (error) {
        console.error(error);
        setTrials(previousTrials);
        showToast("Could not delete from Supabase. Check admin RLS permissions.", "error");
      }
    },
    [showToast, trials],
  );

  const submitPatientRegistration = useCallback(
    async (payload: PatientRegistrationPayload) => {
      try {
        const userId = await signUpPatient(payload);
        await submitPatientRegistrationRecord(payload, userId);
        setUser({ name: payload.name, email: payload.email, role: "Patient" });
        setApplications([]);
        showToast("Patient profile saved in Supabase and consent recorded.", "success");
        return true;
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : "";
        showToast(message || "Patient registration could not be saved.", "error");
        return false;
      }
    },
    [showToast],
  );

  const submitTrialInquiry = useCallback(
    async (payload: TrialInquiryPayload) => {
      try {
        await submitTrialInquiryRecord(payload);
        showToast(`Thank you, ${payload.name}. A patient navigator will contact you.`, "success");
        return true;
      } catch (error) {
        console.error(error);
        showToast("Could not save inquiry to Supabase. Please confirm the schema is installed.", "error");
        return false;
      }
    },
    [showToast],
  );

  const submitMembershipApplication = useCallback(
    async (payload: MembershipApplicationPayload) => {
      try {
        await submitMembershipApplicationRecord(payload);
        showToast(`Membership application received for ${payload.organization}.`, "success");
        return true;
      } catch (error) {
        console.error(error);
        showToast("Could not save membership application to Supabase.", "error");
        return false;
      }
    },
    [showToast],
  );

  const submitContactMessage = useCallback(
    async (payload: ContactMessagePayload) => {
      try {
        await submitContactMessageRecord(payload);
        showToast(`Your ${payload.queryType} query has been sent.`, "success");
        return true;
      } catch (error) {
        console.error(error);
        showToast("Could not save contact message to Supabase.", "error");
        return false;
      }
    },
    [showToast],
  );

  const submitEventRegistration = useCallback(
    async (payload: EventRegistrationPayload) => {
      try {
        await submitEventRegistrationRecord(payload);
        showToast(`Registration received for ${payload.event}.`, "success");
        return true;
      } catch (error) {
        console.error(error);
        showToast("Could not save event registration to Supabase.", "error");
        return false;
      }
    },
    [showToast],
  );

  const submitStakeholderTrialProposal = useCallback(
    async (payload: StakeholderTrialProposalPayload) => {
      try {
        await submitStakeholderTrialProposalRecord(payload);
        showToast("Trial proposal submitted for consortium review.", "success");
        return true;
      } catch (error) {
        console.error(error);
        showToast("Could not submit trial proposal. Please check Supabase policies.", "error");
        return false;
      }
    },
    [showToast],
  );

  const submitStakeholderVerification = useCallback(
    async (payload: StakeholderVerificationPayload) => {
      try {
        await signUpStakeholder(payload).catch((error) => {
          const message = error instanceof Error ? error.message : "";
          if (!message.toLowerCase().includes("already registered")) {
            throw error;
          }

          showToast("Stakeholder login already exists. Saving the verification request anyway.", "info");
        });
        await submitStakeholderVerificationRecord(payload);
        showToast("Verification request submitted. Admin review is required before account activation.", "success");
        return true;
      } catch (error) {
        console.error(error);
        showToast("Could not submit verification request. Please check Supabase policies.", "error");
        return false;
      }
    },
    [showToast],
  );

  const submitAdvocateVerification = useCallback(
    async (payload: AdvocateVerificationPayload) => {
      try {
        await signUpAdvocate(payload).catch((error) => {
          const message = error instanceof Error ? error.message : "";
          if (!message.toLowerCase().includes("already registered")) {
            throw error;
          }
          showToast("Advocate login already exists. Saving the verification request anyway.", "info");
        });
        await submitAdvocateVerificationRecord(payload);
        showToast("Advocate verification request submitted. Admin review is required before account activation.", "success");
        return true;
      } catch (error) {
        console.error(error);
        showToast("Could not submit advocate verification request. Please check Supabase policies.", "error");
        return false;
      }
    },
    [showToast],
  );

  const value = useMemo(
    () => ({
      applications,
      applyToTrial,
      authLoading,
      addTrial,
      deleteTrial,
      dismissToast,
      highContrast,
      language,
      login,
      logout,
      refreshTrials,
      setLanguage,
      showToast,
      submitContactMessage,
      submitEventRegistration,
      submitMembershipApplication,
      submitPatientRegistration,
      submitStakeholderTrialProposal,
      submitStakeholderVerification,
      submitAdvocateVerification,
      submitTrialInquiry,
      toasts,
      toggleHighContrast: () => setHighContrast((current) => !current),
      trials,
      updateTrial,
      updateTrialStatus,
      user,
    }),
    [
      applications,
      applyToTrial,
      authLoading,
      addTrial,
      deleteTrial,
      dismissToast,
      highContrast,
      language,
      login,
      logout,
      refreshTrials,
      showToast,
      submitContactMessage,
      submitEventRegistration,
      submitMembershipApplication,
      submitPatientRegistration,
      submitStakeholderTrialProposal,
      submitStakeholderVerification,
      submitAdvocateVerification,
      submitTrialInquiry,
      toasts,
      trials,
      updateTrial,
      updateTrialStatus,
      user,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }

  return context;
}
