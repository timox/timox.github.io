# timox / audio projects
Static English site. No JavaScript, external fonts or build step.

Preview: `python3 -m http.server 8000` from this directory.

Deployment: copy the contents (including .nojekyll) to the root of timox/timox.github.io, commit and push. In Settings > Pages select Deploy from a branch, the default branch and / (root).

Before publishing: confirm permission to reuse assets/dj.webp (derived from the supplied image). Replace it if necessary. Check repository links and license versions. The site uses the generic GPL designation. No analytics or commercial functionality.

## TimoxVasio release updates

The homepage and `timoxvasio/index.html` refer to the latest public Windows release. Check the [release assets](https://github.com/timox/TimoxVasio/releases/latest) and `release-manifest.json` before updating both pages. The setup, ASIO driver and SDK have independent version numbers.

The [setup assistant screenshot](https://github.com/timox/TimoxVasio/blob/v1.4.4/docs/images/timoxvasio-assistant-demarrage.png) comes from the TimoxVasio illustrated guide. Keep the caption aligned with the version shown in the screenshot.

## Illustrated guides and credits

Check [SCMixer releases](https://github.com/timox/SCMixer/releases/latest) and [SC-VST releases](https://github.com/timox/SC-VST/releases/latest) before updating the homepage and the two guides. SC-VST ships two distinct installers. Keep download links and checksums on the same tag.

The original PNGs under `assets/scmixer/` and `assets/sc-vst/` retain the filenames in each project's `docs/images/` directory. See the [SCMixer gallery](https://github.com/timox/SCMixer/blob/main/docs/captures.md), [SC-VST README](https://github.com/timox/SC-VST#readme), [Direct guide](https://github.com/timox/SC-VST/blob/main/docs/guide-direct.md) and [routing examples](https://github.com/timox/SC-VST/blob/main/docs/quickstart.md). Keep screenshot versions distinct from download versions.

Update `credits/index.html` when studying a new project or integrating code. Link to the original source and explain what it taught us, what we adapted or what we ship. Keep the specific release notices in their respective repositories.
