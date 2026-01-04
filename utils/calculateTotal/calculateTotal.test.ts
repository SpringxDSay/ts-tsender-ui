import { describe, it, expect } from "vitest";
import { calculateTotal } from "./calculateTotal"; // adjust path if needed

describe("calculateTotal", () => {
  it("should return 0 for empty string", () => {
    expect(calculateTotal("")).toBe(0);
  });

  it("should return 0 for whitespace only", () => {
    expect(calculateTotal("   ")).toBe(0);
  });

  it("should calculate total for newline delimited numbers", () => {
    expect(calculateTotal("100\n100\n100")).toBe(300);
  });

  it("should calculate total for comma delimited numbers", () => {
    expect(calculateTotal("100,100,100")).toBe(300);
  });

  it("should handle mixed delimiters", () => {
    expect(calculateTotal("100\n100,100")).toBe(300);
  });

  it("should handle numbers with spaces", () => {
    expect(calculateTotal("100, 100, 100")).toBe(300);
  });

  it("should handle multiple consecutive newlines", () => {
    expect(calculateTotal("100\n\n100")).toBe(200);
  });

  it("should ignore invalid numbers", () => {
    expect(calculateTotal("100\nabc\n100")).toBe(200);
  });

  it("should handle decimal numbers", () => {
    expect(calculateTotal("10.5\n20.5\n30")).toBe(61);
  });

  it("should handle single number", () => {
    expect(calculateTotal("100")).toBe(100);
  });

  it("should handle negative numbers", () => {
    expect(calculateTotal("100\n-50\n50")).toBe(100);
  });

  it("should handle mixed valid and invalid entries", () => {
    expect(calculateTotal("100\n\n50,abc,25")).toBe(175);
  });
});
