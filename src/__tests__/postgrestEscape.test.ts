import { describe, expect, it } from "vitest";
import { quotePostgrestFilterValue } from "../utils/postgrest";

describe("quotePostgrestFilterValue", () => {
  it("wraps standard emails in double quotes", () => {
    expect(quotePostgrestFilterValue("user@example.com")).toBe('"user@example.com"');
  });

  it("escapes embedded quotes and backslashes", () => {
    expect(quotePostgrestFilterValue('a"b\\c@example.com')).toBe('"a\\"b\\\\c@example.com"');
  });

  it("safely quotes special filter delimiters like commas and parens", () => {
    expect(quotePostgrestFilterValue("a,b(c)@example.com")).toBe('"a,b(c)@example.com"');
  });
});
