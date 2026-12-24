#!/usr/bin/env bash
set -euo pipefail
cd "$1"
export GNUPGHOME=$(mktemp -d)
trap 'gpgconf --kill gpg-agent; rm -rf "$GNUPGHOME"' EXIT
key=$(cat fingerprint)
[[ $(gpg --batch --show-keys --with-colons timox.asc | awk -F: '/^fpr:/{print $10;exit}') == "$key" ]]
gpg --batch --import timox.asc
printf '%s\n' "$APT_GPG_PRIVATE_KEY" | gpg --batch --import
unset APT_GPG_PRIVATE_KEY
# Include new signing subkeys certified by the pinned primary key.
gpg --armor --export "$key" > timox.asc
gpg --export "$key" > "$GNUPGHOME/public.gpg"
sign() {
  printf '%s\n' "${APT_GPG_PASSPHRASE:-}" | gpg --batch --pinentry-mode loopback \
    --passphrase-fd 0 --local-user "$key" --digest-algo SHA256 "$@"
}
for dir in dists/*; do
  sign -o "$dir/InRelease" --clearsign "$dir/Release"
  sign -o "$dir/Release.gpg" --armor --detach-sign "$dir/Release"
  gpgv --keyring "$GNUPGHOME/public.gpg" "$dir/InRelease"
  gpgv --keyring "$GNUPGHOME/public.gpg" "$dir/Release.gpg" "$dir/Release"
done
