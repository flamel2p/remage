# Web/PWA qualification continuation — 2026-10-19

Status: **local qualification advanced; 34/42 tasks remain checked; WEB-STABLE is open**. The user resumed `release-web-pwa-v1`. Physical devices and a staging destination are still to be selected. This record separates executed checks from deployment preparation and remaining qualification.

## Artifact and validation

Source at start: `9ff122c06fef0a0a3b1de4b9b8a2d05d7caaa7f2`. The working tree was clean. Native/web builds reproduced the existing canonical artifact:

- Build ID: `d01caddb56c9d3b94daa999f424dfee7dd36b3169d1a583bb572dcc33ace91bc`.
- Asset digest: `07cf681c3dc6820766cf7ad386323c2bb03de0e5c222a7ed302861e4a60db826`.
- Service worker SHA-256: `8d979d111738cdf099b830bc49fee4ad4d1bd17156132ebb71b0445f8d41a106`.
- All 32 asset hashes/lengths and native output hashes were rechecked after the browser runs and were unchanged.

The following checks passed in this continuation:

| Command | Observed scope |
| --- | --- |
| `pnpm --config.verifyDepsBeforeRun=false run typecheck` | Native/shared TypeScript |
| `pnpm --config.verifyDepsBeforeRun=false run typecheck:web` | Browser TypeScript |
| `pnpm --config.verifyDepsBeforeRun=false run lint` | Passed after excluding generated `output/**` |
| `pnpm --config.verifyDepsBeforeRun=false run test` | 115 tests in 13 files |
| `node node_modules/electron-vite/bin/electron-vite.js build` | Native build; no new packaged/runtime smoke |
| `node node_modules/vite/bin/vite.js build --config vite.web.config.ts` | Canonical web build |
| `pnpm --config.verifyDepsBeforeRun=false run verify:web:boundary` | Browser import boundary |
| `pnpm --config.verifyDepsBeforeRun=false run verify:web:core` | Real codecs/downloads in Chromium 151.0.7922.34, Firefox 153.0 and WebKit 26.5 |
| `pnpm --config.verifyDepsBeforeRun=false run verify:web:ui` | Actual App in Chromium at 375/768/800/1440 widths, both themes, intake/processing/downloads/dialog/clear recovery |
| `pnpm --config.verifyDepsBeforeRun=false run verify:web:pwa firefox webkit chromium` | Six local records: three engines at `/` and `/remage/` |

Each core engine produced four transforms, three ZIP entries and two byte-verified downloads, with zero page errors. Each PWA root run covered nine offline conversions/downloads/ZIP entries, 20 mixed cycles and five instrumented cancellation cycles. Worker creation/termination totals were 56/56, 56/56 and 57/57, with zero active afterward. Deliberate deadline recovery, cache integrity/privacy, failed updates, multi-client waiting, restoration, activation and rollback passed. Cancellation instrumentation holds completion delivery; it is not active codec-phase or weakest-device evidence.

The PWA harness creates separately identified tagged A/B artifacts for update testing. Its initial root build was `e0291f11e391aa1199cca7da7dedb839886821c6d5058d0cfb571cf072563597`; the subpath build was `67539074c254045ffd77e3c568c8ed0c6b92f4ba7b806faf575c02a17c7148ad`. These are local lifecycle evidence for the same source, not production verification of the canonical artifact's served bytes.

Initial pnpm build attempts stopped at automatic module-repair preflight because installed dependency metadata differed from `.npmrc`; no reinstall occurred. Installed build entrypoints and the documented `verifyDepsBeforeRun=false` invocation succeeded. Initial browser runs hit sandbox listener/process restrictions; narrowly scoped escalated reruns passed. Initial lint inspected two unused variables in historical generated QA helpers; adding `output/**` to the existing generated-output exclusions fixed default lint while leaving product/build sources covered.

Private receipts/logs: ignored `output/playwright/resume-2026-10-19/baseline/`. Frozen PWA evidence SHA-256: `67a61a2c1fa2d65d783f7071edca19778436e065f5d0e68a40df66e73c48c730`.

## Genuine active-image navigation

Independent QA ran `node output/playwright/resume-2026-10-19/active-navigation/run.mjs` against the canonical artifact in a fresh isolated headless Chromium 151.0.7922.34 profile, with BFCache enabled. It retained a small completed PNG and ready ZIP, then submitted the real 4000×3000 fixture for a 2000×1500 PNG transform. The full-size preview admission error and explicit UI Retry were recorded; the test did not bypass admission.

Real navigation began 101.3 ms after the unmodified transform request was forwarded. Native persisted pagehide occurred at 425.3 ms with no Worker response. Termination occurred during pagehide. Browser Back produced actual persisted pageshow and the same document identity; the interrupted row displayed Cancelled. The old 760-byte PNG and 910-byte ZIP matched their pre-navigation hashes. UI Retry/Process produced a decoded 2000×1500 PNG, 109,870 bytes, SHA-256 `2634e61a71a67931b453ed70a788b9052af1e3a1bdcef3142b3f5eed8a2c9b79`.

All five Workers were terminated; clear removed queue/results/ZIP. No page/console errors or external requests occurred. The owned profile, browser context and server were removed. All 32 artifact hashes remained unchanged. No lifecycle events or responses were simulated/held. The passive observer and QA sessionStorage event log are instrumentation, not product persistence. Posted/uncompleted work does not establish the synchronous decode/resize/encode phase.

This closes the previously missing **bounded Chromium active-image navigation observation**, not the whole W-04 gate. Other engines, physical background/lock, installed restart and production remain unqualified. Private receipt: `output/playwright/resume-2026-10-19/active-navigation/evidence.json`, SHA-256 `5fb8e2957b0612d427fde68276ea758f328808453c15cf48ce74caebfbcd39a5`.

## Bounded retail Safari observation

Native computer-use controls opened the canonical local artifact in installed Safari **27.0.1** (version read from its application metadata). Safari's Page Menu explicitly reported **200%** after native page-zoom shortcuts. The empty workspace reflowed, Settings could open/close, and its content could scroll at that zoom. This does not qualify the complete 800×600/narrow/mixed-result/keyboard/speech matrix.

Native captures showed a theme-transition discrepancy: System-dark → Light changed the dialog surface and accessibility selected states, while existing buttons and the Close icon retained prior-theme colors. Repeated captures showed the same state; closing/reopening Settings resolved it. Light → Dark showed the reverse discrepancy, including after raising the window and scrolling. These are native visual observations in the session transcript; DOM computed-style/animation state in retail Safari and unaided human confirmation have not been captured. Do not infer an application state defect or dismiss the result as a screenshot artifact without further evidence.

Independent source inspection found appearance styling and `aria-pressed` derive from the same React state. An isolated **WebKit 26.5** diagnostic starting with system dark reproduced those colors only during the existing 120 ms button transitions: 27 active transitions immediately after selection, correct colors and zero active transitions by 500 ms and at 1500 ms. Its settled screenshot passed visual inspection. This does not resolve the Safari 27 observation. Private diagnostic records are under `output/playwright/safari-theme-diagnosis/`. No product patch or accessibility sign-off is justified by the current comparison; task 7.4 remains open.

A paired native comparison used two fresh loopback origins with service-worker registration identically blocked. The control reproduced stale colors; the copied variant appending only `button { transition: none !important; }` immediately showed the correct Light selection and readable Close icon. The variant deliberately retained mismatching original inventory metadata and is diagnostic only, never a release/PWA candidate. This ties the symptom to transition handling in the native automation/session, without distinguishing an engine defect from automation-related animation behavior. Both diagnostic servers were stopped and their process/listeners confirmed absent. Canonical bytes were unchanged. Safari was returned to the canonical preview and its Page Menu confirmed zoom restored to 100%; Settings was left open for the requested human observation. A temporary loopback preview remains available for that follow-up. No private images were selected.

## Device and hosting preparation

Read-only enumeration through the existing ADB service returned zero devices. Apple `devicectl` returned three simulated iPhones and no physical target. No daemon was started, device interacted with, app installed or network setting changed. The initial sandbox-denied inventory is separate from the successful scoped inventory. Sanitized receipts are in `output/playwright/resume-2026-10-19/device-availability*.json`.

Recommendation: use an existing low-memory Android phone and an available supported iPhone; buying hardware is unnecessary for this next step. The proposed staging destination is `https://remage-staging.rarticle.cloud/` on existing Coolify infrastructure, subject to destination/access confirmation. [Staging preparation](staging-deployment.md) contains the artifact identities, nginx configuration, cumulative immutable asset store and rollback procedure. No deployment, DNS, TLS, access-control configuration or public publication occurred.

The nginx configuration passed syntax and 18 HEAD/header checks using an offline cached OpenResty 1.25.3.2 container. This does not validate the future selected nginx image, HTTPS origin or actual served browser workflows. Independent read-only review found no material mismatch with the hosting/cache contracts. The codec source-distribution and artifact-specific review gates remain open.

## Remaining acceptance

Tasks 3.5, 7.4, 8.4 and 10.2–10.6 remain unchecked. Required evidence still includes physical resource limits, complete retail/manual accessibility, installed offline restart, the full target matrix, served production behavior, distribution materials and WEB-STABLE review. Desktop expansion remains deferred. No complete OpenSpec task is closed solely by this continuation.
