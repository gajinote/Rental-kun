# Rental Kun - Project Setup Guide

## Overview

**Rental Kun** は備品貸し出し管理 Web アプリ。FastAPI バックエンド + React フロントエンドの構成。

---

## プロジェクト構成

```
rental-kun/
├── docker-compose.yml              # Docker Compose 設定
├── .env.example                    # 環境変数テンプレート（Docker用）
├── schema.sql                      # SQLite スキーマ定義
├── CLAUDE.md                       # 開発ガイド（AI向け）
├── PROJECT_SETUP.md                # このファイル
├── 貸出システムDB案.md              # DB設計書
│
├── backend/                        # FastAPI アプリケーション
│   ├── Dockerfile
│   ├── main.py                     # エントリーポイント
│   ├── config.py                   # 設定管理
│   ├── database.py                 # DB接続管理
│   ├── models.py                   # SQLAlchemy モデル（全13テーブル）
│   ├── schemas.py                  # Pydantic スキーマ
│   ├── auth.py                     # API キー認証（X-API-Key）
│   ├── requirements.txt            # 依存パッケージ
│   ├── .env.example                # 環境変数テンプレート（ローカル開発用）
│   ├── app/
│   │   └── routers/
│   │       ├── loans.py            # 貸出 CRUD
│   │       ├── equipment.py        # 機材 CRUD
│   │       ├── users.py            # ユーザ CRUD
│   │       ├── parties.py          # 相手先 CRUD
│   │       ├── reservations.py     # 仮押さえ（競合防止・論理削除）
│   │       ├── loan_actions.py     # アクション履歴（追記のみ）
│   │       ├── loan_extensions.py  # 延長申請（承認ワークフロー）
│   │       ├── maintenance.py      # 修理チケット・不可期間
│   │       ├── locations.py        # 場所マスタ CRUD
│   │       └── statuses.py         # ステータスマスタ参照
│   └── tests/                      # pytest テストスイート（98テスト）
│
└── frontend/                       # React アプリケーション
    ├── Dockerfile
    ├── nginx.conf                  # Nginx 設定（SPA + API プロキシ）
    ├── vite.config.ts              # Vite設定（/api プロキシ設定済み）
    ├── package.json
    └── src/
        ├── App.tsx                 # ルーティング定義
        ├── api/
        │   ├── client.ts           # Axios クライアント（エラーハンドラ付き）
        │   ├── loans.ts            # 貸出・仮押さえ・アクション・延長 API
        │   ├── equipment.ts        # 機材 API
        │   ├── users.ts            # ユーザ・相手先 API
        │   ├── maintenance.ts      # 修理チケット・不可期間 API
        │   ├── locations.ts        # 場所マスタ API
        │   └── statuses.ts         # ステータスマスタ API
        ├── pages/
        │   ├── Dashboard.tsx       # ダッシュボード
        │   ├── Loans.tsx           # 貸出管理
        │   ├── Equipment.tsx       # 機材管理
        │   ├── Users.tsx           # ユーザー管理
        │   ├── Parties.tsx         # 相手先管理
        │   ├── Maintenance.tsx     # メンテナンス管理
        │   ├── Locations.tsx       # 場所管理
        │   └── Reports.tsx         # レポート
        ├── components/
        │   ├── layout/             # レイアウト（サイドバー等）
        │   ├── ui/                 # 共通コンポーネント（Button, Modal, Badge 等）
        │   ├── loans/              # 貸出フォーム
        │   └── equipment/          # 機材フォーム
        └── types/                  # TypeScript 型定義
```

---

## Quick Start

### Docker で起動する（推奨）

Docker Engine と Docker Compose Plugin がインストールされていれば、コマンド 2 つで起動できます。

```bash
# 1. 環境変数ファイルを作成
cp .env.example .env

# 2. 必要に応じて API_KEY を設定（空のままでも起動可能）
#    vim .env

# 3. ビルドして起動（初回はビルドに数分かかります）
docker compose up -d
```

起動後は http://localhost でアクセスできます。

| コマンド | 内容 |
|---|---|
| `docker compose up -d` | バックグラウンドで起動 |
| `docker compose down` | 停止（DBデータは保持） |
| `docker compose down -v` | 停止 + DBデータも削除 |
| `docker compose logs -f backend` | バックエンドログを確認 |
| `docker compose build` | イメージを再ビルド（コード変更後） |

**Docker 構成:**

| サービス | ポート | 内容 |
|---|---|---|
| `frontend` | 80 | Nginx（静的配信 + `/api/` プロキシ） |
| `backend` | 内部のみ | FastAPI（Uvicorn） |
| `db-data` | — | SQLite 永続ボリューム |

---

### ローカル開発環境で起動する

バックエンドとフロントエンドをそれぞれ個別に起動します。

#### バックエンド

```bash
cd backend

# 仮想環境を作成・有効化
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# パッケージをインストール
pip install -r requirements.txt

# 環境変数を設定
cp .env.example .env
# .env を編集（DEBUG=True にすると API_KEY 未設定でも認証スキップ）

# 開発サーバー起動
python main.py
```

起動後のアクセス先:

| URL | 内容 |
|-----|------|
| http://localhost:8000/health | ヘルスチェック |
| http://localhost:8000/docs | Swagger UI |
| http://localhost:8000/redoc | ReDoc |

#### フロントエンド

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

`/api/*` リクエストは Vite のプロキシ設定によりバックエンド（port 8000）へ自動転送されます。

> **注意**: フロントエンドを使うにはバックエンドも起動しておく必要があります。

#### python3-venv が使えない環境（Debian/Ubuntu）

```bash
curl -s https://bootstrap.pypa.io/get-pip.py -o /tmp/get-pip.py
python3 /tmp/get-pip.py --user --break-system-packages
~/.local/bin/pip install --user --break-system-packages virtualenv
~/.local/bin/virtualenv venv
```

#### Python 3.13 での注意

`pydantic==2.5.0` は Python 3.13 向けの wheel がないため、以下でインストール:

```bash
pip install "fastapi>=0.104" "uvicorn[standard]>=0.24" sqlalchemy \
    "pydantic>=2.5" "pydantic-settings>=2.1" \
    python-multipart python-dotenv pytest httpx
```

---

## 実装済み機能

### バックエンド API

| リソース | GET | GET/{id} | POST | PUT | DELETE | 備考 |
|---------|-----|----------|------|-----|--------|------|
| `/api/loans/` | ✅ | ✅ | ✅ | ✅ | ✅ | 貸出案件 |
| `/api/equipment/items/` | ✅ | ✅ | ✅ | ✅ | ✅ | 機材個体 |
| `/api/equipment/types/` | ✅ | ✅ | ✅ | ✅ | ✅ | 機材種類 |
| `/api/users/` | ✅ | ✅ | ✅ | ✅ | ✅ | ユーザ |
| `/api/parties/` | ✅ | ✅ | ✅ | ✅ | ✅ | 相手先 |
| `/api/locations/` | ✅ | ✅ | ✅ | ✅ | ✅ | 場所マスタ（使用中は 409） |
| `/api/statuses/request` | ✅ | — | — | — | — | 貸出ステータス参照 |
| `/api/loans/{id}/reservations` | ✅ | ✅ | ✅ | ✅ | ✅ | 仮押さえ（競合防止・論理削除） |
| `/api/loans/{id}/actions` | ✅ | ✅ | ✅ | — | — | アクション履歴（追記のみ） |
| `/api/loans/{id}/extensions` | ✅ | ✅ | ✅ | ✅ | ✅ | 延長申請（承認ワークフロー・論理削除） |
| `/api/maintenance/tickets` | ✅ | ✅ | ✅ | ✅ | ✅ | 修理/点検チケット（論理削除） |
| `/api/maintenance/blocks` | ✅ | ✅ | ✅ | ✅ | ✅ | 修理不可期間（物理削除） |

テスト: **98テスト全通過**（pytest + httpx + インメモリ SQLite）

### フロントエンド画面

| ページ | パス | 機能 |
|--------|------|------|
| ダッシュボード | `/` | 統計サマリー・最近の貸出 |
| 貸出管理 | `/loans` | 一覧・検索・フィルタ・新規作成・削除 |
| 機材管理 | `/equipment` | 一覧・検索・フィルタ・登録・編集・削除 |
| ユーザー管理 | `/users` | 一覧・検索・フィルタ・登録・編集・削除 |
| 相手先管理 | `/parties` | 一覧・検索・フィルタ・登録・編集・削除 |
| メンテナンス管理 | `/maintenance` | チケット・不可期間のタブ別 CRUD |
| 場所管理 | `/locations` | 場所マスタ CRUD（使用中保護） |
| レポート | `/reports` | 月次・相手先別・メンテ・サイト別集計 |

---

## Docker を使った起動

Docker と Docker Compose が使える環境であれば、仮想環境や Node.js のセットアップなしに一発で起動できます。

### 構成

| ファイル | 役割 |
|---------|------|
| `docker-compose.yml` | バックエンド・フロントエンドをまとめて管理 |
| `backend/Dockerfile` | Python 3.11-slim ベース、uvicorn で起動 |
| `frontend/Dockerfile` | Node 20 でビルド → Nginx で配信（マルチステージ） |
| `frontend/nginx.conf` | `/api/*` をバックエンドにプロキシ、SPA フォールバック設定 |

### 起動手順

```bash
# プロジェクトルートで実行
docker compose up --build
```

起動後は http://localhost でフロントエンドにアクセスできます。  
API は Nginx 経由でプロキシされるため、ポート指定は不要です。

| URL | 内容 |
|-----|------|
| http://localhost | フロントエンド（React SPA） |
| http://localhost/api/... | バックエンド API（Nginx プロキシ） |
| http://localhost/health | ヘルスチェック |

### 環境変数

`API_KEY` を設定したい場合は、ルートに `.env` を作成して指定します。

```bash
# .env（プロジェクトルート）
API_KEY=your-secret-key-here
```

未設定の場合は認証スキップ（開発用デフォルト）。

### データの永続化

SQLite データベースは Docker ボリューム `db-data` に保存されます。  
コンテナを再起動・再ビルドしてもデータは保持されます。

```bash
# ボリュームを含めて完全にリセットする場合
docker compose down -v
```

### バックグラウンド起動 / 停止

```bash
# バックグラウンドで起動
docker compose up -d --build

# ログ確認
docker compose logs -f

# 停止（ボリュームは保持）
docker compose down
```

---

## テスト実行

```bash
cd backend
source venv/bin/activate
pytest tests/ -v
```

---

## 環境変数

### Docker 用（ルートの `.env`）

```bash
cp .env.example .env
```

| 変数 | デフォルト | 説明 |
|------|-----------|------|
| `API_KEY` | （空） | X-API-Key 認証キー。空の場合は認証スキップ不可（500エラー）|

### ローカル開発用（`backend/.env`）

```bash
cp backend/.env.example backend/.env
```

| 変数 | デフォルト | 説明 |
|------|-----------|------|
| `DATABASE_URL` | `sqlite:///./rental_kun.db` | DB 接続先 |
| `DEBUG` | `False` | `True` にすると API_KEY 未設定でも認証スキップ（開発専用） |
| `API_KEY` | （空） | 認証キー。`DEBUG=False` の場合は必須 |

---

## 技術スタック

| 層 | 技術 | 役割 |
|----|------|------|
| **API** | FastAPI + Uvicorn | 非同期 Web フレームワーク |
| **ORM** | SQLAlchemy 2.x | DB操作 |
| **Validation** | Pydantic v2 | リクエスト・レスポンス検証 |
| **Database** | SQLite | 開発用（本番は PostgreSQL 移行可） |
| **Frontend** | React + TypeScript + Vite | SPA |
| **Styling** | TailwindCSS | ユーティリティ CSS |
| **HTTP Client** | Axios | API通信 |
| **Web Server** | Nginx | 静的配信 + API プロキシ（Docker） |
| **Container** | Docker + Docker Compose | 環境構築・デプロイ |

---

## 参考資料

- `README.md` — Docker 起動手順
- `backend/README.md` — バックエンド詳細
- `schema.sql` — DB スキーマ（コメント付き）
- `貸出システムDB案.md` — DB設計書（日本語）
