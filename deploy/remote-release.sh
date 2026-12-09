#!/usr/bin/env bash
set -Eeuo pipefail
RELEASE="${1:?release id required}"
ARCHIVE="${2:?archive path required}"
OWNER_IP_FILE="${3:?temporary owner allowlist file required}"
EMAIL_CONFIG_FILE="${4:?temporary email configuration file required}"
PUSH_CONFIG_FILE="${5:?temporary Web Push configuration file required}"
BASE=/var/www/native-esports
[[ "$RELEASE" =~ ^[A-Za-z0-9._-]+$ ]] || { echo 'Invalid release id' >&2; exit 2; }
[[ -f "$ARCHIVE" ]] || { echo 'Release archive not found' >&2; exit 2; }
[[ -f "$OWNER_IP_FILE" ]] || { echo 'Owner allowlist upload missing' >&2; exit 2; }
[[ -f "$EMAIL_CONFIG_FILE" ]] || { echo 'Email configuration upload missing' >&2; exit 2; }
[[ -f "$PUSH_CONFIG_FILE" ]] || { echo 'Web Push configuration upload missing' >&2; exit 2; }
chmod 0600 "$OWNER_IP_FILE" "$EMAIL_CONFIG_FILE" "$PUSH_CONFIG_FILE"
[[ -f /etc/letsencrypt/live/nativeesports.com/fullchain.pem ]] || { echo 'HTTPS certificate missing.' >&2; exit 2; }

OWNER_ALLOWED_IPS="$(tr -d '\r\n' < "$OWNER_IP_FILE")"
[[ -n "$OWNER_ALLOWED_IPS" ]] || { echo 'Owner allowlist is empty.' >&2; exit 2; }
python3 - "$OWNER_ALLOWED_IPS" <<'PY'
import ipaddress, sys
for item in sys.argv[1].split(','):
    ipaddress.ip_address(item.strip())
PY

id -u native-esports >/dev/null 2>&1 || useradd --system --home-dir /var/lib/native-esports --no-create-home --shell /usr/sbin/nologin native-esports
install -d -o root -g root -m 0755 "$BASE/releases" /etc/nginx/snippets /etc/native-esports
install -d -o native-esports -g native-esports -m 0750 /var/lib/native-esports
release_dir="$BASE/releases/$RELEASE"
install -d -o root -g root -m 0755 "$release_dir"
tar -xzf "$ARCHIVE" -C "$release_dir"

# Native uses node:sqlite and the Web Push runtime; both require Node 22+.
[[ -x /usr/bin/node ]] || { echo '/usr/bin/node is required by the Native systemd service.' >&2; exit 2; }
NODE_VERSION="$(/usr/bin/node -p 'process.versions.node')"
NODE_MAJOR="${NODE_VERSION%%.*}"
[[ "$NODE_MAJOR" =~ ^[0-9]+$ ]] && (( NODE_MAJOR >= 22 )) || {
  echo "Native requires Node.js 22 or newer; server has $NODE_VERSION." >&2
  exit 2
}
command -v npm >/dev/null 2>&1 || { echo 'npm is required to install Native runtime dependencies.' >&2; exit 2; }
npm install --prefix "$release_dir" --omit=dev --no-audit --no-fund

# Keep brand photography and favicons provisioned on the VPS from the V7 static release.
# New source files win; only missing binary assets are carried forward.
if [[ -d "$BASE/current/assets" ]]; then
  install -d "$release_dir/assets"
  cp -an "$BASE/current/assets/." "$release_dir/assets/"
fi
for asset in favicon.svg favicon.png favicon.ico apple-touch-icon.png site.webmanifest robots.txt sitemap.xml; do
  if [[ ! -e "$release_dir/$asset" && -e "$BASE/current/$asset" ]]; then cp -a "$BASE/current/$asset" "$release_dir/$asset"; fi
done

cat > /etc/native-esports/native.env <<ENV
HOST=127.0.0.1
PORT=4177
DB_PATH=/var/lib/native-esports/applications.sqlite
OWNER_ALLOWED_IPS=${OWNER_ALLOWED_IPS}
ENV
chown root:native-esports /etc/native-esports/native.env
chmod 0640 /etc/native-esports/native.env
RESEND_KEY="$(sed -n '1p' "$EMAIL_CONFIG_FILE" | tr -d '\r')"
FROM_EMAIL="$(sed -n '2p' "$EMAIL_CONFIG_FILE" | tr -d '\r')"
if [[ -n "$RESEND_KEY" || -n "$FROM_EMAIL" ]]; then
  [[ "$RESEND_KEY" =~ ^re_[A-Za-z0-9_-]+$ ]] || { echo 'NATIVE_RESEND_API_KEY format is invalid.' >&2; exit 2; }
  [[ "$FROM_EMAIL" =~ ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || { echo 'NATIVE_FROM_EMAIL must be a verified sender email address.' >&2; exit 2; }
  cat > /etc/native-esports/native-email.env <<ENV
NATIVE_RESEND_API_KEY=$RESEND_KEY
NATIVE_FROM_EMAIL=$FROM_EMAIL
ENV
  chown root:native-esports /etc/native-esports/native-email.env
  chmod 0640 /etc/native-esports/native-email.env
else
  rm -f /etc/native-esports/native-email.env
fi
VAPID_PUBLIC_KEY="$(sed -n '1p' "$PUSH_CONFIG_FILE" | tr -d '\r')"
VAPID_PRIVATE_KEY="$(sed -n '2p' "$PUSH_CONFIG_FILE" | tr -d '\r')"
VAPID_SUBJECT="$(sed -n '3p' "$PUSH_CONFIG_FILE" | tr -d '\r')"
if [[ -n "$VAPID_PUBLIC_KEY" || -n "$VAPID_PRIVATE_KEY" || -n "$VAPID_SUBJECT" ]]; then
  [[ "$VAPID_PUBLIC_KEY" =~ ^[A-Za-z0-9_-]{80,100}$ ]] || { echo 'NATIVE_VAPID_PUBLIC_KEY is invalid.' >&2; exit 2; }
  [[ "$VAPID_PRIVATE_KEY" =~ ^[A-Za-z0-9_-]{40,60}$ ]] || { echo 'NATIVE_VAPID_PRIVATE_KEY is invalid.' >&2; exit 2; }
  [[ "$VAPID_SUBJECT" =~ ^mailto:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || { echo 'NATIVE_VAPID_SUBJECT must be a mailto address.' >&2; exit 2; }
  cat > /etc/native-esports/native-push.env <<ENV
NATIVE_VAPID_PUBLIC_KEY=$VAPID_PUBLIC_KEY
NATIVE_VAPID_PRIVATE_KEY=$VAPID_PRIVATE_KEY
NATIVE_VAPID_SUBJECT=$VAPID_SUBJECT
ENV
  chown root:native-esports /etc/native-esports/native-push.env
  chmod 0640 /etc/native-esports/native-push.env
else
  rm -f /etc/native-esports/native-push.env
fi
: > /etc/nginx/snippets/native-esports-owner-allow.conf
IFS=',' read -ra OWNER_IPS <<< "$OWNER_ALLOWED_IPS"
for ip in "${OWNER_IPS[@]}"; do printf 'allow %s;\n' "${ip//[[:space:]]/}" >> /etc/nginx/snippets/native-esports-owner-allow.conf; done
printf 'deny all;\n' >> /etc/nginx/snippets/native-esports-owner-allow.conf
chmod 0644 /etc/nginx/snippets/native-esports-owner-allow.conf

chown -R root:root "$release_dir"
find "$release_dir" -type d -exec chmod 0755 {} +
find "$release_dir" -type f -exec chmod 0644 {} +
install -m 0644 "$release_dir/deploy/native-esports.nginx.conf" /etc/nginx/sites-available/native-esports
ln -sfn /etc/nginx/sites-available/native-esports /etc/nginx/sites-enabled/native-esports
install -m 0644 "$release_dir/deploy/systemd/native-esports-api.service" /etc/systemd/system/native-esports-api.service
systemctl daemon-reload
systemctl enable native-esports-api.service

ln -sfn "$release_dir" "$BASE/current.next"
mv -Tf "$BASE/current.next" "$BASE/current"
nginx -t
systemctl restart native-esports-api.service
systemctl reload nginx
rm -f "$ARCHIVE" "$OWNER_IP_FILE" "$EMAIL_CONFIG_FILE" "$PUSH_CONFIG_FILE"

for attempt in $(seq 1 15); do
  if curl --fail --silent --show-error http://127.0.0.1:4177/api/health >/dev/null; then break; fi
  sleep 2
done
curl --fail --silent --show-error http://127.0.0.1:4177/api/health >/dev/null
printf 'Installed Native release %s\n' "$RELEASE"
printf 'Owner allowlist configured for %s address(es).\n' "${#OWNER_IPS[@]}"
