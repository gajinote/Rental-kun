# Rental Kun Backend

FastAPI + SQLAlchemy による備品貸し出し管理システムのバックエンド。

---

## セットアップ

### 1. 仮想環境を作成

```bash
cd backend
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
```

#### python3-venv が使えない場合（Debian/Ubuntu）

```bash
curl -s https://bootstrap.pypa.io/get-pip.py -o /tmp/get-pip.py
python3 /tmp/get-pip.py --user --break-system-packages
~/.local/bin/pip install --user --break-system-packages virtualenv
~/.local/bin/virtualenv venv
source venv/bin/activate
```

### 2. パッケージをインストール

```bash
pip install -r requirements.txt
```

> **Python 3.13 の場合**: `pydantic==2.5.0` のビルド済み wheel が存在しないため、以下で代替インストール。
>
> ```bash
> pip install "fastapi>=0.104" "uvicorn[standard]>=0.24" sqlalchemy \
>     "pydantic>=2.5" "pydantic-settings>=2.1" \
>     python-multipart python-dotenv pytest httpx
> ```

### 3. 環境変数を設定

```bash
cp .env.example .env
# 必要に応じて .env を編集（デフォルトのままでも動作します）
```

### 4. 開発サーバーを起動

```bash
python main.py
```

または uvicorn で直接起動:

```bash
venv/bin/uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

起動後のアクセス先:

| URL | 内容 |
|-----|------|
| http://localhost:8000/health | ヘルスチェック |
| http://localhost:8000/docs | Swagger UI |
| http://localhost:8000/redoc | ReDoc |

---

## プロジェクト構成

```
backend/
├── main.py              # FastAPI エントリーポイント・ルーター登録
├── config.py            # 設定管理（pydantic-settings）
├── database.py          # DB接続・セッション管理
├── models.py            # SQLAlchemy ORM モデル（全13テーブル）
├── schemas.py           # Pydantic リクエスト/レスポンススキーマ
├── auth.py              # API キー認証（X-API-Key ヘッダー）
├── requirements.txt     # 依存パッケージ
├── .env.example         # 環境変数テンプレート
├── app/
│   └── routers/
│       ├── loans.py            # 貸出 CRUD
│       ├── equipment.py        # 機材 CRUD
│       ├── users.py            # ユーザ CRUD
│       ├── parties.py          # 相手先 CRUD
│       ├── reservations.py     # 仮押さえ（競合防止・論理削除）
│       ├── loan_actions.py     # アクション履歴（追記のみ）
│       ├── loan_extensions.py  # 延長申請（承認ワークフロー・論理削除）
│       ├── maintenance.py      # 修理チケット・不可期間
│       ├── locations.py        # 場所マスタ CRUD
│       └── statuses.py         # ステータスマスタ参照
└── tests/
    ├── conftest.py             # 共通フィクスチャ（インメモリ SQLite）
    ├── test_users.py
    ├── test_parties.py
    ├── test_equipment.py
    ├── test_loans.py
    ├── test_reservations.py
    ├── test_loan_actions.py
    ├── test_loan_extensions.py
    ├── test_maintenance.py
    └── test_locations.py
```

---

## API エンドポイント一覧

| リソース | GET | GET/{id} | POST | PUT | DELETE | 備考 |
|---------|-----|----------|------|-----|--------|------|
| `/api/loans/` | ✅ | ✅ | ✅ | ✅ | ✅ | 貸出案件 |
| `/api/equipment/items/` | ✅ | ✅ | ✅ | ✅ | ✅ | 機材個体 |
| `/api/equipment/types/` | ✅ | — | — | — | — | 機材種類（参照のみ） |
| `/api/users/` | ✅ | ✅ | ✅ | ✅ | ✅ | ユーザ |
| `/api/parties/` | ✅ | ✅ | ✅ | ✅ | ✅ | 相手先 |
| `/api/loans/{id}/reservations` | ✅ | ✅ | ✅ | ✅ | ✅ | 仮押さえ（競合防止・論理削除） |
| `/api/loans/{id}/actions` | ✅ | ✅ | ✅ | — | — | アクション履歴（追記のみ） |
| `/api/loans/{id}/extensions` | ✅ | ✅ | ✅ | ✅ | ✅ | 延長申請（承認ワークフロー・論理削除） |
| `/api/maintenance/tickets` | ✅ | ✅ | ✅ | ✅ | ✅ | 修理/点検チケット（論理削除） |
| `/api/maintenance/blocks` | ✅ | ✅ | ✅ | ✅ | ✅ | 修理不可期間（物理削除） |
| `/api/locations/` | ✅ | ✅ | ✅ | ✅ | ✅ | 場所マスタ（使用中は 409） |
| `/api/statuses/request` | ✅ | — | — | — | — | 貸出ステータスマスタ（参照のみ） |

### 主要な挙動

- **仮押さえ競合防止**: 同一 `item_id` × 期間重複で `409 Conflict` を返す
- **アクション履歴**: 追記のみ（PUT/DELETE なし）— 監査ログの改ざん防止
- **延長申請承認**: `PUT` で `status: "承認"` を渡すと `approved_dt` をサーバーが自動生成
- **論理削除**: 仮押さえ（`cancelled`）・延長（`取消`）・修理チケット（`取消`）はソフトデリート
- **物理削除**: 修理不可期間（`maintenance_blocks`）のみハードデリート

---

## 認証

`X-API-Key` ヘッダーによる API キー認証（オプション）。

`.env` に設定:
```env
API_KEY=your-secret-key-here
```

リクエスト例:
```bash
curl -H "X-API-Key: your-secret-key-here" http://localhost:8000/api/users/
```

`API_KEY` が未設定の場合、認証はスキップされます（開発モード）。

---

## テスト

```bash
source venv/bin/activate
pytest tests/ -v
```

**98テスト**が全エンドポイントをカバー:

- CRUD ハッピーパス
- 404 Not Found
- 409 Conflict（仮押さえ重複）
- 論理削除 vs 物理削除の検証

テストはインメモリ SQLite（`StaticPool`）と FastAPI `TestClient` を使用。外部依存なし。

---

## データベース

- ファイル: `rental_kun.db`（起動時に自動生成、`.gitignore` 対象）
- スキーマは `Base.metadata.create_all()` で自動作成

SQL ファイルから手動初期化する場合:

```bash
sqlite3 rental_kun.db < ../schema.sql
```

---

## 注意事項

- SQLite は同時書き込みが1プロセス（ロック）。5〜50ユーザー規模なら問題なし
- 本番環境では PostgreSQL への移行を推奨（`DATABASE_URL` を変更するだけで動作）
- CORS は現在 `*`（全許可）。本番では許可オリジンを絞ること
