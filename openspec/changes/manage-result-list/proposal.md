## Why

After a large batch, every result stays in the Results list until the session
ends, and Export all publishes all of them. A user who only needs some of the
results cannot prune the list, and cannot start over with a clean list without
also clearing the queue.

## What Changes

- Add a per-result Remove icon action that discards that result from the
  session's Results list (and therefore from Export all / ZIP selection).
- Add a Reset action beside Export all that, after an explicit confirmation
  dialog, discards every retained result while keeping the queue.
- Neither action modifies original images or files already exported/downloaded.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `safe-batch-export`: Users can discard individual or all retained results.

## Impact

- Shared API contract gains `removeResult(resultId)` and `clearResults()`.
- Native: `RemageService` deletes the discarded results' temporary candidate
  files; new sender-validated IPC handlers and preload bridge entries.
- Browser: `BrowserService` releases retained result bytes and invalidates a
  prepared ZIP only when it contains a removed result.
- Renderer: Results header actions, confirmation dialog, row icon action and
  focus handling in `src/renderer/src/App.tsx`; one style selector.
