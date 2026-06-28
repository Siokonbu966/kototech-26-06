# OAuth2 セットアップ手順（Drupal simple_oauth + PKCE）

Auth0 などの外部 IdP は不要。Drupal 自身が OAuth2 認可サーバになります。

## 構成概要

```
ブラウザ → GET /oauth/authorize → Drupal ログイン画面 → ログイン成功
         → リダイレクト http://localhost:5173/callback?code=... (Vite が受信)
         → POST /oauth/token (PKCE code_verifier で交換)
         → access_token を localStorage に保存
         → 以降の JSON:API リクエストは Authorization: Bearer <token>
```

- フロントエンドは PKCE を使用するため **client_secret は不要**（public client）
- Consumer UUID は固定値: `deadbeef-0000-4000-8000-000000000001`

---

## セットアップ（./setup.sh を使う場合）

```sh
cp .env.example .env
# .env に ANTHROPIC_API_KEY を記入（他の変数は不要）
./setup.sh
```

`setup.sh` が以下を自動処理します:
1. Drupal サイトのインストール
2. `drupal/simple_oauth` の composer インストール
3. RSA キーペア生成（`/opt/drupal/keys/` に格納）
4. `music_share` モジュールの有効化（OAuth2 Consumer 自動作成）

完了後に `http://localhost:5173` でアプリにアクセスできます。

---

## 既存環境に手動で適用する場合

```sh
# simple_oauth をインストール
docker compose exec drupal composer require 'drupal/simple_oauth:^6.0' \
  --working-dir=/opt/drupal --no-interaction

# RSA キー生成
docker compose exec drupal bash -c '
  mkdir -p /opt/drupal/keys
  openssl genrsa -out /opt/drupal/keys/private.key 2048
  openssl rsa -in /opt/drupal/keys/private.key -pubout -out /opt/drupal/keys/public.key
  chmod 600 /opt/drupal/keys/private.key
'

# モジュール有効化（Consumer 自動作成 + キーパス設定）
docker compose exec drupal drush en music_share -y
docker compose exec drupal drush cache:rebuild
```

---

## 動作確認

```sh
# Consumer が作成されているか確認
docker compose exec drupal drush entity:load consumer 1

# simple_oauth.settings のキーパスを確認
docker compose exec drupal drush config:get simple_oauth.settings
```

---

## ブラウザでのログインフロー

1. `http://localhost:5173` を開く（未ログインでも一覧は閲覧可）
2. 右上 **ログイン** → Drupal ログイン画面（プロキシ経由）へ遷移
3. admin / admin でログイン（または `/user/register` で新規登録）
4. Drupal が `http://localhost:5173/callback?code=...` にリダイレクト
5. `/callback` が PKCE トークン交換を実行 → localStorage に token 保存
6. トップページに戻り「ログアウト」表示に変わる
7. **投稿する** → 曲名・アーティスト・URL・タグを入力 → **共有する**
8. Spotify / YouTube プレイヤーが埋め込み表示される

---

## トラブルシューティング

| 症状 | 確認点 |
| --- | --- |
| `/oauth/authorize` が 404 | `drush en simple_oauth` が完了しているか / `drush cr` したか |
| `callback?error=invalid_client` | Consumer UUID が `deadbeef-0000-4000-8000-000000000001` か確認（`drush entity:load consumer 1` で uuid フィールド確認）|
| `callback?error=invalid_grant` | `sessionStorage.pkce_verifier` が消えている（ページをまたいだ別タブなど）。再度ログインする |
| ログイン後に投稿で 403 | `drush cget jsonapi.settings read_only` が `false` か確認 |
| キーエラー（invalid key） | `/opt/drupal/keys/` にキーファイルが存在するか確認。存在しない場合はキー生成ステップを再実行 |
| `:8080` の Drupal UI でログインしても SPA に反映されない | **必ず `:5173`** のアプリ経由でログインする（Cookie は :5173 の first-party）|

---

## 仕組みメモ
- フロントエンドは PKCE の `code_verifier` を `sessionStorage` に一時保存し、
  コールバック後に `/oauth/token` でトークンと交換して `localStorage` に保存する
- 以降のすべての API リクエストは `Authorization: Bearer <token>` ヘッダで認証する
- CSRF トークン（`/session/token`）はもう不要
- セッション Cookie は使わない（`credentials: 'include'` も不要）
