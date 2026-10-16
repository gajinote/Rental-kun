# CLAUDE.md - Rental Kun Development Guide

## Project Overview

**Rental Kun** は、備品貸し出しシステムの予測 Webアプリケーション。複数部門・施設を想定し、5～50人程度の同時ユーザー利用を想定。

## Current Status

### 完了 ✅

- **データベース設計**: SQLite スキーマ完成 (`schema.sql`)
  - 13テーブル（マスタ、貸出、機材、修理、見積・請求履歴）
  - すべての外部キー制約、インデックス実装済み
  
- **バックエンド骨組み**: FastAPI プロジェクト構造完成
  - SQLAlchemy ORM モデル（全テーブル対応）
  - Pydantic バリデーションスキーマ
  - 基本API ルーター（Loans, Equipment, Users, Parties）
  - 開発サーバーで即実行可能

- **バックエンド機能強化** ✨ (2026-04-11 完了)
  - ✅ 全 CRUD エンドポイント実装（PUT/DELETE を全リソースに追加）
  - ✅ Pydantic v2 対応（`.dict()` → `.model_dump()` に統一）
  - ✅ API キー認証（`X-API-Key` ヘッダーベース）
  - ✅ `UserUpdate`, `PartyUpdate` スキーマ追加
  - ✅ `.gitignore` 更新（venv, __pycache__, *.db等を無視）

- **Reservations（仮押さえ）エンドポイント追加** ✨ (2026-04-12 完了)
  - ✅ 5つの CRUD エンドポイント実装
  - ✅ 仮押さえ競合防止ロジック（同一 item_id + 期間重複チェック）
  - ✅ `LoanReservationCreate` に `reserved_by_user_id` を追加
  - ✅ `LoanReservationUpdate` スキーマ追加
  - ✅ DELETE は論理削除（status → 'cancelled'）

- **Loan Actions（アクション履歴）エンドポイント追加** ✨ (2026-04-13 完了)
  - ✅ 3つのエンドポイント実装（POST/GET のみ - 履歴追記のみ）
  - ✅ `action_dt` はサーバー自動生成（UTC ISO 8601）
  - ✅ `LoanActionCreate` スキーマをサーバー生成フィールド対応に修正
  - ✅ 親リソース（Loan）存在確認を実装

- **Loan Extensions（延長申請）エンドポイント追加** ✨ (2026-04-18 完了)
  - ✅ 5つの CRUD エンドポイント実装
  - ✅ `requested_dt` はサーバー自動生成（UTC ISO 8601）
  - ✅ 承認時に `approved_dt` をサーバー自動生成（status == '承認' のみ）
  - ✅ `approved_by_user_id` はリクエストボディから取得
  - ✅ DELETE は論理削除（status → '取消'）

- **Maintenanceエンドポイント追加** ✨ (2026-04-22 完了)
  - ✅ `/api/maintenance/tickets` - 修理/点検チケット CRUD（論理削除: status → '取消'）
  - ✅ `/api/maintenance/blocks` - 修理不可期間 CRUD（物理削除）
  - ✅ `item_id` クエリパラメータで絞り込み可能

- **テストスイート作成** ✨ (2026-04-22 完了)
  - ✅ pytest + httpx + FastAPI TestClient（インメモリ SQLite）
  - ✅ 77テスト全通過（全エンドポイント対象）
  - ✅ CRUD ハッピーパス + 404 / 競合（409）/ 論理削除検証

- **フロントエンド実装** ✨ 完了
  - ✅ React + TypeScript + Vite + TailwindCSS
  - ✅ 主要画面実装（ダッシュボード、貸出管理、機材管理、ユーザー、相手先、メンテナンス、場所管理、レポート）
  - ✅ 貸出申請・延長承認・返却記録を `LoanDetailModal` に統合

- **Docker化** ✨ 完了
  - ✅ `backend/Dockerfile`、`frontend/Dockerfile`
  - ✅ `docker-compose.yml`（backend + frontend + Nginx リバースプロキシ）

### 開発予定 🔜

- 本番環境向けセキュリティ強化（CORS 制限、JWT認可、HTTPS化、レート制限）
- PostgreSQL への移行（本番運用時）

---

## Technical Stack

| 層 | 技術 | バージョン | 役割 |
|----|------|----------|------|
| **API Framework** | FastAPI | 0.104.1 | 非同期Webフレームワーク |
| **ASGI Server** | Uvicorn | 0.24.0 | 開発・本番サーバー |
| **ORM** | SQLAlchemy | 2.0.23 | DB操作（複数DB対応可） |
| **Validation** | Pydantic | 2.5.0 | リクエスト・レスポンス検証 |
| **Database** | SQLite | (file-based) | 開発用（本番移行可） |

**フロントエンド予定**: React + TypeScript + Vite + TailwindCSS

---

## Database Design

### テーブル一覧（13個）

#### マスタ系
- `equipment_type` - 機材種類
- `status_equipment` - 機材状態
- `status_request` - 貸出依頼ステータス
- `billing_status_master` - 見積/請求ステータス

#### 基本情報
- `party` - 相手先（個人/組織）
- `address_location` - 場所
- `user` - 社内ユーザ

#### 機材・貸出
- `equipment_item` - 機材個体
- `loan` - 貸出案件ヘッダ
- `loan_reservation` - 仮押さえ/割当
- `loan_action` - アクション履歴
- `loan_extension` - 延長申請

#### 修理・メンテ・履歴
- `maintenance_ticket` - 修理/点検
- `loan_billing_status_history` - 見積/請求履歴

**詳細**: `schema.sql` / `貸出システムDB案.md`

---

## Project Structure

```
rental-kun/
├── schema.sql                      # SQLite スキーマ定義
├── CLAUDE.md                       # このファイル
├── PROJECT_SETUP.md                # 開発ガイド
├── 貸出システムDB案.md              # DB設計書（Japanese）
│
└── backend/                        # FastAPI アプリケーション
    ├── main.py                     # エントリーポイント
    ├── config.py                   # 設定管理
    ├── database.py                 # DB接続管理
    ├── models.py                   # SQLAlchemy モデル（全13テーブル）
    ├── schemas.py                  # Pydantic スキーマ
    ├── auth.py                     # API キー認証（X-API-Key）
    ├── requirements.txt            # 依存パッケージ
    ├── .env.example                # 環境変数テンプレート
    ├── rental_kun.db               # SQLite データベース（自動生成）
    ├── README.md                   # バックエンド詳細ドキュメント
    │
    ├── app/
    │   ├── __init__.py
    │   └── routers/
    │       ├── loans.py            # 貸出API（CRUD + PUT/DELETE）
    │       ├── equipment.py        # 機材API（CRUD + PUT/DELETE）
    │       ├── users.py            # ユーザAPI（CRUD + PUT/DELETE）
    │       ├── parties.py          # 相手先API（CRUD + PUT/DELETE）
    │       ├── reservations.py     # 仮押さえAPI（競合防止付き）
    │       ├── loan_actions.py     # アクション履歴API（追記のみ）
    │       ├── loan_extensions.py  # 延長申請API（承認ワークフロー付き）
    │       └── maintenance.py      # メンテナンスAPI（チケット・ブロック期間）
    │
    └── tests/                      # テスト（予定）
```

---

## Key Design Decisions

### 1. SQLite を開発用DBとする理由

✅ **利点**
- セットアップが簡単（ファイルベース）
- 読み込みが高速
- トランザクション完全サポート

⚠️ **制限**
- 同時書き込みは1プロセスのみ（ロック）
- FastAPI の非同期ワーカー設定（4～8）で5～50人程度なら問題なし
- 本番環境移行時は PostgreSQL へ容易に移行可能（スキーマ互換）

### 2. 仮押さえ競合防止 → アプリケーション層

SQLite はテーブルレベルの複雑な制約が難しいため、FastAPI エンドポイント側で期間重複チェックを実装予定。

**チェック内容**:
- 同一 `item_id` の既存予約を確認
- 期間重複の有無判定
- トランザクション内で登録

### 3. 日時形式 → ISO 8601 テキスト

SQLite の TEXT 型で ISO 8601 形式（`2026-04-09T14:30:00`）で統一。
- 可読性 ✅
- SQLでのソート・比較 ✅
- JSONシリアライズ ✅

### 4. 承認・延長は別テーブル管理

- `loan_action` - 全アクション履歴（申請・承認・却下・受渡・返却等）
- `loan_extension` - 延長申請専用（別プロセス）

監査ログと柔軟な状態管理を両立。

---

## Development Workflow

### 1. バックエンド開発

**現在地**: CRUD エンドポイント完成 + API キー認証実装済み

#### セットアップ・起動方法

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

**アクセス**:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- Health check: http://localhost:8000/health

#### API キー認証（オプション）

`.env` ファイルに設定：
```bash
API_KEY=your-secret-key-here
```

認証が必要な場合、リクエストに以下を追加：
```bash
curl -H "X-API-Key: your-secret-key-here" http://localhost:8000/api/users
```

API_KEY が未設定の場合、認証はスキップされます（開発便宜用）

#### 実装済み CRUD エンドポイント一覧

| リソース | GET | GET/{id} | POST | PUT | DELETE | 備考 |
|---------|-----|----------|------|-----|--------|------|
| `/loans` | ✅ | ✅ | ✅ | ✅ | ✅ | 貸出案件 |
| `/equipment/items` | ✅ | ✅ | ✅ | ✅ | ✅ | 機材個体 |
| `/users` | ✅ | ✅ | ✅ | ✅ | ✅ | ユーザ |
| `/parties` | ✅ | ✅ | ✅ | ✅ | ✅ | 相手先 |
| `/loans/{loan_id}/reservations` | ✅ | ✅ | ✅ | ✅ | ✅ | 仮押さえ（競合防止） |
| `/loans/{loan_id}/actions` | ✅ | ✅ | ✅ | - | - | アクション履歴（追記のみ） |
| `/loans/{loan_id}/extensions` | ✅ | ✅ | ✅ | ✅ | ✅ | 延長申請（承認ワークフロー付き） |
| `/maintenance/tickets` | ✅ | ✅ | ✅ | ✅ | ✅ | 修理/点検チケット（論理削除） |
| `/maintenance/blocks` | ✅ | ✅ | ✅ | ✅ | ✅ | 修理不可期間（物理削除） |

#### Reservations（仮押さえ）エンドポイントの特徴

- **競合防止ロジック**: 同一 item_id で provisional/confirmed、かつ期間が重複する予約を検出
- **409 Conflict エラー**: `"Item already reserved for this period"`
- **論理削除**: DELETE は status を 'cancelled' に変更（監査ログ保持）
- **自動フィールド**: `reserved_dt` はサーバー側で UTC ISO 8601 形式で自動生成

#### Loan Actions（アクション履歴）エンドポイントの特徴

- **追記のみ**: POST（記録）と GET（参照）のみ、更新・削除不可
- **履歴保全**: 監査ログの信頼性を確保
- **自動日時生成**: `action_dt` はサーバー側で UTC ISO 8601 形式で自動生成
- **スコープ保護**: Loan が存在しない場合は 404 を返す

### 2. フロントエンド開発

**現在地**: 実装済み（React + TypeScript + Vite + TailwindCSS）

```bash
cd frontend
npm install
npm run dev
```

**主な画面**:
- ✅ ダッシュボード（`pages/Dashboard.tsx`）
- ✅ 貸出申請フォーム（`components/loans/LoanForm.tsx`、`pages/Loans.tsx`）
- ✅ 機材検索・予約状況（`pages/Equipment.tsx` + 貸出詳細内の仮押さえ管理）
- ✅ 承認管理画面（`components/loans/LoanDetailModal.tsx` 内の延長承認・アクション履歴）
- ✅ 返却管理（`components/loans/LoanDetailModal.tsx` 内のアクション記録「返却」）
- ✅ レポート（`pages/Reports.tsx`）

---

## Conventions & Guidelines

### Python コード
- **スタイル**: PEP 8 準拠
- **型アノテーション**: 全関数に付与
- **命名**: snake_case（関数・変数）、PascalCase（クラス）
- **ドキュメント**: 複雑ロジックのみコメント（コード自体が自説明的に）
- **Pydantic v2**: `.dict()` は非推奨、`.model_dump()` を使用

### API レスポンス
- **成功**: `200 OK` または `201 Created`
- **エラー**: `400 Bad Request`, `404 Not Found`, `401 Unauthorized`, `500 Internal Server Error`
- **フォーマット**: 常に JSON
- **認証**: `X-API-Key` ヘッダーで API キー認証（オプション）

### 環境管理
- **バージョン管理**: `venv/`, `__pycache__/`, `*.db`, `.env` は .gitignore で除外
- **環境変数**: `.env.example` をテンプレートとして使用

### ブランチ戦略
- `main` - 本番デプロイ
- `develop` - 開発版統合ブランチ
- `feature/*` - 機能ブランチ

---

## Deployment Notes

### 本番環境へのステップ

1. **DB移行** (SQLite → PostgreSQL)
   - スキーマ移行: `schema.sql` を PostgreSQL に適応
   - SQLAlchemy の `database_url` を変更するだけで動作

2. **Docker化**
   - Dockerfile、docker-compose.yml を作成
   - Nginx リバースプロキシ設定
   - 環境分離（開発・ステージング・本番）

3. **セキュリティ**
   - CORS 設定を本番用に制限（現在は `*` で全許可）
   - API キー認証を本番運用形式に拡張（現在は簡易版）
   - JWT トークン認可の追加検討
   - HTTPS 化
   - レート制限の実装

---

## Git管理

### .gitignore に含まれるもの
- `venv/`, `*/venv/` - Python 仮想環境
- `__pycache__/`, `*.py[cod]` - Python キャッシュ
- `*.db`, `*.sqlite` - ローカルデータベース
- `.env` - 環境変数（秘密情報を含む）
- `.vscode/`, `.idea/` - IDE設定
- `.pytest_cache/`, `*.egg-info/` - テスト・ビルドキャッシュ

### コミット対象
- `*.py` - Pythonソースコード
- `requirements.txt` - 依存パッケージ仕様
- `.env.example` - 環境変数テンプレート
- `schema.sql` - DB スキーマ定義
- ドキュメント・設定ファイル

---

## Questions or Issues?

参考資料:
- `backend/README.md` - バックエンド詳細
- `PROJECT_SETUP.md` - セットアップガイド
- `schema.sql` - DB スキーマ（コメント付き）
- `貸出システムDB案.md` - DB設計書（Japanese）

---

**Last Updated**: 2026-05-15  
**Status**: 🚀 フロントエンド主要画面・Docker化完成（本番環境向けセキュリティ強化が次のステップ）
