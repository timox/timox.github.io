# timox / audio projects
Static English homepage. No JavaScript, external fonts or build step.

Preview: `python3 -m http.server 8000` from this directory.

Deployment: copy the contents (including .nojekyll) to the root of timox/timox.github.io, commit and push. In Settings > Pages select Deploy from a branch, the default branch and / (root).

Before publishing: confirm permission to reuse assets/dj.webp (derived from the supplied image). Replace it if necessary. Check repository links and license versions. The site uses the generic GPL designation. No analytics or commercial functionality.

## TimoxVasio release updates

The homepage and `timoxvasio/index.html` refer to the latest public Windows release. Check the [release assets](https://github.com/timox/TimoxVasio/releases/latest) and `release-manifest.json` before updating both pages. The setup, ASIO driver and SDK have independent version numbers.

The [setup assistant screenshot](https://github.com/timox/TimoxVasio/blob/v1.4.4/docs/images/timoxvasio-assistant-demarrage.png) comes from the TimoxVasio illustrated guide. Keep the caption aligned with the version shown in the screenshot.
