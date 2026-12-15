# Render Free bandwidth optimization — 15 December 2026

User's latest constraint: keep Render Free. This supersedes the earlier offer to add a card. No payment method, paid plan, new workspace, service deletion or DNS cutover was performed.

## Cause and measurements

Render dashboard confirmed a Hobby workspace suspension after 6.46 GB / 5 GB bandwidth. This is a workspace monthly allowance; deleting/recreating a service does not reset that workspace usage. Official reference: https://render.com/docs/outbound-bandwidth . Without a payment method the documented suspension lasts until the next month.

A read-only sample of 750 lead rows was 1,152,666 bytes of raw JSON (139,798 gzip); the required alert metadata for the same rows was 132,735 bytes (20,692 gzip). A representative change fingerprint response is approximately 127 bytes. These are row/encoding samples, not measured production HTTP savings; activity bodies and API envelope were excluded from the comparison. No customer contents are included in this report.

One real hero PNG sample was 335,773 bytes; 1080-wide WebP at quality 75 was 23,184 bytes. This is an encoding sample; browser format negotiation and actual live response sizes still need verification after service recovery.

## Changes

- Private authenticated revision endpoint hashes scoped lead count/latest update, scoped activity count/latest event and team changes. Returns only the signed-in user identifier and hash. Fresh role validation on every request; no shared/private HTTP caching.
- Web/mobile CRM automatic refresh checks that revision before downloading complete lead/history data. Changes, explicit refresh and a five-minute safety refresh still load the complete workspace. Existing filters/export remain complete.
- Windows 1.2.2 checks revisions and uses a paginated metadata-only alert feed. Follow-up time checks remain every 30 seconds; future due times still trigger without a data change. Five-minute metadata safety refresh; release checks every 15 minutes. No customer names/phones/messages/history in the alert feed. Install after matching server routes are live.
- Removed speculative carousel image preloads; automatic slide advance pauses when hidden, offscreen or Save-Data is enabled. WebGL photo textures use the existing responsive image pipeline at width 1080 and quality 75, rather than raw full-size images.
- Browser image/catalog caching uses a bounded 24-hour freshness window. Private CRM/API routes retain no-store. Browser Android downloads redirect to verified official GitHub assets; installed native same-origin update downloads retain their original nonredirecting URL for compatibility.

## Deployment and domains

Existing Free web service: srv-dccgehc0916s73fmqehg, branch deploy/render-20261209. Render UI still shows workspace/service suspended and last live commit 149aa6e. Existing spectrapackmachines.com and www.spectrapackmachines.com bindings remain listed. DNS: apex A 216.24.57.1; www CNAME spectrapack-machines.onrender.com. Both HTTPS checks reached the Render suspension page (503); www redirected to the apex. No DNS or SSL settings were changed.

Optimized source will be pushed to the existing production branch. It must not be described as a successful live redeploy until Render's suspension is lifted and live checks pass. No claim that this guarantees remaining under 5 GB at arbitrary traffic volumes.

## Validation

Production build/lint/types (831 generated pages), authenticated route guards with isolated dependencies, staff/owner revision scoping, unchanged/change/periodic refresh logic, unauthorized and malformed response handling, machine texture URL bounds, browser/native APK route compatibility and private cache checks. 19 desktop unit tests and real Electron alarm/audio/IPC/offline smoke test; actual metadata-feed function verified with isolated records for column minimization, contact-data exclusion, staff ownership, owner scope and invalid-offset rejection. No production lead edits, fake notifications or local test server.
