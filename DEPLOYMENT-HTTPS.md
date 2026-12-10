# Native Esports deployment and operations

The public apex domain `nativeesports.com` already has a Let's Encrypt certificate issued on 4 December 2026, expiring 4 March 2027. Certbot automatic renewal was configured during the earlier deployment. The current work branch does not request a new certificate or alter the production VPS.

## GitHub Actions and release approval

The workflow `.github/workflows/deploy.yml` runs verification on pull requests and pushes to `main`. Those events do **not** deploy.

Production deployment requires a manually triggered `workflow_dispatch` on `main` with the boolean input `confirm_deploy=true`. The deploy job then requires the deployment SSH key and owner IP allowlist secrets. No production release is started by a work-branch push.

The verification job:
1. Checks edited JavaScript, the service worker and deployment shell script.
2. Installs the pinned Web Push dependency.
3. Runs the API regression suite five consecutive times.
4. Installs Chromium and runs the full browser matrix three consecutive times.
5. Verifies the public HTML routes and owner API access restrictions before any approved deployment.

## Runtime and release contents

The API requires Node.js 22 or newer because it uses the built-in `node:sqlite` module. The systemd service executes `/usr/bin/node`; the remote release script checks that this exact executable is Node 22+ before proceeding.

The repository root contains a `package.json` which pins `web-push` to version `4.0.0`. The remote release installer installs production dependencies into the immutable release directory. The SQLite database remains in `/var/lib/native-esports/applications.sqlite`, outside all release folders.

## Owner access

The `NATIVE_OWNER_ALLOWED_IPS` GitHub Actions secret should contain the approved owner IPv4 and IPv6 addresses as a comma-separated string. The addresses are not stored in this public repository. Nginx enforces the allowlist for `/owner/` and `/api/owner/`, and the Node API checks the client IP again. The API listens only on loopback.

If the ISP changes either address, update the Actions secret and use the approved manual deployment workflow to apply the new allowlist.

## Applicant email, recovery and notifications

Application records and conversations are stored in SQLite at `/var/lib/native-esports/applications.sqlite`. Applicants return through a 30-day HttpOnly, Secure, SameSite=Lax browser session; access keys are not placed in conversation URLs.

Applicants can recover access by requesting a six-digit code sent to the email address on the application. Codes expire after ten minutes and are limited to five attempts. This recovery process requires Resend to be configured and working.

To configure Resend, add these protected GitHub Actions secrets:
- `NATIVE_RESEND_API_KEY`
- `NATIVE_FROM_EMAIL` (a verified sender address)

The deploy workflow transfers these values using a short-lived, restricted file and stores them in `/etc/native-esports/native-email.env` with root-owned, service-group-readable permissions. Do not commit email credentials.

## Web Push

Background browser notifications use a service worker and the Web Push protocol. To enable actual push delivery, add these protected GitHub Actions secrets:
- `NATIVE_VAPID_PUBLIC_KEY`
- `NATIVE_VAPID_PRIVATE_KEY`
- `NATIVE_VAPID_SUBJECT` (for example, `mailto:nativeesports.com@gmail.com`)

Generate a VAPID pair with `npx web-push generate-vapid-keys`. Keep the private key only in the protected GitHub secret and server-only environment file. Never commit it.

The remote installer writes VAPID configuration to `/etc/native-esports/native-push.env` with root ownership and mode `0640`; systemd reads that file. Without all three VAPID values, in-page reply notices still work, but actual background push is disabled and the API reports that setup is missing. Applicants and owner users must explicitly enable browser notifications.

## Game-stat verification

The Fortnite and Rainbow Six Siege application forms record whether an applicant would consent to future automated checks of public game statistics or prefers manual review. At present, no game-statistics verification bot or API is connected. No game account credentials are requested. A supported integration must be implemented and reviewed before the automated consent option can trigger any external check.

## Duplicate applications and Support

The API blocks repeat applications for the same email and role. It also blocks a second application for the same role from the same network using a keyed HMAC of the normalized IP address; the raw IP is not stored in this guard. Applicants who share a network can contact Support for manual review.

The site-wide Support chat creates a Website Support conversation in the existing owner inbox. Contacts who identify as currently affiliated with Native must supply their position and game/department; those enquiries receive priority in the inbox.

## Operational safety

The current working branch is `work/native-full-redesign-20261209`. Changes are not deployed to production by branch pushes, and the current work has not been merged or deployed. Preserve the manual deployment gate and do not include real credentials in source control.
