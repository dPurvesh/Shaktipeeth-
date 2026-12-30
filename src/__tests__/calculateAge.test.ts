import { describe, expect, it } from "vitest";
import { calculateAge } from "../utils/calculateAge";

describe("calculateAge", () => {
  it("returns 0 for missing or invalid date", () => {
    expect(calculateAge("")).toBe(0);
    expect(calculateAge("not-a-date")).toBe(0);
  });

  it("computes accurate age for past birthdays", () => {
    const now = new Date();
    const year = now.getUTCFullYear() - 35;
    const dob = `${year}-01-01`;
    expect(calculateAge(dob)).toBe(35);
  });
});
