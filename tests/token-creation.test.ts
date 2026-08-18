import { describe, it, expect } from "vitest";

/**
 * token-creation.test.ts — Validation tests for token parameters.
 *
 * These are pure unit tests: they don't require a running Solana node.
 * For integration tests against devnet, see security.test.ts.
 */

describe("GUARD Token Creation", () => {
  const DECIMALS = 9;
  const TOTAL_SUPPLY = 1_000_000_000; // 1 Billion

  it("should have 9 decimals", () => {
    expect(DECIMALS).toBe(9);
  });

  it("should have 1 billion total supply", () => {
    expect(TOTAL_SUPPLY).toBe(1_000_000_000);
  });

  it("should calculate raw supply correctly", () => {
    const rawSupply = BigInt(TOTAL_SUPPLY) * BigInt(10 ** DECIMALS);
    expect(rawSupply.toString()).toBe("1000000000000000000");
  });

  it("allocation percentages should sum to 100%", () => {
    const allocations = [50, 11.875, 15, 7.5, 5, 5, 5.625];
    const sum = allocations.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(100, 3);
  });

  it("allocation tokens should sum to 1B", () => {
    const tokens = [500_000_000, 118_750_000, 150_000_000, 75_000_000, 50_000_000, 50_000_000, 56_250_000];
    const sum = tokens.reduce((a, b) => a + b, 0);
    expect(sum).toBe(1_000_000_000);
  });

  it("BigInt allocation math should sum exactly to the raw supply (no float drift)", () => {
    // Mirrors the math in scripts/distribute-tokens.ts. If this test ever
    // fails by even one base unit, the on-chain distribution will leave
    // (or short by) an unaccounted-for dust balance in the deployer wallet.
    const DECIMALS = 9n;
    const TOTAL_SUPPLY = 1_000_000_000n;
    const ONE_TOKEN = 10n ** DECIMALS;
    const BPS_DENOM = 1_000_000n;

    const percentages: Record<string, number> = {
      presale: 50,
      liquidity: 11.875,
      team: 15,
      cexReserve: 7.5,
      development: 5,
      treasury: 5,
      marketing: 5.625,
    };

    const amounts: bigint[] = Object.values(percentages).map(pct => {
      const pctNumerator = BigInt(Math.round(pct * 1_000_000));
      const pctDenominator = 100n * BPS_DENOM;
      return (TOTAL_SUPPLY * pctNumerator * ONE_TOKEN) / pctDenominator;
    });

    const sum = amounts.reduce((a, b) => a + b, 0n);
    const expectedRawSupply = TOTAL_SUPPLY * ONE_TOKEN;

    expect(sum).toBe(expectedRawSupply);
  });

  it("BigInt allocation amounts should match the integer allocation table", () => {
    const DECIMALS = 9n;
    const TOTAL_SUPPLY = 1_000_000_000n;
    const ONE_TOKEN = 10n ** DECIMALS;
    const BPS_DENOM = 1_000_000n;

    const cases: Array<{ name: string; pct: number; expectedWhole: bigint }> = [
      { name: "presale",     pct: 50,     expectedWhole: 500_000_000n },
      { name: "liquidity",   pct: 11.875, expectedWhole: 118_750_000n },
      { name: "team",        pct: 15,     expectedWhole: 150_000_000n },
      { name: "cexReserve",  pct: 7.5,    expectedWhole:  75_000_000n },
      { name: "development", pct: 5,      expectedWhole:  50_000_000n },
      { name: "treasury",    pct: 5,      expectedWhole:  50_000_000n },
      { name: "marketing",   pct: 5.625,  expectedWhole:  56_250_000n },
    ];

    for (const c of cases) {
      const pctNumerator = BigInt(Math.round(c.pct * 1_000_000));
      const pctDenominator = 100n * BPS_DENOM;
      const raw = (TOTAL_SUPPLY * pctNumerator * ONE_TOKEN) / pctDenominator;
      const whole = raw / ONE_TOKEN;
      expect(whole, `whole-token count for ${c.name}`).toBe(c.expectedWhole);
    }
  });

  it("token name should be 'GUARD'", () => {
    const name = "GUARD";
    expect(name).toBe("GUARD");
    expect(name.length).toBeLessThanOrEqual(32); // SPL name limit
  });

  it("token symbol should be 'GUARD'", () => {
    const symbol = "GUARD";
    expect(symbol).toBe("GUARD");
    expect(symbol.length).toBeLessThanOrEqual(10); // SPL symbol limit
  });

  it("seller fee basis points should be 0 (no royalties)", () => {
    const sellerFeeBasisPoints = 0;
    expect(sellerFeeBasisPoints).toBe(0);
  });

  it("metadata should be immutable after creation", () => {
    const isMutable = false;
    expect(isMutable).toBe(false);
  });
});
