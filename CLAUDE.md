# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A demo repository for spinning up a **Drupal 11** development environment (with Drush, PHPUnit, and the Claude Code CLI) inside Docker, targeted at CodeSandbox / devcontainer hosts. The repo itself contains almost no application code — it is primarily orchestration: a Dockerfile, `docker-compose.yml`, and `setup.sh` that build a working, pre-installed Drupal site. Drupal core itself is **not** committed; it lives inside the `drupal` container at `/opt/drupal` and is generated/installed by `setup.sh`.

## Bootstrap

```sh
./setup.sh          # one-shot: build containers, extract Drupal scaffold, install drush/phpunit, install the site
```

`setup.sh` does, in order: copy example `themes/modules/sites/composer.json/composer.lock` out of the `drupal` image onto the host, `docker compose up -d`, run `claude-cli-install.sh`, install the mysql client + Drush + dev dependencies inside the container, then `drush site:install standard`. It is **idempotent-ish but destructive of local state** — re-running reinstalls the site.

After bootstrap:
- Site: http://localhost:8080  (admin / admin)
- MySQL/MariaDB: localhost:3306 (root / password, database `drupal`)

## Architecture / layout

- **`drupal` service** (`Dockerfile`, from `drupal:latest`): the real Drupal codebase lives at `/opt/drupal`; its web root is served at `/var/www/html` via Apache.
- **`mysql` service**: MariaDB. Data persists in `./mysql/data`; SQL files in `./mysql/dump` are auto-imported on first DB init.
- **Host ↔ container bind mounts** (see `docker-compose.yml`) — these are the only directories you edit on the host and have them reflected live in the container:
  - `./web/themes` → `/var/www/html/themes`
  - `./web/modules` → `/var/www/html/modules`
  - `./web/sites` → `/var/www/html/sites`
  - `./config`, `./composer.json`, `./composer.lock` → corresponding paths under `/opt/drupal`
- `composer.json` here is the Drupal `recommended-project` template (web root relocated to `web/`). Note it is also bind-mounted over the container's own — edit it on the host, then run composer **inside** the container.

Custom code goes in `web/modules/custom/`, `web/themes/custom/` (installer-paths are already configured in `composer.json`).

## Common commands (run inside the container)

All Drush/Composer/PHPUnit work happens in the `drupal` container, not on the host:

```sh
docker compose exec drupal drush <cmd>                              # e.g. drush cr (cache rebuild), drush cim, drush cex
docker compose exec drupal composer require drupal/<module> --working-dir=/opt/drupal
docker compose exec drupal /opt/drupal/vendor/bin/phpunit <path>    # run a single test file or dir
```

Drupal config is managed via Drush (`drush cex` / `drush cim`) using the `./config` directory mounted into the container.

## Devcontainer / Claude Code notes

- `claude-cli-install.sh` (run by `setup.sh`) installs Node, the Claude Code CLI, UV + Spec-Kit, and writes `~/.claude/settings.json` with **`dangerouslySkipPermissions: true`** — this environment is intentionally configured to skip permission prompts.
- It sources `.env` and persists it to `~/.bashrc`. `.env` is expected to export `ANTHROPIC_API_KEY`.

## Security note

`.env` in this repo currently contains a **real, committed `ANTHROPIC_API_KEY`**. Treat it as compromised — it should be rotated and removed from version control (and `.env` git-ignored). Do not add further secrets to committed files.
