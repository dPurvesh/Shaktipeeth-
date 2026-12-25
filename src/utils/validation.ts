import { z } from "zod";

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "10minutemail.com",
  "10minutemail.net",
  "dispostable.com",
  "fakeinbox.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "maildrop.cc",
  "mailinator.com",
  "mailnesia.com",
  "mintemail.com",
  "sharklasers.com",
  "temp-mail.org",
  "tempail.com",
  "tempmail.com",
  "tempmail.net",
  "throwawaymail.com",
  "trashmail.com",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
]);

export function isDisposableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1];
  return Boolean(domain && DISPOSABLE_EMAIL_DOMAINS.has(domain));
}

export const emailSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toLowerCase() : ""),
  z
    .string()
    .min(1, "Email address is required.")
    .email("Please enter a valid email address.")
    .refine(
      (email) => !isDisposableEmail(email),
      "Temporary or disposable email addresses are not allowed. Please use a real email.",
    ),
);

export const nameSchema = (label = "Full name") =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : ""),
    z
      .string()
      .min(2, `${label} must be at least 2 characters.`)
      .max(100, `${label} is too long.`)
      .regex(/^[A-Za-z\s.'-]+$/, `${label} cannot contain numbers or special characters.`),
  );

export const citySchema = z.preprocess(
  (value) => (typeof value === "string" ? value.trim() : ""),
  z
    .string()
    .min(2, "Please enter a valid city name.")
    .max(80, "City name is too long.")
    .regex(/^[A-Za-z\s.'-]+$/, "City name cannot contain numbers or special characters."),
);

export const phoneSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.replace(/[\s()-]/g, "") : ""),
  z
    .string()
    .min(1, "Phone number is required.")
    .regex(
      /^(?:\+91|91|0)?[6-9]\d{9}$/,
      "Enter a valid 10-digit Indian mobile number.",
    ),
);

export const registrationPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .regex(/[A-Z]/, "Include at least one uppercase letter.")
  .regex(/[0-9]/, "Include at least one number.")
  .regex(/[^A-Za-z0-9]/, "Include at least one special character.");

export const loginPasswordSchema = z
  .string()
  .min(6, "Password must be at least 6 characters.");
