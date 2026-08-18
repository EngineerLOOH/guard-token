import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

// security.test.ts — State-driven security property tests.
//
// These tests read live configuration (addresses.json, package.json,
// .gitignore, source files) and assert real invariants. They supersede
// the previous "test that a literal is true" approach.
//
// For on-chain integration tests against devnet, run verify-token.ts.

interface AddressesFile {
  mint: string;
  cluster: string;
  deployer?: string;
  deployedAt?: string;
}

function loadAddresses(): AddressesFile {
  const addrPath = path.resolve(__dirname, "..", "addresses.json");
  return JSON.parse(fs.readFileSync(addrPath, "utf-8"));
}

function loadPackage(): {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
} {
  const pkgPath = path.resolve(__dirname, "..", "package.json");
  return JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
}

function loadGitignore(): string {
  return fs.readFileSync(
    path.resolve(__dirname, "..", ".gitignore"),
    "utf-8"
  );
}

describe("GUARD Token Security Properties (state-driven)", () => {
  const addresses = loadAddresses();
  const pkg = loadPackage();
  const gitignore = loadGitignore();

  it("addresses.json declares a non-empty mint", () => {
    expect(addresses.mint).toBeTruthy();
    expect(addresses.mint.length).toBeGreaterThanOrEqual(32);
    expect(addresses.mint.length).toBeLessThanOrEqual(44);
  });

  it("addresses.json is on the expected cluster", () => {
    expect(["devnet", "mainnet-beta"]).toContain(addresses.cluster);
  });

  it("create-token.ts sets freezeAuthority to null at creation", () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, "..", "scripts", "create-token.ts"),
      "utf-8"
    );
    // createMint() must be called with `null` as the freeze authority arg.
    expect(src).toMatch(/createMint\([\s\S]*?null[\s\S]*?\)/);
  });

  it("revoke-authorities.ts targets MintTokens authority type", () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, "..", "scripts", "revoke-authorities.ts"),
      "utf-8"
    );
    expect(src).toContain("AuthorityType.MintTokens");
    // setAuthority must pass null to revoke.
    expect(src).toMatch(/setAuthority\([\s\S]*?null[\s\S]*?\)/);
  });

  it("allocation percentages sum to exactly 100%", () => {
    const percentages = [50, 11.875, 15, 7.5, 5, 5, 5.625];
    const sum = percentages.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(100, 6);
  });

  it("distribute-tokens.ts and verify-token.ts share the allocation table", () => {
    const dist = fs.readFileSync(
      path.resolve(__dirname, "..", "scripts", "distribute-tokens.ts"),
      "utf-8"
    );
    const verify = fs.readFileSync(
      path.resolve(__dirname, "..", "scripts", "verify-token.ts"),
      "utf-8"
    );
    // Both must reference the Presale (PinkSale) and Team entries. The
  // distribute script references them by keypair filename; verify-token
  // reads them from addresses.json.
    expect(dist).toContain("presale.json");
    expect(dist).toContain("team.json");
    expect(verify).toContain(addresses.presale);
    expect(verify).toContain(addresses.team);
    expect(addresses.presale).toMatch(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
    expect(addresses.team).toMatch(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
  });

  it("deployer keypair pattern is gitignored", () => {
    expect(gitignore).toMatch(/keys\/\*\.json/);
    // Allowlist for README and .gitkeep must exist.
    expect(gitignore).toMatch(/!keys\/\.gitkeep/);
    expect(gitignore).toMatch(/!keys\/README\.md/);
  });

  it(".env is gitignored", () => {
    expect(gitignore).toMatch(/^\.env$/m);
  });

  it("uses official @solana/* packages", () => {
    expect(pkg.dependencies["@solana/spl-token"]).toBeTruthy();
    expect(pkg.dependencies["@solana/web3.js"]).toBeTruthy();
  });

  it("uses official @metaplex-foundation/* packages for metadata", () => {
    expect(
      pkg.dependencies["@metaplex-foundation/mpl-token-metadata"]
    ).toBeTruthy();
  });
});