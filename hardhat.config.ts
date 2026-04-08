import { defineConfig } from "hardhat/config";

// --- Compiler settings ---
// Base compiler settings shared across profiles (from [profile.default] in foundry.toml)
// Note: evmVersion varies by solc version — cancun requires >=0.8.24
const baseSettings = {
  optimizer: {
    enabled: true,
    runs: 999999,
  },
  metadata: {
    bytecodeHash: "none" as const,
  },
};

// Cancun EVM version for solc >=0.8.24
const baseCompilerSettingsCancun = {
  ...baseSettings,
  evmVersion: "cancun" as const,
};

// For solc <0.8.24, cancun is not valid — use default (shanghai for 0.8.19, london for 0.8.15)
const baseCompilerSettings = {
  ...baseSettings,
};

// Dispute profile compiler settings — contracts with size constraints use 5000 optimizer runs
// All dispute-restricted files use pragma 0.8.15, so no cancun evmVersion
const disputeOverride = {
  version: "0.8.15",
  settings: {
    ...baseCompilerSettings,
    optimizer: {
      enabled: true,
      runs: 5000,
    },
  },
};

// Files that use the dispute compiler profile (from compilation_restrictions in foundry.toml)
const disputeProfileFiles: Record<string, typeof disputeOverride> = {
  "src/dispute/DisputeGameFactory.sol": disputeOverride,
  "src/dispute/FaultDisputeGame.sol": disputeOverride,
  "src/dispute/v2/FaultDisputeGameV2.sol": disputeOverride,
  "src/dispute/PermissionedDisputeGame.sol": disputeOverride,
  "src/dispute/v2/PermissionedDisputeGameV2.sol": disputeOverride,
  "src/dispute/zk/OPSuccinctFaultDisputeGame.sol": disputeOverride,
  "src/L1/OPContractsManager.sol": disputeOverride,
  "src/L1/OPContractsManagerStandardValidator.sol": disputeOverride,
  "src/L1/OptimismPortal2.sol": disputeOverride,
  "src/L1/ProtocolVersions.sol": disputeOverride,
  "src/L1/SystemConfig.sol": disputeOverride,
  "src/universal/OptimismMintableERC20Factory.sol": disputeOverride,
  "src/dispute/AnchorStateRegistry.sol": disputeOverride,
  "src/dispute/DelayedWETH.sol": disputeOverride,
  "src/universal/ProxyAdmin.sol": disputeOverride,
  "src/universal/Proxy.sol": disputeOverride,
  "src/L2/OptimismMintableERC721.sol": disputeOverride,
  "src/L2/OptimismMintableERC721Factory.sol": disputeOverride,
};

// Lite profile dispute settings — 0 optimizer runs
const liteDisputeOverride = {
  version: "0.8.15",
  settings: {
    ...baseCompilerSettings,
    optimizer: {
      enabled: false,
      runs: 0,
    },
  },
};

const liteDisputeProfileFiles: Record<string, typeof liteDisputeOverride> = Object.fromEntries(
  Object.keys(disputeProfileFiles).map((path) => [path, liteDisputeOverride]),
);

export default defineConfig({
  solidity: {
    profiles: {
      // [profile.default] — production build with optimizer
      // Multiple compiler versions needed: 0.8.15 (main), 0.8.25 (L2 contracts), 0.8.19 (EAS vendor)
      default: {
        // NOTE: Set preferWasm to true if native solc binaries are not available for your platform
        // (e.g., aarch64/ARM64 Linux). Remove this if running on x86-64.
        // preferWasm: true, // Uncomment if native solc is unavailable on your platform
        compilers: [
          { version: "0.8.25", settings: baseCompilerSettingsCancun },
          { version: "0.8.19", settings: baseCompilerSettings },
          { version: "0.8.15", settings: baseCompilerSettings },
        ],
        overrides: disputeProfileFiles,
      },

      // [profile.lite] — fast dev build, no optimization
      lite: {
        // preferWasm: true, // Uncomment if native solc is unavailable on your platform
        compilers: [
          {
            version: "0.8.25",
            settings: { ...baseCompilerSettingsCancun, optimizer: { enabled: false, runs: 0 } },
          },
          {
            version: "0.8.19",
            settings: { ...baseCompilerSettings, optimizer: { enabled: false, runs: 0 } },
          },
          {
            version: "0.8.15",
            settings: { ...baseCompilerSettings, optimizer: { enabled: false, runs: 0 } },
          },
        ],
        overrides: liteDisputeProfileFiles,
      },

      // [profile.cicoverage] — coverage build, no optimization, no compilation restrictions
      cicoverage: {
        // preferWasm: true, // Uncomment if native solc is unavailable on your platform
        compilers: [
          {
            version: "0.8.25",
            settings: { ...baseCompilerSettingsCancun, optimizer: { enabled: false, runs: 0 } },
          },
          {
            version: "0.8.19",
            settings: { ...baseCompilerSettings, optimizer: { enabled: false, runs: 0 } },
          },
          {
            version: "0.8.15",
            settings: { ...baseCompilerSettings, optimizer: { enabled: false, runs: 0 } },
          },
        ],
        // No overrides — compilation_restrictions = [] in foundry.toml
      },
    },
  },

  paths: {
    sources: "./src",
    tests: "./test",
  },

  test: {
    solidity: {
      // [fuzz] — foundry.toml default profile
      fuzz: {
        runs: 64,
      },

      // FFI enabled (foundry.toml: ffi = true)
      ffi: true,

      // Gas limit set to i64::MAX (foundry.toml: gas_limit = 9223372036854775807)
      gasLimit: 9223372036854775807n,

      // fs_permissions mapped from foundry.toml
      fsPermissions: {
        readWriteFile: ["./.resource-metering.csv"],
        dangerouslyReadWriteDirectory: [
          "./snapshots/",
          "./deployments/",
          "./.testdata/",
        ],
        readDirectory: [
          "./deploy-config/",
          "./deploy-config-periphery/",
          "./broadcast/",
          "./forge-artifacts/",
          "./kout-deployment",
          "./test/fixtures",
          "./lib/superchain-registry/superchain/configs/",
          "./lib/superchain-registry/validation/standard/",
        ],
      },

      // TODO: Foundry profiles ci, ciheavy, lite override fuzz/invariant settings per profile.
      // Hardhat build profiles only cover compiler settings, not test settings.
      // Fuzz/invariant settings here reflect [profile.default] values.
      // Profile overrides:
      //   [profile.ci]       fuzz.runs=128, invariant.runs=64, invariant.depth=32
      //   [profile.ciheavy]  fuzz.runs=20000, fuzz.timeout=300, invariant.runs=128, invariant.depth=512, invariant.timeout=300
      //   [profile.lite]     fuzz.runs=8, invariant.runs=8, invariant.depth=8
      //   [profile.cicoverage] fuzz.runs=1, invariant.runs=1, invariant.depth=1

      // TODO: isolate is used as inline config (forge-config: default.isolate = true) on 7 test
      // functions in 3 files, but is NOT yet supported as inline config in Hardhat.
      // NOT setting globally — would dramatically slow the entire test suite.
      // See: https://github.com/NomicFoundation/edr/issues/1349
      // Affected files:
      //   test/L2/CrossL2Inbox.t.sol (5 functions)
      //   test/integration/ExecutingMessageEmitted.t.sol (1 function)
      //   test/integration/EventLogger.t.sol (1 function)
    },
  },

  // TODO: Foundry-only settings with no direct Hardhat equivalent:
  // - out = 'forge-artifacts' — Hardhat uses its own artifacts/ + cache/ dirs
  // - build_info_path = 'artifacts/build-info' — Hardhat manages build info internally
  // - extra_output = ['devdoc', 'userdoc', 'metadata', 'storageLayout'] — configure via solc outputSelection if needed
  // - ast = true — Hardhat includes AST by default
  // - ignored_error_codes = ["transient-storage", "code-size", "init-code-size", "too-many-warnings", 5159, 2424, 8429]
  //   No direct Hardhat equivalent for compiler warning suppression
  // - deny = "warnings" — No direct Hardhat equivalent
  // - [fmt] — forge fmt works standalone regardless of build tool
  // - [lint] — Foundry-only
  // - [profile.kprove] — Kontrol-specific profile, no Hardhat equivalent
  // - dynamic_test_linking — Foundry-only (not used by this project)
});
