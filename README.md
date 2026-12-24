# timox / audio projects
Static English site. No JavaScript, external fonts or build step.

Preview: `python3 -m http.server 8000` from this directory.

Deployment uses .github/workflows/apt-repository.yml on main. Select GitHub Actions under Settings > Pages.

Before publishing: confirm permission to reuse assets/dj.webp (derived from the supplied image). Replace it if necessary. Check repository links and license versions. The site uses the generic GPL designation. No analytics or commercial functionality.

## TimoxVasio release updates

The homepage and `timoxvasio/index.html` distinguish the latest verified Windows build from the latest public release. Replace temporary Actions links with versioned release assets once published. Check the [release assets](https://github.com/timox/TimoxVasio/releases/latest) and `release-manifest.json` before updating both pages. The setup, ASIO driver and SDK have independent version numbers.

The [setup assistant screenshot](https://github.com/timox/TimoxVasio/blob/v1.4.4/docs/images/timoxvasio-assistant-demarrage.png) comes from the TimoxVasio illustrated guide. Keep the caption aligned with the version shown in the screenshot.

## Illustrated guides and credits

Label features that are only on a main branch as in development, and move them into the main guide once a public release contains them.

Check [SCMixer releases](https://github.com/timox/SCMixer/releases/latest) and [SC-VST releases](https://github.com/timox/SC-VST/releases/latest) before updating the homepage and the two guides. SC-VST ships two distinct installers. Keep download links and checksums on the same tag.

The original PNGs under `assets/scmixer/` and `assets/sc-vst/` retain the filenames in each project's `docs/images/` directory. See the [SCMixer gallery](https://github.com/timox/SCMixer/blob/main/docs/captures.md), [SC-VST README](https://github.com/timox/SC-VST#readme), [Direct guide](https://github.com/timox/SC-VST/blob/main/docs/guide-direct.md) and [routing examples](https://github.com/timox/SC-VST/blob/main/docs/quickstart.md). Keep screenshot versions distinct from download versions.

Update `credits/index.html` when studying a new project or integrating code. Link to the original source and explain what it taught us, what we adapted or what we ship. Keep the specific release notices in their respective repositories.

## SC-DSP dictionary

The static [dictionary](sc-dsp/) documents [SC-DSP 1.3.0](https://github.com/timox/SC-DSP/blob/a044d4805764e4e33ad0a3001c6af19fca29488e/catalog.json). When updating the catalogue, compare each effect ID, expression, parameter order, range, unit and default with that file. Keep the index, credits and version in sync. The [GFX RLPF screenshot](https://github.com/timox/SCMixer/blob/main/docs/images/renoise-decembre/gfx-rlpf.png) illustrates the older clipboard label.

## Signed Linux repository

The workflow rebuilds the whole site on main, every six hours and on manual dispatch.
Until the first signing key is configured, the site shows a pending notice.
After publication, a missing secret blocks deployment to preserve the live repository.

Keep the primary secret offline. On a trusted local machine with the primary key,
create a dedicated signing subkey if needed and list its full fingerprint.

```sh
primary=2A7454C0D608170DA2D7E170B0B184F2EA2B8F60
gpg --quick-add-key "$primary" rsa4096 sign 1y
gpg --list-secret-keys --with-subkey-fingerprint "$primary"
```

Select the new [S] subkey, never the primary or [E] key. With GitHub CLI authenticated,
set the two repository secrets directly, without writing private material to disk.

```sh
read -r -p 'Signing subkey fingerprint: ' sub
gpg --armor --export-secret-subkeys "${sub}!" | gh secret set APT_GPG_PRIVATE_KEY -R timox/timox.github.io
gh secret set APT_GPG_PASSPHRASE -R timox/timox.github.io
gh workflow run apt-repository.yml -R timox/timox.github.io
```

Omit the passphrase secret for an unprotected signing subkey. The deployed public key
includes certified subkeys. Before rotating, publish the next public subkey in
apt/timox.asc and have clients refresh the keyring before changing the signing secret.
Review changes to main carefully, especially workflows and scripts.

Publish stable GitHub Releases with SHA256SUMS (SCMixer) or SHA256SUMS.txt (TimoxVasio).
See scripts/apt/build.py for accepted filenames and suites. Reusing an indexed
version with different bytes fails the build. Three versions per package and suite
are retained. Keep old releases available. Check the deployed /apt/ page after a run.
