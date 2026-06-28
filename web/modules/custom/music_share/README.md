# Music Share (backend)

Drupal 11 backend for the decoupled "音楽共有アプリ". The React + Vite frontend
in `/frontend` consumes this over **JSON:API**; login is delegated to **Auth0**
via the contributed **openid_connect** module.

## What this module sets up

On `drush en music_share` it:

- Creates the **`music_post`** content type with fields:
  - `title` — song title
  - `field_artist` (string, required) — artist
  - `field_music_url` (link, required, external) — Spotify/YouTube URL
    (the React app turns it into an embedded player)
  - `field_music_tags` (entity reference → `music_tags` vocabulary, free-tagging)
  - `body` — short comment
- Creates the **`music_tags`** taxonomy vocabulary.
- Pulls in and enables `jsonapi`, `serialization`, `openid_connect`, `externalauth`.
- `hook_install()` (things core already owns, so they can't come from config/install):
  - grants `authenticated` users: create/edit-own/delete-own `music_post`
    content and `create terms in music_tags`,
  - sets `jsonapi.settings.read_only = false` (so the SPA can write),
  - configures `openid_connect.settings` to auto-provision Drupal accounts on
    first Auth0 login (`override_registration_settings`, `connect_existing_users`,
    `always_save_userinfo`), show the Auth0 button below the login form, and
    redirect back to `/` after login/logout.
- Ships `openid_connect.client.auth0` with **blank** credentials/endpoints —
  real values are injected at runtime from env vars (see below), so no secrets
  live in the repo.

## Auth model (decoupled + Auth0)

The browser only talks to the Vite dev server (`http://localhost:5173`), which
proxies API paths to Drupal. Because everything is same-origin through the proxy,
the Drupal **session cookie** authenticates JSON:API calls; unsafe methods send
an `X-CSRF-Token` from `/session/token`.

Login flow: the SPA sends the browser to `/user/login` (proxied) → "Log in with
Auth0" → Auth0 → callback `http://localhost:5173/openid-connect/auth0` → Drupal
exchanges the code server-side, provisions/loads the user, sets the session
cookie, and redirects to `/` (the SPA).

`settings.music_share.php` sets `reverse_proxy` + `trusted_host_patterns` so the
`redirect_uri` Drupal generates is exactly the URL registered in Auth0.

## Configuration (env vars)

Set in `.env` (see `/.env.example`), read by `web/sites/default/settings.music_share.php`:

| Variable            | Example                                   |
| ------------------- | ----------------------------------------- |
| `OIDC_ISSUER`       | `https://your-tenant.us.auth0.com/`       |
| `OIDC_CLIENT_ID`    | Auth0 application Client ID               |
| `OIDC_CLIENT_SECRET`| Auth0 application Client Secret           |

Auth0 "Regular Web Application" settings:

- Allowed Callback URLs: `http://localhost:5173/openid-connect/auth0`
- Allowed Logout URLs: `http://localhost:5173`
- Allowed Web Origins: `http://localhost:5173`

> openid_connect 3.x is the Drupal 11 branch and is currently an alpha release,
> so composer requires it with `:^3.0@alpha`.
