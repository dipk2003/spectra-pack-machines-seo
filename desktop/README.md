## Version 1.2.2 � bandwidth reduction

Uses a private change fingerprint for the 30-second alert check, then downloads only minimal lead metadata when it changes (or every five minutes). Customer names, phones, messages, notes and activity history are excluded from the native alert feed. Follow-up due-time checks still run every 30 seconds. App-release checks run every 15 minutes. Requires the matching CRM server revision/alerts routes; install after that server deployment is live. No new OS permissions.

# Spectra CRM Desktop for Windows

## Version 1.2

Adds a dedicated follow-up alarm window and two-tone sound, Open lead, Dismiss and Snooze 15 min. Sound stops after one minute; snooze rechecks current lead access and schedule. Logout and pausing alerts stop all sounds/timers. App update checks use the official release manifest. Install 1.2.1 once and use **Test follow-up alarm** from the mobile workspace's Profile screen. Keep the app signed in, online and running in the tray. See `reports/crm-advanced-release-2026-12-08.md`.

## Version 1.1

Builds `artifacts/desktop/Spectra-CRM-Desktop-1.1.0-x64-Setup.exe` and a portable EXE. Adds reminders for the signed-in employee's own due follow-ups, including a 24-hour catch-up on launch, the scheduled IST date/time, and opening the lead from a single reminder. Closed, cleared and reassigned follow-ups are excluded. The app checks the same-origin desktop release manifest for newer installers and opens the organization's GitHub release download after the user chooses Download.

Deploy both `20261207_crm_followup_productivity.sql` and `20261207_crm_followup_scheduler.sql` and the matching web release for quotation tracking and employee work summaries. Windows must remain running in the tray, signed in and online. The installer remains unsigned. Version 1.0 users need the 1.1 installer once to receive these native changes; reinstalling preserves the login profile.

Windows 10/11 x64 desktop companion for the live Spectra CRM. Staff and admins use their existing login and server permissions. Requires internet; does not bundle a server or customer database.

## Install and use

Run `artifacts/desktop/Spectra-CRM-Desktop-1.0.0-x64-Setup.exe`. The installer creates Desktop and Start Menu shortcuts for the current Windows user, without administrator rights. A portable EXE is also built for computers where installation is inconvenient. Keep the portable EXE in a stable folder.

The shared CRM includes role-scoped leads, source/date/interest filters, notes, assignment, follow-ups, work history, sharing, import/export, team and website management, integrations, and the existing PIN-protected developer tools. Phone, WhatsApp, meeting and email links open the appropriate installed app/browser. Telephone calls need a supported Windows phone handler or the existing configured CRM calling provider.

## Notifications

- Native Windows banners for new accessible leads, leads assigned to the current user, and follow-ups due within the last day. No customer names, phone numbers or messages appear in banners.
- Checks every 30 seconds using the same authenticated, server-scoped CRM API, fetching every lead page. Requires an active login and internet. Staff access is never widened. The first successful scan after launch/login establishes a baseline; it does not announce old leads. Changes while fully quit are not replayed on launch.
- Closing the window hides it to the system tray and keeps notifications active. Tray → Quit or Ctrl+Q stops the app. Optional **Start with Windows** is available for the installed app. It is disabled for portable/development runs.
- Use **Notifications → Test Windows notification** and allow Spectra CRM under Windows Settings → System → Notifications. Windows Do Not Disturb can silence banners. The tray shows connection/sign-in status; network errors retry automatically.
- Logout, account switches and access failures discard in-flight results and close outstanding CRM alerts. Only in-memory lead IDs, assignment IDs and reminder timestamps are compared. No offline lead cache is written.

## Location and work activity

CRM work actions use the existing server reporting. Optional foreground location uses Windows Location Services through a bundled, read-only helper and a Windows app consent dialog. It stops on blur, minimize, hide, navigation and logout. No Google geolocation key is needed. Accuracy/availability depends on Windows Location Services; unavailable, denied, stale or imprecise fixes are rejected. Location failures do not block CRM work. Deploy the matching shared web changes for Windows-specific settings in the mobile workspace; desktop menu/tray notification controls work with the existing production web release.

## Build

Node.js and npm are required on the build computer only:

```powershell
cd desktop
npm ci
npm test
npm run build
```

Or run `pwsh -File scripts/build-desktop.ps1` from the repository root. Outputs go to `artifacts/desktop/`, including checksums. Dependencies are locked in this separate package and do not change the web app dependencies. No `.env`, server secrets, test accounts or signing keys are included in the app. The installer is currently unsigned; Windows may show an unknown publisher prompt. Distribution with a verified publisher requires an organization code-signing certificate.

Shared web UI updates appear automatically. Runtime updates use a newer installer supplied by the administrator; no silent update/download is performed. For a desktop release, increment `desktop/package.json` and its lockfile version and rebuild. Reinstalling preserves the login profile. The Android APK and desktop installer are separate packages.

Security follows [Electron's security guidance](https://www.electronjs.org/docs/latest/tutorial/security/): sandbox and context isolation enabled, no renderer Node access, narrowly validated IPC, exact-origin navigation, and explicit permission handlers. Packaging uses [electron-builder NSIS](https://www.electron.build/docs/nsis/).
