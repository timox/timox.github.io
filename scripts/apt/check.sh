#!/bin/bash
set -euo pipefail
. /etc/os-release
for suite in "$VERSION_CODENAME" "$VERSION_CODENAME-unstable"; do
  index=/repo/dists/$suite/main/binary-amd64/Packages
  echo "deb [signed-by=/repo/timox.asc] file:/repo $suite main" >/etc/apt/sources.list.d/timox.list
  apt-get update -o APT::Update::Error-Mode=any
  awk '/^Package: / {name=$2} /^Version: / {print name "=" $2}' "$index" | while read -r spec; do
    apt-get -s install "$spec"
  done
done
