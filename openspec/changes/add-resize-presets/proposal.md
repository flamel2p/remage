## Why

Users repeatedly resize photos to common long-edge resolutions and must type
both dimensions by hand, then retype them swapped for portrait images.

## What Changes

- Add 1K, 1.5K, 2K and 4K resolution presets to the Resize section. Each sets a
  4:3 bounding box whose long edge is 1,024, 1,536, 2,048 or 4,096 px (decided
  by the user on 2026-12-02 over 16:9 boxes and single-edge presets).
- Add a Landscape/Portrait choice that swaps the entered width and height.
- Presets only fill the existing Width/Height fields and turn on Keep
  proportions; resize processing semantics are unchanged.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `image-transform`: Resize offers resolution presets and an orientation swap.

## Impact

- `src/shared/resize.ts` preset helpers and tests; Resize controls in
  `src/renderer/src/App.tsx`; one layout rule in `src/renderer/src/styles.css`.
- No contract, IPC, worker or engine change.
