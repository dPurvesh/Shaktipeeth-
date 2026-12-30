import type { Role } from "../../types";
import { assertSupabase, type AuthenticatedUser, type AdvocateVerificationPayload, type PatientRegistrationPayload, type StakeholderVerificationPayload } from "./shared";

export async function signUpPatient(payload: PatientRegistrationPayload) {
  const client = assertSupabase();
  if (!payload.password || payload.password.length < 6) {
    throw new Error("Please enter a password of at least 6 characters.");
  }
  const { data, error } = await client.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: {
        full_name: payload.name,
        role: "Patient",
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Supabase has rate-limited email signup requests. Wait a minute and try again, or disable email confirmations for local testing.");
    }

    if (message.includes("already registered") || message.includes("user already exists")) {
      throw new Error("This email is already registered. Please sign in instead of creating a new account.");
    }

    throw error;
  }

  return data.user?.id ?? null;
}

export async function signUpStakeholder(payload: StakeholderVerificationPayload) {
  const client = assertSupabase();
  if (!payload.password || payload.password.length < 6) {
    throw new Error("Please enter a password of at least 6 characters.");
  }
  const { data, error } = await client.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: {
        full_name: payload.doctorName || "Stakeholder",
        role: payload.roleType === "Doctor / Investigator" ? "Doctor" : payload.roleType,
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Supabase has rate-limited signup requests. Wait a minute and try again, or disable email confirmations for local testing.");
    }

    if (message.includes("already registered") || message.includes("user already exists")) {
      throw new Error("This email is already registered. Use the existing password or reset it in Supabase Auth.");
    }

    throw error;
  }

  return data.user?.id ?? null;
}

export async function signIn(email: string, password: string, requestedRole: Role): Promise<AuthenticatedUser> {
  const client = assertSupabase();
  const cleanEmail = email.trim().toLowerCase();

  const { data, error } = await client.auth.signInWithPassword({ email: cleanEmail, password });
  if (error || !data.user) {
    throw error ?? new Error("Sign in failed. Please check your credentials.");
  }

  const authUser = data.user;
  const rawAppRole = String(authUser?.app_metadata?.role ?? "");
  const rawUserRole = String(authUser?.user_metadata?.role ?? "");
  const normalizedAppRole = rawAppRole === "Investigator" ? "Doctor" : rawAppRole;
  const normalizedUserRole = rawUserRole === "Investigator" ? "Doctor" : rawUserRole;
  const role = normalizedAppRole || normalizedUserRole || "Patient";

  if (requestedRole === "Admin") {
    if (normalizedAppRole.toLowerCase() !== "admin") {
      await client.auth.signOut();
      throw new Error("This account is not configured as an Admin in Supabase Auth app_metadata.");
    }
  }

  // Prevent logging in as a different stakeholder role than what's in the database
  if (requestedRole !== "Admin" && requestedRole !== "Patient" && role !== "Patient" && role !== requestedRole) {
    await client.auth.signOut();
    throw new Error(`Account role mismatch. This account is registered as a ${role}, not a ${requestedRole}.`);
  }

  return {
    name: String(authUser?.user_metadata?.full_name ?? cleanEmail.split("@")[0]?.replace(/[._-]/g, " ") ?? requestedRole),
    email: cleanEmail,
    role: requestedRole === "Admin" ? "Admin" : (role as Role),
  };
}

export async function signOut() {
  const client = assertSupabase();
  await client.auth.signOut();
}

export async function changeUserPassword(newPassword: string) {
  const client = assertSupabase();
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw error;
}


export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const client = assertSupabase();
  const { data } = await client.auth.getUser();

  if (!data.user?.email) {
    return null;
  }

  const rawAppRole = String(data.user.app_metadata?.role ?? "");
  const rawUserRole = String(data.user.user_metadata?.role ?? "");
  const appRole = rawAppRole === "Investigator" ? "Doctor" : rawAppRole;
  const userRole = rawUserRole === "Investigator" ? "Doctor" : rawUserRole;
  const validRoles = ["Patient", "Doctor", "Patient Advocate", "CRO", "Pharma Company", "Admin"];
  const role: Role = appRole.toLowerCase() === "admin"
    ? "Admin"
    : validRoles.includes(userRole) && userRole.toLowerCase() !== "admin"
      ? (userRole as Role)
      : "Patient";

  return {
    name: String(data.user.user_metadata?.full_name ?? data.user.email.split("@")[0]?.replace(/[._-]/g, " ") ?? "User"),
    email: data.user.email,
    role,
    id: data.user.id
  };
}


export async function signUpAdvocate(payload: AdvocateVerificationPayload) {
  const client = assertSupabase();
  if (!payload.password || payload.password.length < 6) {
    throw new Error("Please enter a password of at least 6 characters.");
  }
  const { data, error } = await client.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: {
        full_name: payload.advocateName || "Patient Advocate",
        role: "Patient Advocate",
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("rate limit") || message.includes("too many requests")) {
      throw new Error("Supabase has rate-limited signup requests. Wait a minute and try again.");
    }
    if (message.includes("already registered") || message.includes("user already exists")) {
      throw new Error("This email is already registered. Use the existing password or reset it in Supabase Auth.");
    }
    throw error;
  }

  return data.user?.id ?? null;
}
