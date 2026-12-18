import { describe, expect, it } from "vitest";
import { formatKr } from "@/lib/currency";

// Swedish grouping uses a (non-breaking) space; normalise so the test checks
// the format rather than which space character the ICU build emits.
const normalise = (s: string) => s.replace(/\s/g, " ");

describe("formatKr", () => {
  it("formats whole kronor with Swedish thousands grouping", () => {
    expect(normalise(formatKr(1250))).toBe("1 250 kr");
    expect(normalise(formatKr(190))).toBe("190 kr");
  });

  it("formats zero", () => {
    expect(formatKr(0)).toBe("0 kr");
  });
});
