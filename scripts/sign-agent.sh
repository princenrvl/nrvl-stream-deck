#!/bin/sh
# Signs the Mac agent with a certificate that stays on this Mac, created on first use. macOS ties the Accessibility
# permission to the signature: unsigned, every rebuild counts as a new app and loses it.
#   scripts/sign-agent.sh <path to nrvl-agent>
set -eu
NAME="NRVL Stream Deck Agent Signing"
KEYCHAIN="$HOME/Library/Keychains/login.keychain-db"

if ! security find-certificate -c "$NAME" "$KEYCHAIN" >/dev/null 2>&1; then
  TMP=$(mktemp -d)
  trap 'rm -rf "$TMP"' EXIT
  cat > "$TMP/cert.cnf" <<CNF
[req]
distinguished_name=dn
x509_extensions=v3
prompt=no
[dn]
CN=$NAME
[v3]
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=critical,codeSigning
CNF
  PASS=$(/usr/bin/openssl rand -hex 24)
  export PASS
  # Apple's own openssl: newer versions write a .p12 that the keychain cannot read.
  /usr/bin/openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 3650 -config "$TMP/cert.cnf" -keyout "$TMP/key.pem" -out "$TMP/cert.pem" 2>/dev/null
  /usr/bin/openssl pkcs12 -export -name "$NAME" -inkey "$TMP/key.pem" -in "$TMP/cert.pem" -out "$TMP/id.p12" -passout env:PASS
  # -x: the private key cannot be exported again. -T: only codesign may ask to use it.
  security import "$TMP/id.p12" -k "$KEYCHAIN" -P "$PASS" -x -T /usr/bin/codesign >/dev/null
  echo "Created the signing certificate \"$NAME\" in your login keychain."
  echo "If macOS asks, enter your Mac password and choose Always Allow."
fi

codesign --force --sign "$NAME" --identifier com.nrvl.streamdeck.agent --timestamp=none "$1"
codesign --verify --strict "$1"
