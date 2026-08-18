import { describe, it, expect } from "vitest";

/**
 * metadata.test.ts — Validation tests for token metadata.
 */

describe("GUARD Token Metadata", () => {
  const metadata = {
    name: "GUARD",
    symbol: "GUARD",
    description: "GUARD is a Solana MEV and slippage protection utility token.",
    seller_fee_basis_points: 0,
  };

  it("name should not exceed 32 characters", () => {
    expect(metadata.name.length).toBeLessThanOrEqual(32);
  });

  it("symbol should not exceed 10 characters", () => {
    expect(metadata.symbol.length).toBeLessThanOrEqual(10);
  });

  it("symbol should be uppercase", () => {
    expect(metadata.symbol).toBe(metadata.symbol.toUpperCase());
  });

  it("should have seller fee basis points set to 0", () => {
    expect(metadata.seller_fee_basis_points).toBe(0);
  });

  it("should have a non-empty description", () => {
    expect(metadata.description.length).toBeGreaterThan(0);
  });

  it("description should not exceed 2000 characters", () => {
    expect(metadata.description.length).toBeLessThanOrEqual(2000);
  });
});
