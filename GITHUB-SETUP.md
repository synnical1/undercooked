# GitHub deployment setup (one time)

The website is deployed through GitHub Actions after the initial source snapshot is pushed.

## Before the first push

1. Rename the existing repository in GitHub Settings → General to `native-esports` (keep the same repository; do not delete it or create a new one).
2. In Settings → Secrets and variables → Actions, confirm that the existing `SYNNICAL_DEPLOY_SSH_KEY` secret is still present.
3. Add a repository Actions secret named `NATIVE_OWNER_ALLOWED_IPS`. Its value is the two owner addresses supplied by the owner, comma-separated (IPv4 first, IPv6 second). Keep this value in the secret; do not add it to source files. The exact value is available in the project hand-off message in this conversation.
4. Keep GitHub Actions enabled.

## Push the one-time clean snapshot

Upload and extract `native-esports-v8-source.zip` in Oracle Cloud Shell. Then:

```bash
cd native-esports-v8
bash scripts/cloud-shell-publish.sh https://github.com/synnical1/native-esports.git
```

The script runs local API tests, checks the two Actions secrets, asks for an explicit confirmation, then force-pushes a fresh root commit to `main`. It removes old non-main branches, tags and open Synnical pull requests. This rewrite is intentional and irreversible through normal Git history; GitHub may still retain closed pull-request records and cached references.

After that first push, future changes pushed to `main` run the Native Esports verify-and-deploy workflow automatically. You do not need to upload ZIPs to Cloud Shell for ordinary website updates.

## Deployment details

- Existing VPS: `140.238.87.247`, SSH user `ubuntu`.
- Existing deployment credential: repository secret `SYNNICAL_DEPLOY_SSH_KEY` (preserve it; the workflow continues to use it).
- Owner IP list: repository secret `NATIVE_OWNER_ALLOWED_IPS`; the exact IPv4 and IPv6 host addresses are allowlisted, not wider subnets. If either public address changes, update the secret and redeploy.
- Public host: `nativeesports.com`; existing Let's Encrypt certificate is reused.
- The deployment keeps the existing website images and favicons if they are absent from a future source archive, and keeps the application database outside release folders.
