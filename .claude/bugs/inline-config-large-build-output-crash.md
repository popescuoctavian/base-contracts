# Inline config parser crashes with ERR_STRING_TOO_LONG on large test build outputs

## Issue title

`ERR_STRING_TOO_LONG` crash in inline config parser when test build output exceeds ~512MB

## Steps to reproduce

1. Create a Hardhat 3 project with:
   - ~200+ Solidity test files compiled with solc 0.8.15
   - `optimizer.runs: 999999` (very high optimizer runs)
   - At least one file containing `/// forge-config:` inline config directives
2. Run `npx hardhat compile` — succeeds
3. Run `npx hardhat test solidity` — crashes

## Minimal reproduction

```typescript
// hardhat.config.ts
import { defineConfig } from "hardhat/config";

export default defineConfig({
  solidity: {
    compilers: [
      {
        version: "0.8.15",
        settings: {
          optimizer: { enabled: true, runs: 999999 },
          metadata: { bytecodeHash: "none" },
        },
      },
    ],
  },
  paths: { sources: "./src", tests: "./test" },
});
```

With ~200+ test files and at least one containing `/// forge-config:` or `/// hardhat-config:`.

## Expected vs actual behaviour

| | Description |
|---|---|
| **Expected** | Test runner parses inline config and runs tests |
| **Actual** | Crash: `Error: Cannot create a string longer than 0x1fffffe8 characters` |

## Observed error message

```
Error: Cannot create a string longer than 0x1fffffe8 characters
    at TextDecoder.decode (node:internal/encoding:449:16)
    at bytesToUtf8String (.../@nomicfoundation/hardhat-utils/src/bytes.ts:59:28)
    at collectRawOverrides (.../hardhat/src/internal/builtin-plugins/solidity-test/inline-config/index.ts:157:7)
    at getTestFunctionOverrides (.../hardhat/src/internal/builtin-plugins/solidity-test/inline-config/index.ts:55:27)
    at runSolidityTests (.../hardhat/src/internal/builtin-plugins/solidity-test/task-action.ts:172:33)
```

## Root cause analysis

1. `buildInfoContainsInlineConfig()` checks whether the build info bytes contain `"forge-config:"` or `"hardhat-config:"` — returns `true` if any file in the compilation job has inline config.
2. When `true`, `collectRawOverrides()` at `inline-config/index.ts:156-157` loads the **entire** build output:
   ```typescript
   const buildInfoOutput: SolidityBuildInfoOutput = JSON.parse(
     bytesToUtf8String(buildInfoAndOutput.output),
   );
   ```
3. With 999999 optimizer runs and ~200 test files, the build output (`*.output.json`) is **898MB**.
4. `bytesToUtf8String()` calls `TextDecoder.decode()` which fails because Node.js has a ~512MB string length limit (`0x1fffffe8` = 536,870,888 characters).

## Failing call chain

- `runSolidityTests` at `task-action.ts:172`
  → `getTestFunctionOverrides` at `inline-config/index.ts:55`
  → `collectRawOverrides` at `inline-config/index.ts:157`
  → `bytesToUtf8String` at `@nomicfoundation/hardhat-utils/src/bytes.ts:59`
  → `TextDecoder.decode` (Node.js internal — 512MB limit)

## Which tests fail

All tests fail — the test runner crashes before executing any tests.

## Suggested fix direction

Instead of loading the entire build output as a single string, the inline config parser could:

1. **Stream-parse the JSON** — use a streaming JSON parser to extract only the `sources[*].ast` fields needed for inline config extraction, avoiding loading the full bytecode/abi data into memory.
2. **Chunk the string conversion** — split the `Uint8Array` into chunks smaller than Node.js's string limit and parse them.
3. **Read only the AST portion** — since inline config is extracted from AST nodes (`extractInlineConfigFromAst`), the parser only needs the `.output.sources[*].ast` fields. The bytecode/abi data that dominates the output size is never used.

Option 3 is the most targeted fix — the build output is dominated by `contracts[*].evm.bytecode` and `contracts[*].evm.deployedBytecode` which are not needed for inline config parsing.

## Workaround

Remove all `/// forge-config:` and `/// hardhat-config:` inline directive strings from the compiled source so that `buildInfoContainsInlineConfig()` returns `false` and the parser skips loading the large output entirely. The directives must not appear even inside comments — the check is a raw byte-level search.

**Note:** Reducing `optimizer.runs` does NOT fix this. Even with `runs: 200`, the test build output for 173 files is ~840MB — still well above the 512MB limit. The only effective workaround is preventing the parser from attempting to load the output at all.

**Workaround applied** in this migration — all `forge-config:` directives were commented out and the string broken (`forge-config:` instead of `forge-config:`) so the byte-level search doesn't match. `allowInternalExpectRevert` is set globally in the config instead. `isolate` directives are documented as a gap.

## Environment

- Hardhat 3.3.0
- Node.js v22+
- 200+ test files compiled with solc 0.8.15, optimizer_runs=999999
- Test build output: 898MB (`cache/test-artifacts/build-info/solc-0_8_15-*.output.json`)
