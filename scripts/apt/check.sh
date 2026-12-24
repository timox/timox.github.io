#!/bin/bash
set -euo pipefail
. /etc/os-release
index=/repo/dists/$VERSION_CODENAME/main/binary-amd64/Packages
echo "deb [signed-by=/repo/timox.asc] file:/repo $VERSION_CODENAME main" >/etc/apt/sources.list.d/timox.list
apt-get update -o APT::Update::Error-Mode=any
awk '/^Package: / {name=$2} /^Version: / {print name "=" $2}' "$index" | while read -r spec; do
  apt-get -s install "$spec"
done
