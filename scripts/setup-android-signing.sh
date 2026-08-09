#!/usr/bin/env bash
#
# setup-android-signing.sh
#
# Generates a production Android upload keystore and writes the signing
# credentials to the GLOBAL Gradle properties file (~/.gradle/gradle.properties)
# so that nothing sensitive ever lives inside this repository (which is going
# to GitHub).
#
# The keystore itself is stored OUTSIDE the repo, at:
#   ~/.android-keystores/<slug>.jks
#
# After running this, patch android/app/build.gradle to read the MYAPP_UPLOAD_*
# Gradle properties (see the matching release signingConfig block). That
# build.gradle change is safe to commit — it contains no secrets, only variable
# references that resolve from each developer's global gradle.properties.
#
# Usage:
#   ./scripts/setup-android-signing.sh                       # interactive
#   ./scripts/setup-android-signing.sh --non-interactive \   # CI / scripted
#       --store-password '...' --key-password '...'
#
# Flags:
#   --keystore-path <path>      Override keystore location (default: ~/.android-keystores/<slug>.jks)
#   --alias <name>              Key alias (default: kirana-list-release)
#   --store-password <pw>       Keystore password (skips prompt)
#   --key-password <pw>         Key password (skips prompt; defaults to store password)
#   --dname <dn>                X.500 distinguished name for the cert
#   --validity <days>           Cert validity in days (default: 10000)
#   --force                     Overwrite an existing keystore (DANGEROUS — breaks updates)
#   --non-interactive           Never prompt; fail if a required value is missing
#   -h, --help                  Show this help
#
set -euo pipefail

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
SLUG="kirana-list"
DEFAULT_KEYSTORE_DIR="$HOME/.android-keystores"
DEFAULT_KEYSTORE="$DEFAULT_KEYSTORE_DIR/${SLUG}.jks"
DEFAULT_ALIAS="${SLUG}-release"
DEFAULT_VALIDITY=10000
DEFAULT_DNAME="CN=KiranaList, OU=Mobile, O=Avanest, L=Bengaluru, ST=Karnataka, C=IN"

KEYSTORE_PATH="$DEFAULT_KEYSTORE"
ALIAS="$DEFAULT_ALIAS"
STORE_PASSWORD=""
KEY_PASSWORD=""
DNAME="$DEFAULT_DNAME"
VALIDITY="$DEFAULT_VALIDITY"
FORCE=0
INTERACTIVE=1

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
color() { printf '\033[%sm%s\033[0m' "$1" "$2"; }
info()  { printf '%s %s\n' "$(color '1;34' '==>')" "$*"; }
warn()  { printf '%s %s\n' "$(color '1;33' '!!')" "$*" >&2; }
err()   { printf '%s %s\n' "$(color '1;31' 'xx')" "$*" >&2; }
ok()    { printf '%s %s\n' "$(color '1;32' 'ok')" "$*"; }
die()   { err "$*"; exit 1; }

usage() {
  sed -n '2,40p' "$0" | sed 's/^# \{0,1\}//'
  exit 0
}

# ---------------------------------------------------------------------------
# Arg parsing
# ---------------------------------------------------------------------------
while [[ $# -gt 0 ]]; do
  case "$1" in
    --keystore-path)  KEYSTORE_PATH="$2"; shift 2;;
    --alias)          ALIAS="$2"; shift 2;;
    --store-password) STORE_PASSWORD="$2"; shift 2;;
    --key-password)   KEY_PASSWORD="$2"; shift 2;;
    --dname)          DNAME="$2"; shift 2;;
    --validity)       VALIDITY="$2"; shift 2;;
    --force)          FORCE=1; shift;;
    --non-interactive) INTERACTIVE=0; shift;;
    -h|--help)        usage;;
    *) die "Unknown argument: $1 (see --help)";;
  esac
done

# ---------------------------------------------------------------------------
# Preflight
# ---------------------------------------------------------------------------
command -v keytool >/dev/null 2>&1 || die "keytool not found. Install a JDK 17+ (e.g. brew install --cask zulu@17)."

GRADLE_PROPS_DIR="$HOME/.gradle"
GRADLE_PROPS="$GRADLE_PROPS_DIR/gradle.properties"

# Resolve to an absolute path so the global gradle.properties is unambiguous.
KEYSTORE_PATH="$(cd "$(dirname "$KEYSTORE_PATH")" 2>/dev/null && echo "$(pwd)/$(basename "$KEYSTORE_PATH")" || echo "$KEYSTORE_PATH")"
KEYSTORE_DIR="$(dirname "$KEYSTORE_PATH")"

# ---------------------------------------------------------------------------
# Safety: never silently clobber an existing keystore
# ---------------------------------------------------------------------------
if [[ -f "$KEYSTORE_PATH" && $FORCE -eq 0 ]]; then
  die "Keystore already exists at: $KEYSTORE_PATH

Reusing the existing keystore is the right call — regenerating it would produce
a different signature and break app updates on any device that already has the
app installed.

If you REALLY want a fresh one (e.g. brand new project, nothing installed yet),
re-run with --force."
fi

# ---------------------------------------------------------------------------
# Collect passwords
# ---------------------------------------------------------------------------
read_password() {
  local prompt="$1" var="$2" confirm="${3:-0}"
  local pw pw2
  if [[ $INTERACTIVE -eq 0 ]]; then
    die "Missing required --$var in non-interactive mode."
  fi
  read -r -s -p "$prompt" pw; echo
  [[ -n "$pw" ]] || die "Password cannot be empty."
  if [[ $confirm -eq 1 ]]; then
    read -r -s -p "Confirm:  " pw2; echo
    [[ "$pw" == "$pw2" ]] || die "Passwords did not match."
  fi
  printf -v "$var" '%s' "$pw"
}

if [[ -z "$STORE_PASSWORD" ]]; then
  info "Choose a keystore password (input hidden)."
  read_password "Store password: " STORE_PASSWORD 1
fi

# Key password defaults to the store password (common, PKCS-style).
if [[ -z "$KEY_PASSWORD" ]]; then
  if [[ $INTERACTIVE -eq 1 ]]; then
    printf 'Use the same password for the key? [Y/n] '
    read -r ans
    if [[ "${ans:-Y}" =~ ^[Yy]$ ]]; then
      KEY_PASSWORD="$STORE_PASSWORD"
    else
      read_password "Key password:  " KEY_PASSWORD 1
    fi
  else
    KEY_PASSWORD="$STORE_PASSWORD"
  fi
fi

# ---------------------------------------------------------------------------
# Create the keystore
# ---------------------------------------------------------------------------
mkdir -p "$KEYSTORE_DIR"
info "Generating keystore:"
info "  path:    $KEYSTORE_PATH"
info "  alias:   $ALIAS"
info "  validity: ${VALIDITY} days"
info "  dname:   $DNAME"

keytool -genkeypair \
  -v \
  -keystore "$KEYSTORE_PATH" \
  -storepass "$STORE_PASSWORD" \
  -alias "$ALIAS" \
  -keyalg RSA \
  -keysize 2048 \
  -validity "$VALIDITY" \
  -keypass "$KEY_PASSWORD" \
  -dname "$DNAME"

chmod 600 "$KEYSTORE_PATH"
ok "Keystore created."

# ---------------------------------------------------------------------------
# Write global ~/.gradle/gradle.properties
# ---------------------------------------------------------------------------
mkdir -p "$GRADLE_PROPS_DIR"

# Property names follow the React Native / Expo convention so the matching
# build.gradle signingConfig block just works.
PROP_PREFIX="MYAPP_UPLOAD"
STORE_FILE_VAR="${PROP_PREFIX}_STORE_FILE"
KEY_ALIAS_VAR="${PROP_PREFIX}_KEY_ALIAS"
STORE_PW_VAR="${PROP_PREFIX}_STORE_PASSWORD"
KEY_PW_VAR="${PROP_PREFIX}_KEY_PASSWORD"

write_or_update_props() {
  local file="$1"
  # Remove any previous MYAPP_UPLOAD_* block from this script, then append fresh.
  if [[ -f "$file" ]]; then
    # Back up once.
    [[ -f "${file}.bak" ]] || cp "$file" "${file}.bak"
    # Delete existing block (including the marker comments) so we don't dupe.
    awk '
      BEGIN { skip=0 }
      /^# >>> kirana-list android signing >>>$/ { skip=1; next }
      /^# <<< kirana-list android signing <<</$ { skip=0; next }
      skip==0 { print }
    ' "$file" > "${file}.tmp" && mv "${file}.tmp" "$file"
  fi

  {
    echo ""
    echo "# >>> kirana-list android signing >>>"
    echo "# Managed by scripts/setup-android-signing.sh — DO NOT COMMIT."
    echo "# These are global, machine-local credentials. Each developer runs"
    echo "# the script once on their own machine."
    echo "${STORE_FILE_VAR}=${KEYSTORE_PATH}"
    echo "${KEY_ALIAS_VAR}=${ALIAS}"
    echo "${STORE_PW_VAR}=${STORE_PASSWORD}"
    echo "${KEY_PW_VAR}=${KEY_PASSWORD}"
    echo "# <<< kirana-list android signing <<<"
  } >> "$file"
}

info "Writing global Gradle properties: $GRADLE_PROPS"
write_or_update_props "$GRADLE_PROPS"
ok "Global gradle.properties updated (a backup was saved at ${GRADLE_PROPS}.bak if the file already existed)."

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
cat <<EOF

$(color '1;32' 'All done.')

Keystore:        $KEYSTORE_PATH
Key alias:       $ALIAS
Gradle props:    $GRADLE_PROPS

Nothing sensitive was written inside the repository. The keystore lives outside
the repo and the credentials live in your global ~/.gradle/gradle.properties.

Next steps
----------
1. android/app/build.gradle already has a release signingConfig that reads
   these MYAPP_UPLOAD_* properties (with a fallback to debug signing when they
   are absent, so the repo still builds on machines without the global props).

2. Build a production APK:
       cd android && ./gradlew assembleRelease
   Output:
       android/app/build/outputs/apk/release/app-release.apk

3. Install on any phone (no Google Play account needed):
       adb install android/app/build/outputs/apk/release/app-release.apk
   or copy the .apk to the phone and open it.

4. BACK UP the keystore somewhere safe (1Password, encrypted cloud, USB). If
   you lose it you can never push an update that devices will accept as the
   same app.

5. Make sure .gitignore excludes any keystore files. This script already keeps
   the keystore outside the repo, but double-check nothing leaked:
       git status --porcelain | grep -i 'keystore\|\.jks\|\.keystore' || echo clean
EOF
