#/bin/bash

mkdir -p ./web/themes/ ./web/modules/ ./web/sites/
# Generate drupal example files on host side
docker run --rm drupal tar -cC /var/www/html/themes . | tar -xC ./web/themes
docker run --rm drupal tar -cC /var/www/html/modules . | tar -xC ./web/modules
docker run --rm drupal tar -cC /var/www/html/sites . | tar -xC ./web/sites
docker run --rm drupal cat /opt/drupal/composer.json > ./composer.json
docker run --rm drupal cat /opt/drupal/composer.lock > ./composer.lock

docker compose up -d

bash claude-cli-install.sh

# mysql クライアント（drush が DB を扱うために必要）
echo "Start: install default-mysql-client"
docker compose exec drupal bash -c 'apt-get update -qq && apt-get install -y -qq default-mysql-client'

echo "End: install default-mysql-client"

# drush
echo "Start: install drush"
docker compose exec drupal composer require drush/drush --working-dir=/opt/drupal --no-interaction

echo "End: install drush"

# 開発用パッケージ（PHPUnit を含む）
echo "Start: install phpunit drupal/core-dev"
docker compose exec drupal composer require --dev phpunit/phpunit drupal/core-dev \
  --working-dir=/opt/drupal --no-interaction --with-all-dependencies

echo "End: install phpunit drupal/core-dev"

echo "Start: install standard site"
docker compose exec drupal /opt/drupal/vendor/bin/drush site:install standard \
  --db-url="mysql://root:password@mysql/drupal" \
  --site-name="Drupal App" \
  --account-name=admin \
  --account-pass=admin \
  --yes

echo "End: install standard site"

# Make the OAuth2 / reverse-proxy overrides load on the freshly generated
# settings.php (drush site:install writes a brand new file each run).
echo "Start: wire settings.music_share.php"
SETTINGS=./web/sites/default/settings.php
chmod u+w "$SETTINGS"
if ! grep -q "settings.music_share.php" "$SETTINGS"; then
  cat >> "$SETTINGS" <<'PHP'

# Music Share: decoupled frontend + OAuth2 overrides (tracked, no secrets).
if (file_exists($app_root . '/' . $site_path . '/settings.music_share.php')) {
  include $app_root . '/' . $site_path . '/settings.music_share.php';
}
PHP
fi
chmod 444 "$SETTINGS"
echo "End: wire settings.music_share.php"

# simple_oauth (Drupal as OAuth2 server). Requires consumers as a dependency.
echo "Start: install simple_oauth"
docker compose exec drupal composer require 'drupal/simple_oauth:^6.0' \
  --working-dir=/opt/drupal --no-interaction
echo "End: install simple_oauth"

# Generate RSA key pair for JWT signing (stored in /opt/drupal/keys/).
# The key paths are registered in hook_install() via simple_oauth.settings.
echo "Start: generate OAuth2 keys"
docker compose exec drupal bash -c '
  mkdir -p /opt/drupal/keys &&
  openssl genrsa -out /opt/drupal/keys/private.key 2048 2>/dev/null &&
  openssl rsa -in /opt/drupal/keys/private.key -pubout -out /opt/drupal/keys/public.key 2>/dev/null &&
  chmod 600 /opt/drupal/keys/private.key &&
  echo "Keys generated."
'
echo "End: generate OAuth2 keys"

# Enable the music sharing app. This pulls in jsonapi, serialization,
# simple_oauth and consumers, installs the Music Post content type / tags,
# opens JSON:API for writes and creates the OAuth2 SPA consumer.
echo "Start: enable music_share"
docker compose exec drupal drush en music_share -y
docker compose exec drupal drush cache:rebuild
echo "End: enable music_share"

echo ""
echo "======================================================"
echo "  セットアップ完了"
echo "======================================================"
echo "  アプリ:          http://localhost:5173"
echo "  Drupal 管理画面:  http://localhost:8080  (admin / admin)"
echo "  OAuth2 クライアントID: deadbeef-0000-4000-8000-000000000001"
echo "======================================================"
