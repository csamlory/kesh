# Kesh

A cash wallet for Android: pockets, goals, debts and daily spending, in seven languages.
Data is kept on the phone; signing in adds a cloud copy, shared loans and shared pockets.

**Download:** [kesh.apk](https://github.com/csamlory/kesh/releases/latest/download/kesh.apk)

## Layout

- `app/src/main/assets`: the interface (plain HTML, CSS and JavaScript). The scripts in `index.html` load in order, and later ones extend earlier screens.
- `app/src/main/java`: the Android shell (widgets, notifications, updates, backups).
- `firestore.rules`: cloud access rules. Publish them in the Firebase console after changing them.
- `VERSION`: the shown version. Every push to `main` builds and publishes a release.

## Checks

With Node and Playwright installed:

    node tests/audit.js crawl   # every screen, every language and style
    node tests/audit.js evil    # hostile backup data must not run

## Secrets

The signing key and the Firebase service account live only in GitHub Actions secrets. Never commit them.
