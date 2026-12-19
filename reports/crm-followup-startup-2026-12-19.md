# CRM opening follow-ups and Windows automatic updates

Prepared 19 December 2026 against production baseline `5649f2d15ca0639e0bb7152cd9c4b0f815a63a59` in the isolated `.tmp/web-sealer-local-seo-release` checkout. The unrelated root working tree was preserved.

## Behavior

CRM opens a follow-up dialog before normal work when there are appointments scheduled through the end of the current IST day. Every older overdue appointment is included. Staff see their assignments; administrators see accessible team leads and assignees. Closed leads are excluded. Opening a specific lead from a notification keeps that lead in front; the Follow-ups button can still open the queue deliberately.

The dialog offers the customer follow-up, a complete queue, Stop alarm and Snooze 10 min. The queue records call outcomes and reschedules or clears the next appointment. Saving updates the opening list immediately. Reopening from the browser background or native foreground rechecks the queue. Previous scheduled-alarm receipts never suppress opening-day visibility.

An opening sound is attempted automatically. Browsers may require one click on Enable alarm sound. Pausing sound preserves the visual queue. The Windows 1.3 trusted CRM window supports alarm sound without that initial gesture. Existing native notification permission/settings still control background alerts. Scheduled browser alarm deduplication and the existing 15-minute repeat remain in place; opening catch-up has no 24-hour cutoff. No appointments are silently marked completed by dismissing or snoozing an alert.

The minimal opening list uses a fresh authorized revision check every 30 seconds and refreshes only on changes, manual request, IST day rollover or a five-minute safety refresh. Account/access errors clear displayed customer data. No customer records are written to a local cache.

## Windows 1.3.0

Installed Windows apps check for updates on launch, resume and every four hours. Updates download in the background, are checked by the established updater, and install when the user chooses Quit or Restart and install. Closing to the tray keeps the app running. Offline/update failures retry without interrupting CRM work. A Windows session shutdown leaves installation for the next normal quit.

The dedicated `/downloads/desktop/latest.yml` feed pins desktop binaries on GitHub. Android releases in the same repository cannot change Windows update discovery. Publish the matching Setup, portable EXE, Setup blockmap, checksums and release metadata before deploying the website manifest/feed.

Laptops on 1.2.2 or older need one installation of Windows Setup 1.3.0 (or newer) to gain the updater. Portable copies require the installed Setup for automatic updates. The existing login profile is retained. This release does not remotely install software on individual laptops.

## Validation

- Next production build: compiled, linted, typechecked and generated all 755 pages.
- Startup route integration: authentication/private headers, staff/admin scope, IST midnight, old overdue appointments, complete 1,205-row pagination and concurrent-list retry.
- Existing route/permission and scheduled reminder regressions.
- Real isolated Chrome tests of the actual React component/hook: responsive layouts, automatic presentation, keyboard dismissal, lead links, receipts, scheduled due transition, snooze, foreground return, paused sound, access loss and storage failure. Synthetic fixtures only.
- Windows updater unit tests, actual provider/feed resolution, Electron sandbox/IPC/offline/alarm runtime checks and packaged-source/checksum verification.

No database migration or test customer write is required. Production deployment and read-only verification are recorded below when completed.
