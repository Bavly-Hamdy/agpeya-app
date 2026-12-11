# Security

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Use GitHub's private reporting: go to the **Security** tab of this repository and choose **Report a vulnerability**. That opens a private advisory only the maintainer can see. If that is unavailable, open an issue that says only that you have a security report and how to reach you, with no details in it.

You can expect an answer within a week. Please include what you did, what happened, and which version of the app (shown at the bottom of Settings) you were on.

## Scope

The app itself is the interesting surface: the Android build, the web build, the backup file format, and anything that could make the app write, read or share data the user did not ask for.

Out of scope: the prayer texts and their provenance (see the licence and the data statement in the app), and issues that need a rooted device or a modified build.

## What the app promises

No accounts, no network requests at runtime, no analytics or third-party SDKs that collect anything. Everything the user creates stays in the app's storage on the device. A report that shows the app breaking any of those promises is a security report, not a feature request.

## Secrets

No signing key, password, token or local machine path belongs in this repository. The release signing configuration reads `~/.keys/agpeya-upload.properties` from outside the tree, and `.gitignore` blocks keystores, signing properties, environment files and build outputs. If you find any of those committed here, treat it as a vulnerability and report it privately.
