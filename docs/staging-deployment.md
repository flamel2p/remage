# Proposed Coolify staging deployment

Prepared 2026-10-19. **Proposed destination: `https://remage-staging.rarticle.cloud/`; no deployment, DNS, certificate or access configuration is established by this document.** This prepares the existing artifact for review. It does not approve publication or close release qualification.

The [static hosting contract](static-web-hosting.md) and [PWA cache contract](pwa-cache-contract.md) own serving and update behavior. The [codec source-release gate](browser-codec-source-release.md) remains open; private preparation does not authorize public binary/source conveyance. Confirm the destination and permitted access/distribution scope before placing the artifact on an externally reachable origin. An unadvertised hostname is not an access control.

## Artifact to preserve

Use the complete existing `dist/web` directory with origin base `/`. Do not rebuild it or relocate it beneath a subdirectory as part of this deployment preparation.

| Identity | Frozen candidate |
| --- | --- |
| Build ID | `d01caddb56c9d3b94daa999f424dfee7dd36b3169d1a583bb572dcc33ace91bc` |
| Asset inventory digest | `07cf681c3dc6820766cf7ad386323c2bb03de0e5c222a7ed302861e4a60db826` |
| Required inventory | 32 assets |
| Service worker SHA-256 | `8d979d111738cdf099b830bc49fee4ad4d1bd17156132ebb71b0445f8d41a106` |

Verify before transfer and again against the staged copy. Run from the repository root; substitute the candidate directory only when checking the copied artifact:

```sh
python3 - <<'PY'
import hashlib
import json
from pathlib import Path

candidate = Path('dist/web').resolve()
build = json.loads((candidate / 'web-build.json').read_text())
assert build['base'] == '/'
assert build['buildId'] == 'd01caddb56c9d3b94daa999f424dfee7dd36b3169d1a583bb572dcc33ace91bc'
assert build['digest'] == '07cf681c3dc6820766cf7ad386323c2bb03de0e5c222a7ed302861e4a60db826'
assert len(build['assets']) == 32
digest = hashlib.sha256(json.dumps(build['assets'], separators=(',', ':')).encode()).hexdigest()
assert digest == build['digest']
for asset in build['assets']:
    path = (candidate / asset['path'].lstrip('/')).resolve()
    assert path.is_relative_to(candidate)
    data = path.read_bytes()
    assert len(data) == asset['bytes'], asset['path']
    assert hashlib.sha256(data).hexdigest() == asset['sha256'], asset['path']
assert hashlib.sha256((candidate / 'sw.js').read_bytes()).hexdigest() == '8d979d111738cdf099b830bc49fee4ad4d1bd17156132ebb71b0445f8d41a106'
print('Frozen candidate: 32 assets, inventory digest and service worker verified.')
PY
```

## Server and Coolify settings

[deploy/web/nginx.conf](../deploy/web/nginx.conf) is a standalone nginx configuration for a root-mounted site behind Coolify's HTTPS proxy. It serves port 8080 with the contract's CSP and security headers. It supplies MIME types for modules, Workers, WASM, fonts and manifests. HTML, service-worker/version manifests, icons and notices revalidate; successful content-hashed `/assets/` responses are immutable. Missing resources return HTTP 404 with `no-cache`, never the application HTML. The only permitted hidden artifact path is `/.vite/manifest.json`.

Prepare a small nginx container with the configuration mounted read-only at `/etc/nginx/nginx.conf` and the entire release tree mounted read-only at `/srv/remage`. Select and record a reviewed nginx image version and digest before deployment; no deployment image is selected or downloaded here. Start nginx using this configuration (`nginx -p /tmp/ -e stderr -c /etc/nginx/nginx.conf -g 'daemon off;'`). Keep `/tmp` writable for the runtime prefix, PID and temporary files. A Docker Image or Compose resource can provide these mounts without rebuilding the application; a generic static build that recompiles source would produce a separate candidate requiring identity verification.

| Setting | Proposed value |
| --- | --- |
| Domain | `https://remage-staging.rarticle.cloud` |
| Application port | `8080` |
| Health check | `GET /web-build.json` on port 8080; served identity checked separately |
| Public routing | HTTPS proxy only; no direct host publication of container port 8080 |
| Runtime secrets/backend | None required by Remage |
| Storage | Complete persistent release tree, mounted read-only into nginx |
| Proxy/CDN behavior | Preserve origin MIME/CSP/cache headers; do not cache HTML/SW/build metadata as immutable or rewrite missing assets |

Configure DNS and the HTTPS certificate only after the target is confirmed. If Cloudflare is used, verify its edge caching does not override the revalidation policy. Add HSTS only after the intended hostname/subdomain policy is settled. Any authentication/access layer must be checked with service-worker setup, asset retrieval and the planned device tests; it is not assumed compatible.

Current platform references: [Coolify static applications](https://coolify.io/docs/applications/builds/static) and [domains](https://coolify.io/docs/core/networking/domains). These describe platform configuration, not the state of this proposed deployment.

## Release tree and updates

Keep complete release directories and a cumulative immutable asset store on one persistent filesystem:

```text
/srv/remage/
  assets/                 # Union of verified /assets/ files from retained releases
  releases/
    <build-id>/           # Complete unchanged dist/web, including its own assets/
  current -> releases/<build-id>
```

The nginx `/assets/` location reads the cumulative store; all other artifact paths read `current`. Mount the whole tree so the relative `current` symlink resolves inside the container. Do not mount only the symlink target or the current release directory.

For an authorized deployment/update:

1. Copy the complete candidate into a new release directory, preserving hidden files. Verify its inventory and service-worker identity. Do not modify a published release directory.
2. Add its content-hashed assets to the cumulative store. If a filename already exists, require identical length and SHA-256; stop on a collision instead of replacing it. Finish copying each new asset through a temporary file and rename before exposing the release.
3. Validate nginx configuration and locally probe the staged release. On the same filesystem, atomically rename a temporary relative symlink over `current` to select the complete release. This switches the directory entry atomically; it does not make several browser requests one transaction. The PWA's compatible-build checks remain required during transitions.
4. Verify the actual HTTPS origin's build identity, required bytes, MIME types and headers. Keep an older client open through the change, then check waiting update, close/reopen, offline processing and recovery using the [manual procedure](manual-web-qualification.md).

For rollback, switch `current` to the verified earlier complete release using the same atomic symlink replacement. Keep the cumulative assets from **both** releases: clients still using the newer build may need them during rollback. Retain old complete releases and hashed assets for v1; storage growth and any future removal policy need an explicit client/recovery review.

Replacing a container with an image containing only the new `dist/web` does **not** retain older assets. Rolling back to an old such image also removes newer assets. The persistent cumulative store is what preserves immutable URLs across both operations. Stable filenames such as HTML and version manifests follow the selected release; service-worker compatibility checks reject mismatches instead of treating stable paths as interchangeable.

## Validation boundary

On 2026-10-19, syntax validation passed using **OpenResty 1.25.3.2** from the already cached `kong/kong:3.9.1` image in a temporary, read-only container with networking disabled. A separate local smoke in that container passed 18 HEAD requests covering root/stable files, module/CSS/WASM/font MIME types, candidate security headers, successful hashed-asset caching, missing-asset 404/revalidation, hidden-file denial, a synthetic retained prior asset and an unhashed asset. All 32 canonical artifact files matched their inventory hashes/lengths; its digest and service-worker hash matched before the probe. These are local file and nginx-compatible response-header observations, not browser processing or HTTP response-body hash verification. No image was pulled; the owned container and temporary tree were removed. The private receipt/helper are under ignored `output/playwright/staging-preparation/`.

Preparation alone does not verify Coolify routing, DNS/TLS, access controls, actual nginx image compatibility, physical devices, installed PWA restart or served update/rollback behavior. Record local checks actually performed separately from these deployment checks. No OpenSpec release task is closed by this configuration or document.
