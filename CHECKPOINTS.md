# Zilla checkpoints

## Before the new design direction — 24 November 2026

Git tag: `zilla-before-redesign-2026-11-24`
Backup branch: `checkpoint/zilla-before-redesign-2026-11-24`

This checkpoint preserves the blue and ivory explore experience on web and Expo:

- OpenStreetMap with automatic device location and a collapsible explore sheet.
- Side menu, Local/Long distance selection and Later planning.
- Clean Start search, current-location choice, then End suggestions and favourites.
- Nearby places through Photon, scoped to 15 km of the selected starting point.
- Demo taxi list, fare/seats/ETA detail panel and pickup walking-map preview.

Taxi availability, recommendations, fares, pickup stops and paths are illustrative.
Typecheck, lint, flow checks and exports for web/iOS/Android passed before saving.

The tag and backup branch preserve the source independently of future edits.
A separate private source archive is stored in `/Users/mac/Desktop/zilla-checkpoints/`.
It includes local environment settings; dependencies and generated build/cache files
are excluded and can be recreated from the package lockfiles. Keep that archive local.

To revisit this version without changing the current working folder, create a separate
checkout from the checkpoint tag, for example:

```sh
git worktree add ../zilla-previous-preview zilla-before-redesign-2026-11-24
```

Local environment files are intentionally excluded from Git. They remain in the
original folder and the private archive. This checkpoint has not been pushed online.
