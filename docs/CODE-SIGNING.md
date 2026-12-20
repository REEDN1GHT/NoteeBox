# Code signing policy

[REEDN1GHT](https://github.com/REEDN1GHT) maintains NoteeBox, reviews changes and approves releases. The source and build instructions are public. Windows binaries are built by [GitHub Actions](https://github.com/REEDN1GHT/NoteeBox/actions/workflows/windows.yml).

## Windows installers

The Windows binaries for 1.0.3 have no Authenticode publisher signature. NoteeBox is seeking free code signing through the [SignPath Foundation](https://signpath.org/). Any future release signed by the Foundation will identify the publisher in its release notes.

## In-app updates

Installed copies from 1.0.3 onward verify the signature of the exact bytes of `update-manifest.json` against the [public key embedded in the application](../src/NoteeBox.Desktop/Updates/release-public.pem). The manifest binds the version, installer name, size and SHA-256 digest. The application checks the installer before launching it. Users decide whether to install the update. The portable ZIP is updated manually.

The maintainer signs the release manifest after verifying the GitHub Actions artifact and both checksums. On the release computer, run `pwsh -File scripts/sign-update.ps1 -Tag vX.Y.Z -Assets <directory>` with the extracted build artifact. The signing key stays outside the checkout, protected by Windows DPAPI for the release account. Keep a protected backup of the signing identity. Replacing the public key would prevent previous versions from verifying future releases.

## Privacy

NoteeBox stores notes, boards and preferences locally. The dashboard listens on the loopback interface. The app does not send note or board contents to GitHub or SignPath.

Automatic version checks are enabled by default and can be disabled in Settings. Manual and automatic checks contact GitHub for release metadata. When a newer version is available, installed builds request the manifest and its signature. Downloading the installer requires a user action. GitHub receives standard request data such as the IP address and user agent. See the [GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
