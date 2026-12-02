## 1. Contract and services

- [x] 1.1 Add `removeResult` and `clearResults` to the shared API contract.
- [x] 1.2 Implement both in `RemageService` (delete temporary candidates; refuse
  while exporting / during an active batch) with IPC and preload bridge entries.
- [x] 1.3 Implement both in `BrowserService` (release result bytes; refuse during
  ZIP preparation / active batch; invalidate only a ZIP containing a removed result).
- [x] 1.4 Add focused service tests for native and browser behavior.

## 2. Renderer

- [x] 2.1 Add the Reset action and confirmation dialog beside Export all.
- [x] 2.2 Add a labeled Remove icon action to each result row with focus moving
  to the adjacent result (or the workspace when none remain).

## 3. Verification

- [x] 3.1 Run `pnpm typecheck`, `pnpm lint` and the full test suite.
- [ ] 3.2 Verify the Electron Results surface against the design.md review gate
  (light/dark, 800 × 600, keyboard/dialog focus) with a populated result list.
