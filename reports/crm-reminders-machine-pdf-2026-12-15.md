# CRM reminders and machine PDF release — 15 December 2026

Prepared in an isolated worktree from production commit 149aa6e. Existing root workspace edits were preserved.

## Implemented

- Assigned-staff follow-up queue, IST scheduling, due popup and optional browser sound/notifications, one 15-minute repeat, dismiss/snooze, overdue and missing-next-date lists. Authentication is refreshed server-side; personal alarms always filter assigned_to by the signed-in user. Rescheduled, reassigned and closed leads are excluded on refresh. Browser delivery needs an open, online CRM tab and user-enabled sound.
- Admin/developer action centre: team workload, unassigned open enquiries, overdue/no-next-date leads, quotation follow-ups, estimated open pipeline and phone-registration/notification queue health.
- Admin/developer dimension-to-PDF workspace for web sealers with shrink tunnels and L-sealers. mm/in/ft input, dimensional fit checks, local account preset, logo/revision/customer title block and four A3 vector sheets: isometric, top, side and front. General arrangement for engineering review, not a fabrication-approved mechanical/electrical design. Supplied drawing images were used as style references, not as authoritative dimensions.
- Windows 1.2.1: popup/sound alarm, repeat once after 15 minutes, snooze, fresh assignee/schedule validation, safe IPC and ready-state handshake. Keep signed in, online and running in tray. Installer is unsigned.
- Android 1.5.1 (versionCode 7): original signing identity, alarm channel, 15-minute recheck/snooze, dismissal and current server validation. No exact-alarm permission; Android may defer delivery. Requires Firebase server credentials for background push.
- SEO: focus manufacturing metadata, visible homepage wording and product manufacturer schema on owner-confirmed web/L-sealer families; factory directions on product pages. Other families are supply enquiries. Prepared public IndexNow verification and submission script; do not submit before live key verification.

## Validation

Production build (831 generated pages), lint and type checks; actual route-guard tests with isolated dependencies for anonymous/staff/owner access, assignee filtering, foreign-origin rejection and PDF validation; reminder/IST/geometry/PDF contract checks; 16 Windows unit tests and real Electron sandbox/IPC/audio/dismiss/offline lifecycle smoke test; signed Android Gradle release, navigation/export/mobile bridge checks, APK signature and alignment checks. PDFs rendered and visually reviewed. No test production leads were created and no fake customer notifications were sent. Physical Android notification delivery has not been tested.

## Live blockers observed

The live custom domain returned HTTP 503 Service Suspended. Render dashboard confirmed Hobby workspace bandwidth 6.46 GB / 5 GB; no card on file; additional bandwidth displayed as USD 0.15/GB. User chose to restore the existing Render hosting and add their own card. No billing changes were performed by the agent. Last live commit was 149aa6e. New source and binaries must not be represented as live until deployment and health are verified.

A read-only database check found one enabled phone and 172 pending push jobs. The existing Render migration report records missing FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY; background phone delivery needs those existing credentials restored. Do not generate new privileged credentials or dispatch backlog merely as a test.

IndexNow submission, Google recrawl and authenticated live-route verification remain pending hosting recovery. Ranking and indexing are controlled by search engines.

## Maps/photos

Eight requested white/green polo edits were uploaded and visually verified earlier today in factory profile 1501116720688708876 (CID 3042397258996185785); review was pending. User reported deleting the eight mistakenly uploaded originals. Do not delete those copies again. Exact AI-machine gallery assets remain unidentified; no extra gallery deletions performed.

Local authenticated HTTP smoke verification was not run: automatic approval review rejected starting a local test server as blocked by policy. No equivalent server-start workaround was attempted. Live authenticated verification is pending hosting recovery.
