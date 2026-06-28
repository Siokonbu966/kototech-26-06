# 🎵 みんなの音楽 — Music Share

好きな音楽を友達と共有するアプリ。**ヘッドレス Drupal 11（JSON:API）** をバックエンド、
**React + Vite (TypeScript)** をフロントエンド、ログインは **Drupal simple_oauth（OAuth2 PKCE）** で実現した
デカップルド構成です。外部 IdP は不要でローカルだけで動きます。

## 機能
- 🔎 検索 / 絞り込み（キーワード・アーティスト・タグ）— JSON:API のフィルタ
- 🏷️ タグづけ — `music_tags` 語彙に自由タグで投稿
- 🔑 ログイン — OAuth2 PKCE でログイン（Drupal ユーザーアカウント、外部 IdP 不要）
- ▶️ Spotify / YouTube の URL を貼ると自動でプレイヤーを埋め込み表示

## 構成
```
ブラウザ ──▶ Vite dev server (:5173, SPA + APIプロキシ)
                 │  /jsonapi /oauth /user ... を転送
                 ▼
            Drupal 11 (:8080, JSON:API + simple_oauth)
                 ▼
            MariaDB (:3306)
```
- フロントエンド: `frontend/`（React + Vite + TS）
- バックエンド: `web/modules/custom/music_share/`（content type / タグ / 権限 / OAuth2 設定を同梱）
- 詳しいセットアップ: `docs/OAUTH2_SETUP.md`

## セットアップ

### 1. .env
```sh
cp .env.example .env
# .env に ANTHROPIC_API_KEY を記入（Auth0 などの外部 IdP は不要）
```

### 2. 起動
```sh
./setup.sh          # Drupal 構築・simple_oauth インストール・フロントエンド起動まで一括
```
- アプリ: http://localhost:5173
- Drupal 管理: http://localhost:8080（admin / admin）

> 既に構築済みの環境では `docker compose up -d` でフロント/バックが起動します。
> 設定変更を反映するには `docker compose exec drupal drush cr`。

## 使い方
1. http://localhost:5173 を開く（未ログインでも一覧は閲覧可）
2. 「ログイン」→ Drupal ログイン画面 → admin/admin または新規登録
3. 「投稿する」で曲名・アーティスト・Spotify/YouTube の URL・タグを入力して共有
4. キーワード/アーティスト/タグで絞り込み

## セキュリティ注意
`.env` は git 管理外（`.gitignore` 済み）。過去にコミットされた `ANTHROPIC_API_KEY` は
**ローテーション推奨**。
