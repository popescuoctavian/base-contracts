# Foundry Migration Analysis: base-contracts

## Project Overview

- **Source directory:** `src/` (168 `.sol` files)
- **Test directory:** `test/`
- **Script directories:** `scripts/`, `script/`
- **Interfaces directory:** `interfaces/`
- **Output directory:** `forge-artifacts` (non-standard)
- **Build info:** `artifacts/build-info`
- **No `package.json`** — pure Forge project, build/test via `just` (justfile)
- **No lockfile** — no npm/yarn/pnpm lockfile exists
- **Selected package manager:** `pnpm` (default, since no lockfile exists)

## Dependencies (lib/)

All 15 dependencies are git submodules installed via `forge install` / `make deps`:

| Submodule | Remapping |
|-----------|-----------|
| `forge-std` | `forge-std/=lib/forge-std/src` |
| `kontrol-cheatcodes` | `kontrol-cheatcodes/=lib/kontrol-cheatcodes/src` |
| `lib-keccak` | `@lib-keccak/=lib/lib-keccak/contracts/lib` |
| `openzeppelin-contracts` | `@openzeppelin/contracts/=lib/openzeppelin-contracts/contracts` |
| `openzeppelin-contracts-upgradeable` | `@openzeppelin/contracts-upgradeable/=lib/openzeppelin-contracts-upgradeable/contracts` |
| `openzeppelin-contracts-v5` | `@openzeppelin/contracts-v5/=lib/openzeppelin-contracts-v5/contracts` |
| `solmate` | `@rari-capital/solmate/=lib/solmate` |
| `solady` | `solady/=lib/solady/src/`, `@solady/=lib/solady/src` |
| `solady-v0.0.245` | `@solady-v0.0.245/=lib/solady-v0.0.245/src` |
| `safe-contracts` | `safe-contracts/=lib/safe-contracts/contracts` |
| `nitro-validator` | (no explicit remapping) |
| `op-enclave` | (no explicit remapping) |
| `risc0-ethereum` | `openzeppelin/=lib/risc0-ethereum/lib/openzeppelin-contracts/` |
| `sp1-contracts` | (no explicit remapping) |
| `superchain-registry` | (no explicit remapping) |
| `ds-test` | `ds-test/=lib/forge-std/lib/ds-test/src` |

Additionally, `interfaces/=interfaces` remapping is configured.

## foundry.toml Settings

### [profile.default]

| Setting | Value |
|---------|-------|
| `src` | `src` |
| `out` | `forge-artifacts` |
| `script` | `scripts` |
| `build_info_path` | `artifacts/build-info` |
| `optimizer` | `true` |
| `optimizer_runs` | `999999` |
| `extra_output` | `['devdoc', 'userdoc', 'metadata', 'storageLayout']` |
| `bytecode_hash` | `none` |
| `ast` | `true` |
| `evm_version` | `cancun` |
| `ffi` | `true` |
| `gas_limit` | `9223372036854775807` (i64::MAX) |
| `ignored_error_codes` | `["transient-storage", "code-size", "init-code-size", "too-many-warnings", 5159, 2424, 8429]` |
| `deny` | `warnings` |

### additional_compiler_profiles + compilation_restrictions

A `dispute` compiler profile with `optimizer_runs = 5000` is applied to 18 specific contract files:
- `src/dispute/DisputeGameFactory.sol`
- `src/dispute/FaultDisputeGame.sol`
- `src/dispute/v2/FaultDisputeGameV2.sol`
- `src/dispute/PermissionedDisputeGame.sol`
- `src/dispute/v2/PermissionedDisputeGameV2.sol`
- `src/dispute/zk/OPSuccinctFaultDisputeGame.sol`
- `src/L1/OPContractsManager.sol`
- `src/L1/OPContractsManagerStandardValidator.sol`
- `src/L1/OptimismPortal2.sol`
- `src/L1/ProtocolVersions.sol`
- `src/L1/SystemConfig.sol`
- `src/universal/OptimismMintableERC20Factory.sol`
- `src/dispute/AnchorStateRegistry.sol`
- `src/dispute/DelayedWETH.sol`
- `src/universal/ProxyAdmin.sol`
- `src/universal/Proxy.sol`
- `src/L2/OptimismMintableERC721.sol`
- `src/L2/OptimismMintableERC721Factory.sol`

### [fuzz]

| Setting | Value |
|---------|-------|
| `runs` | `64` |

### [fmt]

| Setting | Value |
|---------|-------|
| `line_length` | `120` |
| `multiline_func_header` | `all` |
| `bracket_spacing` | `true` |
| `wrap_comments` | `true` |

### [lint]

| Setting | Value |
|---------|-------|
| `lint_on_build` | `false` |

### fs_permissions

| Access | Path |
|--------|------|
| `read-write` | `./.resource-metering.csv` |
| `read-write` | `./snapshots/` |
| `read-write` | `./deployments/` |
| `read` | `./deploy-config/` |
| `read` | `./deploy-config-periphery/` |
| `read` | `./broadcast/` |
| `read` | `./forge-artifacts/` |
| `read-write` | `./.testdata/` |
| `read` | `./kout-deployment` |
| `read` | `./test/fixtures` |
| `read` | `./lib/superchain-registry/superchain/configs/` |
| `read` | `./lib/superchain-registry/validation/standard/` |

### Profiles

#### [profile.ci]
- `fuzz.runs = 128`
- `invariant.runs = 64`
- `invariant.depth = 32`

#### [profile.cicoverage]
- `optimizer = false`
- `compilation_restrictions = []`
- `fuzz.runs = 1`
- `invariant.runs = 1`
- `invariant.depth = 1`

#### [profile.ciheavy]
- `fuzz.runs = 20000`
- `fuzz.timeout = 300`
- `invariant.runs = 128`
- `invariant.depth = 512`
- `invariant.timeout = 300`

#### [profile.lite]
- `optimizer = false`
- `optimizer_runs = 0`
- `fuzz.runs = 8`
- `invariant.runs = 8`
- `invariant.depth = 8`
- Has its own `additional_compiler_profiles` and `compilation_restrictions` (dispute profile with 0 optimizer runs)

#### [profile.kprove]
- `src = 'test/kontrol/proofs'`
- `out = 'kout-proofs'`
- `test = 'test/kontrol/proofs'`
- `script = 'test/kontrol/proofs'`

## remappings.txt

The root `remappings.txt` contains 3 entries:
```
@openzeppelin/contracts/=lib/openzeppelin-contracts/contracts
@openzeppelin/contracts-upgradeable/=lib/openzeppelin-contracts-upgradeable/contracts
@solady/=lib/solady/src/
```

The full set of remappings is in `foundry.toml` (14 entries).

## Inline Test Config (forge-config:)

All directives are at **function level** (supported in Hardhat).

### `isolate = true` (7 instances, 3 files)
- `test/L2/CrossL2Inbox.t.sol` — 5 test functions
- `test/integration/ExecutingMessageEmitted.t.sol` — 1 test function
- `test/integration/EventLogger.t.sol` — 1 test function

**Note:** `isolate` is NOT yet supported inline in Hardhat (see [edr#1349](https://github.com/NomicFoundation/edr/issues/1349)). Cannot set globally as workaround — would dramatically slow all tests.

### `allow_internal_expect_revert = true` (function-level, 2 files)
- `test/libraries/DeployUtils.t.sol` — 1 test function
- `test/libraries/rlp/RLPReader.t.sol` — ~25 test functions

**Note:** `allowInternalExpectRevert` IS supported inline in Hardhat 3.3.0+. Safe to set globally as well (behaviorally neutral).

## Absolute Imports

**435 files** contain absolute imports (1989 total occurrences). Patterns used:
- `import "src/..."` — source contracts
- `import "test/..."` — test helpers
- `import "scripts/..."` — deployment scripts
- `import "interfaces/..."` — interface files
- `import "lib/..."` — library files (already covered by remappings)

**Decision:** Use remappings (far exceeds 10-file threshold).

## Package.json Scripts

**No `package.json` exists.** All build/test/lint commands are in `justfile` and `Makefile`. Key Forge-dependent commands:
- `forge build` (various profiles)
- `forge test` (various profiles and flags)
- `forge coverage`
- `forge fmt` / `forge fmt --check`
- `forge script` (deployment scripts)
- `forge install`
- `forge build --sizes` (size check)

## zkSync

**No zkSync profiles or contracts in project source.** Only zkSync files are in lib dependencies (solady tests, nitro-validator sub-deps). 0% of project codebase affected.
