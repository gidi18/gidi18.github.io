# Zilla web prototype

Commuter, driver, and association views share one Expo Router web app.

## Run locally

```sh
npm ci
npm run web
```

- `/` — commuter app
- `/driver` — default driver's assigned trip
- `/association` — driver registration, route creation/allocation, and fleet analytics

In the association workspace, register a driver, create a route, then allocate it. Use **Open driver view** beside that driver to open their assignment in another tab. Go live and complete the trip to see association status and analytics update. Drivers cannot choose or change their allocated route. A new route cannot be allocated during an active trip.

Assignments and per-assignment trip history persist in localStorage. Updates sync across tabs on the same browser and origin. They do not sync across devices or browsers; there is no shared backend or role authentication yet. Use fictional registration details when presenting this prototype. Driver movement follows the assigned-route animation unless device GPS is explicitly enabled. Additional stop positions are interpolated between rank endpoints for the map preview.

## Validate and export

```sh
npx tsc --noEmit
npx expo lint
npm run build:web
```

The static site exports to `dist`. Cloudflare builds this directory from the `zilla-app` project folder. Pushing to the connected GitHub branch triggers a new deployment.
