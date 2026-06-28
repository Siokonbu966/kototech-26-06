<?php

/**
 * @file
 * Music Share overrides for the decoupled frontend + OAuth2.
 *
 * Tracked in git and included from settings.php. Contains NO secrets.
 *
 * setup.sh appends an include of this file to the freshly generated
 * settings.php after each `drush site:install`.
 */

// The Vite dev server proxies API/OAuth paths to this container, forwarding the
// browser's Host header unchanged (changeOrigin: false). Trust that proxy so
// Drupal generates correct absolute URLs regardless of the dev environment
// (localhost, CodeSandbox *.csb.app, GitHub Codespaces *.github.dev, etc.).
$settings['reverse_proxy'] = TRUE;
$settings['reverse_proxy_addresses'] = [$_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'];

// Allow any hostname in this dev-only file.
// In production, replace with explicit patterns, e.g. ['^example\.com$'].
$settings['trusted_host_patterns'] = ['.*'];
