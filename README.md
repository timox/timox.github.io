# timox / audio projects
Static English site. No external fonts or build step. An optional local audience probe runs by default with a browser opt-out; navigation and downloads do not require JavaScript.

Preview: `python3 -m http.server 8000` from this directory.

Deployment uses .github/workflows/apt-repository.yml on main. Select GitHub Actions under Settings > Pages.

Before publishing: confirm permission to reuse assets/dj.webp (derived from the supplied image). Replace it if necessary. Check repository links and license versions. The site uses the generic GPL designation. No analytics or commercial functionality.

## TimoxVasio release updates

The homepage and `timoxvasio/index.html` distinguish the latest verified Windows build from the latest public release. Replace temporary Actions links with versioned release assets once published. Check the [release assets](https://github.com/timox/TimoxVasio/releases/latest) and `release-manifest.json` before updating both pages. The setup, ASIO driver and SDK have independent version numbers.

The [setup assistant screenshot](https://github.com/timox/TimoxVasio/blob/v1.4.4/docs/images/timoxvasio-assistant-demarrage.png) comes from the TimoxVasio illustrated guide. Keep the caption aligned with the version shown in the screenshot.

## Mixxx and Ableton Link

The `#link` sections of `timoxvasio/index.html` cover the Mixette Link Peer script, which lives in [timox/k3](https://github.com/timox/k3/tree/main/mixxx_midi_clock) and needs TimoxVasio 1.18.10 or later. Move **Start on next bar** out of the in-development note once a public release contains it. Keep the steps in line with that README and the TimoxVasio MIDI guide.

## Illustrated guides and credits

Label features that are only on a main branch as in development, and move them into the main guide once a public release contains them.

Check [SCMixer releases](https://github.com/timox/SCMixer/releases/latest) and [SC-VST releases](https://github.com/timox/SC-VST/releases/latest) before updating the homepage and the two guides. SC-VST ships two distinct installers. Keep download links and checksums on the same tag.

The original PNGs under `assets/scmixer/` and `assets/sc-vst/` retain the filenames in each project's `docs/images/` directory. See the [SCMixer gallery](https://github.com/timox/SCMixer/blob/main/docs/captures.md), [SC-VST README](https://github.com/timox/SC-VST#readme), [Direct guide](https://github.com/timox/SC-VST/blob/main/docs/guide-direct.md) and [routing examples](https://github.com/timox/SC-VST/blob/main/docs/quickstart.md). Keep screenshot versions distinct from download versions.

Update `credits/index.html` when studying a new project or integrating code. Link to the original source and explain what it taught us, what we adapted or what we ship. Keep the specific release notices in their respective repositories.

## SC-DSP dictionary

The static [dictionary](sc-dsp/) documents [SC-DSP 1.4.2](https://github.com/timox/SC-DSP/blob/1989d077429beb355b7a8bc6dfae3557391bdaa4/catalog.json). When updating the catalogue, compare each effect ID, expression, parameter order, range, unit and default with that file. Keep the index, credits and version in sync. The [GFX RLPF screenshot](https://github.com/timox/SCMixer/blob/main/docs/images/renoise-decembre/gfx-rlpf.png) illustrates the older clipboard label.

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
version with different bytes fails the build in stable. In unstable, the package is
left out with a warning and the rest of the site is still deployed. Three versions per package and suite
are retained. Keep old releases available. Check the deployed /apt/ page after a run.

### Public unstable channel

The apt-drafts.yml workflows in TimoxVasio and SCMixer use each repository's
own GITHUB_TOKEN to read drafts. Every matching Linux package is public as
soon as it is exported, even if the GitHub release stays private. Its bytes
remain in the apt-drafts branch history after removal. Never attach confidential
packages to a draft. The export only copies allowlisted .deb files and hashes.
Increment the Debian version for every rebuild that changes the bytes.

Draft export runs when the project's release workflow finishes, on GitHub
release publication or changes, and on manual dispatch. The source workflows
also check every five minutes because GitHub Actions emits no created event
for drafts saved in the web UI. The site checks public release assets and
exported branch revisions every five minutes. It triggers a signed build only
if the inputs differ from /apt/inputs.sha256. GitHub may delay scheduled jobs.
A full six-hour rebuild remains enabled.

For direct dispatch after export, configure APT_DISPATCH_TOKEN in both
source repositories. Use a fine-grained GitHub token limited to
timox/timox.github.io with Actions read and write. The default GITHUB_TOKEN
cannot dispatch workflows in another repository. If the optional secret is
absent the site watcher still runs. For manual synchronization run apt-drafts.yml
in the source project, then apt-watch.yml in this repository.

The site reads the branch by commit
SHA and verifies each digest, package name and architecture before signing.
The four suites ending in -unstable have separate indexes and package paths.
Publishing a stable release moves its packages to stable after both refreshes.
SCMixer 0.2.43 Linux is a Debian 13 build only.

## Optional audience measurement

See [scripts/audience/README.md](scripts/audience/README.md) for the comparison, activation checklist and event definitions. The Umami Cloud endpoint and public website ID are configured in the local probe; visitors can opt out.
