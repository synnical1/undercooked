# Native Esports V8 deployment

The public apex domain `nativeesports.com` already has a Let's Encrypt certificate issued on 4 December 2026, expiring 4 March 2027. Certbot automatic renewal was configured during the V6/V7 deployment and its renewal simulation succeeded. V8 reuses this certificate and does not request another one.

## GitHub Actions

The one-time `scripts/cloud-shell-publish.sh` script pushes a fresh Native Esports root commit to `main`. The `.github/workflows/deploy.yml` workflow then:

1. Runs JavaScript syntax checks and API integration/access-control tests.
2. Builds a release archive.
3. Uses `SYNNICAL_DEPLOY_SSH_KEY` to connect to `ubuntu@140.238.87.247`.
4. Reads the owner IP allowlist from the protected Actions secret `NATIVE_OWNER_ALLOWED_IPS` and writes it to server-only configuration.
5. Installs the Node API service, Nginx proxy routes and the website release.
6. Keeps the SQLite application database in `/var/lib/native-esports/`, outside release folders.
7. Verifies public HTTPS routes and confirms owner API access is denied from the GitHub runner network.

## Owner access

The `NATIVE_OWNER_ALLOWED_IPS` secret should contain the owner IPv4 and IPv6 values as a comma-separated string. The IPs are not stored in this public repository. Nginx enforces the same allowlist for `/owner/` and `/api/owner/`, and the Node API checks the client IP again. The Node service listens only on loopback.

If the ISP changes either address, update the Actions secret and run the deployment workflow again. If both addresses change, owner access will be blocked until the allowlist is updated.

## Applicant messaging

Applications and messages are stored in SQLite at `/var/lib/native-esports/applications.sqlite`. Each applicant receives a private conversation link containing a high-entropy bearer token in the URL fragment. The server stores only its SHA-256 hash. Anyone who obtains the full link can access that conversation, so applicants must keep it private. Email notifications are not configured in this release.
