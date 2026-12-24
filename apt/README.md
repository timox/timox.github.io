# Linux packages

[Download .deb files and configure APT](https://timox.github.io/apt/) · [Package files](https://timox.github.io/apt/pool/) · [Signed indexes](https://timox.github.io/apt/dists/)

This folder holds the page template, public key and expected fingerprint. The
[Pages workflow](../.github/workflows/apt-repository.yml) generates the package
list, `pool/`, `dists/` and signatures in its deployment artifact. They are
available on the website. A Git checkout contains only the sources.

Choose **stable** for published releases. **Unstable** lists public copies of
draft packages, which may be older than a stable release. Check the version
with `apt policy` before installing. The [maintenance guide](../README.md#signed-linux-repository)
describes the signing key, exports and refresh schedule.
