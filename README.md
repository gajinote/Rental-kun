# Rental Kun

備品貸し出し管理 Web アプリケーション。

- **バックエンド**: FastAPI + SQLAlchemy + SQLite
- **フロントエンド**: React + TypeScript + Vite + TailwindCSS

---

## Docker で起動する（推奨）

### 前提

- Docker Engine と Docker Compose Plugin がインストールされていること

### 手順

```bash
# 1. 環境変数ファイルを作成
cp .env.example .env

# 2. 必要に応じて API_KEY を設定（空のままでも起動可能）
#    API_KEY=your-secret-key-here

# 3. ビルドして起動
docker compose up -d

# 4. ブラウザでアクセス
#    http://localhost
```

### 停止・データ削除

```bash
# コンテナ停止（DBデータは保持）
docker compose down

# DBデータも含めて完全削除
docker compose down -v
```

### ログ確認

```bash
docker compose logs -f backend
docker compose logs -f frontend
```

### 構成

| サービス | ポート | 内容 |
|---|---|---|
| `frontend` | 80 | Nginx（静的ファイル配信 + API プロキシ） |
| `backend` | (内部のみ) | FastAPI（Uvicorn） |
| `db-data` | — | SQLite 永続ボリューム |

フロントエンドの `/api/` リクエストは Nginx が自動的にバックエンドコンテナへプロキシします。

---

## ローカル開発環境でのセットアップ

### バックエンド

詳細は [backend/README.md](backend/README.md) を参照。

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python main.py
# → http://localhost:8000
```

### フロントエンド

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

開発時はフロントエンドの Vite プロキシ設定により、`/api/` リクエストが自動的に `localhost:8000` へ転送されます。

---

## プロジェクト構成

```
rental-kun/
├── docker-compose.yml          # Docker Compose 設定
├── .env.example                # 環境変数テンプレート
├── schema.sql                  # SQLite スキーマ定義
│
├── backend/                    # FastAPI アプリケーション
│   ├── Dockerfile
│   └── README.md               # バックエンド詳細
│
└── frontend/                   # React アプリケーション
    ├── Dockerfile
    └── nginx.conf              # Nginx 設定（SPA + API プロキシ）
```
