# Zilla team preview on Cloudflare Pages

The app exports a static website. This deploys the browser experience; no mobile
store build or Expo Go installation is needed for reviewers.

## One-time setup

1. Commit and push the latest project changes to GitHub.
2. In Cloudflare, open Workers & Pages and create a Pages project connected to Git.
3. Connect GitHub and select `gidi18/gidi18.github.io`.
4. Use these settings:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | `None` |
| Root directory | `zilla-app` |
| Build command | `npm run build:web` |
| Build output directory | `dist` |

The `.node-version` file selects Node 24.22.0, matching the local environment.
Cloudflare installs dependencies before running the build command. The existing
Expo configuration uses `web.output: static`.

The currently selected OpenStreetMap basemap and public Photon place lookup need
no private build credentials. Local `.env.local` files remain outside Git.

5. Deploy and open the HTTPS `pages.dev` address assigned to the project.
6. Share that link with the team and test location permission, destination search,
   taxi selection and Later planning on a phone.

## Updating the shared preview

Save changes, commit them, and push to `main`. Cloudflare then builds and publishes
the website automatically. Reviewers refresh the link after deployment completes.
Saving a local file alone does not update the published version.

Use feature branches for experiments; enable branch preview deployments in
Cloudflare so those changes can be reviewed before merging into `main`.

## Verify a build locally

```sh
npm ci
npm run build:web
```

The website is exported to `dist/`. Keep generated output and `node_modules/`
out of Git. Taxi routes, movement, fares and matching remain prototype data.

References:
- https://developers.cloudflare.com/pages/configuration/git-integration/
- https://developers.cloudflare.com/pages/configuration/build-configuration/
- https://developers.cloudflare.com/pages/configuration/build-image/
