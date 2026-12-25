import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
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
  verifySignupOtp,
  resendVerificationCode as resendVerificationCodeApi,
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
  status: "Submitted" | "Under Review" | "Matched";
  submittedAt: string;
}

interface AppContextValue {
  applications: Application[];
  applyToTrial: (trial: Trial) => Promise<boolean>;
  addTrial: (trial: Trial) => Promise<void>;
  authLoading: boolean;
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
  submitPatientRegistration: (payload: PatientRegistrationPayload) => Promise<{ ok: boolean; needsEmailVerification: boolean }>;
  submitStakeholderTrialProposal: (payload: StakeholderTrialProposalPayload) => Promise<boolean>;
  submitStakeholderVerification: (payload: StakeholderVerificationPayload) => Promise<{ ok: boolean; needsEmailVerification: boolean }>;
  submitAdvocateVerification: (payload: AdvocateVerificationPayload) => Promise<{ ok: boolean; needsEmailVerification: boolean }>;
  verifyEmailCode: (email: string, code: string) => Promise<User>;
  resendVerificationCode: (email: string) => Promise<void>;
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
  const [language, setLanguage] = useState<"English" | "Hindi">("English");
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

    const loadInitialData = async () => {
      try {
        const [remoteTrials, currentUser] = await Promise.all([
          fetchTrials(),
          isSupabaseConfigured ? getCurrentUser().catch(() => null) : Promise.resolve(null),
        ]);

        if (!active) return;

        if (remoteTrials && remoteTrials.length > 0) {
          setTrials(remoteTrials);
        }

        if (currentUser) {
          setUser(currentUser);
          const remoteApplications = await fetchMyApplications().catch(() => []);
          if (active) {
            setApplications(remoteApplications);
          }
        }
      } catch (error) {
        console.error("Error loading initial app data:", error);
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    };

    void loadInitialData();

    return () => {
      active = false;
    };
  }, [showToast]);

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
        if (["Doctor", "Patient Advocate", "CRO", "Pharma Company"].includes(role)) {
          const verificationStatus = await fetchStakeholderVerificationStatus(email).catch((error) => {
            console.error(error);
            return null;
          });
          // We no longer block login here. The Dashboard components will check status 
          // and route to the Pending Workspace if not approved.
        }
        setUser(authenticatedUser);
        const remoteApplications = await fetchMyApplications().catch(() => []);
        setApplications(role === "Patient" ? remoteApplications : []);
        showToast(`${role} login successful.`, "success");
        return true;
      } catch (error) {
        console.error(error);
        const msg = error instanceof Error ? error.message : "";
        if (msg === "EMAIL_NOT_CONFIRMED") {
          showToast("Please verify your email with the 6-digit code sent to your inbox before signing in.", "info");
        } else {
          showToast(msg || "Login failed. Please check your credentials.", "error");
        }
        return false;
      }
    },
    [showToast],
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      await signOut().catch((error) => console.error(error));
    }
    setUser(null);
    setApplications([]);
    showToast("You have been logged out.", "info");
  }, [showToast]);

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
          ? " Check that 0001_baseline_snapshot.sql is applied and RLS policies allow inserts."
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
        const { userId, needsEmailVerification } = await signUpPatient(payload);
        await submitPatientRegistrationRecord(payload, userId);
        if (needsEmailVerification) {
          showToast("We sent a 6-digit verification code to your email.", "info");
          return { ok: true, needsEmailVerification: true };
        }
        setUser({ name: payload.name, email: payload.email, role: "Patient" });
        setApplications([]);
        showToast("Patient profile saved in Supabase and consent recorded.", "success");
        return { ok: true, needsEmailVerification: false };
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : "";
        showToast(message || "Patient registration could not be saved.", "error");
        return { ok: false, needsEmailVerification: false };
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
      let needsEmailVerification = false;
      try {
        const signupResult = await signUpStakeholder(payload).catch((error) => {
          const message = error instanceof Error ? error.message : "";
          if (!message.toLowerCase().includes("already registered")) {
            throw error;
          }

          showToast("Stakeholder login already exists. Saving the verification request anyway.", "info");
          return null;
        });
        needsEmailVerification = Boolean(signupResult?.needsEmailVerification);
        await submitStakeholderVerificationRecord(payload);
        showToast(
          needsEmailVerification
            ? "Request saved. Enter the 6-digit code sent to your email to verify your address."
            : "Verification request submitted. Admin review is required before account activation.",
          "success",
        );
        return { ok: true, needsEmailVerification };
      } catch (error) {
        console.error(error);
        showToast("Could not submit verification request. Please check Supabase policies.", "error");
        return { ok: false, needsEmailVerification: false };
      }
    },
    [showToast],
  );

  const submitAdvocateVerification = useCallback(
    async (payload: AdvocateVerificationPayload) => {
      let needsEmailVerification = false;
      try {
        const signupResult = await signUpAdvocate(payload).catch((error) => {
          const message = error.message || "";
          if (!message.toLowerCase().includes("already registered")) {
            throw error;
          }
          showToast("Advocate login already exists. Saving the verification request anyway.", "info");
          return null;
        });
        needsEmailVerification = Boolean(signupResult?.needsEmailVerification);
        await submitAdvocateVerificationRecord(payload);
        showToast(
          needsEmailVerification
            ? "Request saved. Enter the 6-digit code sent to your email to verify your address."
            : "Advocate verification request submitted. Admin review is required before account activation.",
          "success",
        );
        return { ok: true, needsEmailVerification };
      } catch (error) {
        console.error(error);
        showToast("Could not submit advocate verification request. Please check Supabase policies.", "error");
        return { ok: false, needsEmailVerification: false };
      }
    },
    [showToast],
  );

  const verifyEmailCode = useCallback(
    async (email: string, code: string) => {
      const verifiedUser = await verifySignupOtp(email, code);
      if (verifiedUser.role === "Patient") {
        setUser(verifiedUser);
        setApplications([]);
      }
      showToast("Email verified successfully.", "success");
      return verifiedUser;
    },
    [showToast],
  );

  const resendVerificationCode = useCallback(
    async (email: string) => {
      await resendVerificationCodeApi(email);
      showToast("Verification code sent.", "info");
    },
    [showToast],
  );

  const value = useMemo(
    () => ({
      applications,
      applyToTrial,
      addTrial,
      authLoading,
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
      verifyEmailCode,
      resendVerificationCode,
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
      addTrial,
      authLoading,
      deleteTrial,
      dismissToast,
      highContrast,
      language,
      login,
      logout,
      showToast,
      submitContactMessage,
      submitEventRegistration,
      submitMembershipApplication,
      submitPatientRegistration,
      submitStakeholderTrialProposal,
      submitStakeholderVerification,
      submitAdvocateVerification,
      verifyEmailCode,
      resendVerificationCode,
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
