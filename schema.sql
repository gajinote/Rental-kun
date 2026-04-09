-- SQLite Schema for Equipment Rental System (rental-kun)
-- 備品貸し出しシステムのテーブル定義

-- ============================================================================
-- PRAGMA: SQLiteの動作設定
-- ============================================================================
PRAGMA foreign_keys = ON;
-- 外部キー制約を有効化（デフォルトでは無効）

-- ============================================================================
-- マスタ系テーブル
-- ============================================================================

-- 機材種類
CREATE TABLE IF NOT EXISTS equipment_type (
    type_id INTEGER PRIMARY KEY AUTOINCREMENT,
    type_name TEXT NOT NULL,
    maker TEXT,
    model TEXT,
    spec TEXT
);

-- 機材状態ステータス
CREATE TABLE IF NOT EXISTS status_equipment (
    equipment_status_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (name IN ('利用可', '貸出中', '故障', '修理中', '点検中', '廃棄')),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
);

-- 貸出依頼ステータス
CREATE TABLE IF NOT EXISTS status_request (
    request_status_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (name IN ('申請中', '仮押さえ中', '承認済', '貸出中', '返却済', '却下', '取消')),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
);

-- 見積/請求ステータス
CREATE TABLE IF NOT EXISTS billing_status_master (
    billing_status_id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
);

-- ============================================================================
-- 基本情報（外部対応）
-- ============================================================================

-- 相手先：個人/組織
CREATE TABLE IF NOT EXISTS party (
    party_id INTEGER PRIMARY KEY AUTOINCREMENT,
    party_type TEXT NOT NULL CHECK (party_type IN ('person', 'org')),
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    note TEXT
);

-- 場所：社内/社外/配送先
CREATE TABLE IF NOT EXISTS address_location (
    location_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    kind TEXT,
    address TEXT,
    note TEXT
);

-- 社内ユーザ/窓口担当
CREATE TABLE IF NOT EXISTS user (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    display_name TEXT NOT NULL,
    dept TEXT,
    email TEXT,
    role TEXT NOT NULL DEFAULT 'general',
    party_id INTEGER,
    FOREIGN KEY (party_id) REFERENCES party(party_id)
);

-- ============================================================================
-- 機材管理
-- ============================================================================

-- 機材個体
CREATE TABLE IF NOT EXISTS equipment_item (
    item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    type_id INTEGER NOT NULL,
    asset_no TEXT,
    serial_no TEXT,
    home_location_id INTEGER,
    equipment_status_id INTEGER NOT NULL,
    note TEXT,
    FOREIGN KEY (type_id) REFERENCES equipment_type(type_id),
    FOREIGN KEY (home_location_id) REFERENCES address_location(location_id),
    FOREIGN KEY (equipment_status_id) REFERENCES status_equipment(equipment_status_id)
);

-- ============================================================================
-- 貸出管理（予約〜返却）
-- ============================================================================

-- 貸出案件ヘッダ
CREATE TABLE IF NOT EXISTS loan (
    loan_id INTEGER PRIMARY KEY AUTOINCREMENT,
    requester_user_id INTEGER NOT NULL,
    borrower_party_id INTEGER NOT NULL,
    contact_party_id INTEGER,
    purpose TEXT,
    start_dt TEXT NOT NULL,
    end_dt TEXT NOT NULL,
    pickup_location_id INTEGER,
    return_location_id INTEGER,
    request_status_id INTEGER NOT NULL,
    approver_user_id INTEGER,
    approved_dt TEXT,
    note TEXT,
    estimate_external_id TEXT,
    estimate_billing_status_id INTEGER,
    invoice_external_id TEXT,
    invoice_billing_status_id INTEGER,
    billing_note TEXT,
    billing_updated_by_user_id INTEGER,
    billing_updated_dt TEXT,
    FOREIGN KEY (requester_user_id) REFERENCES user(user_id),
    FOREIGN KEY (borrower_party_id) REFERENCES party(party_id),
    FOREIGN KEY (contact_party_id) REFERENCES party(party_id),
    FOREIGN KEY (pickup_location_id) REFERENCES address_location(location_id),
    FOREIGN KEY (return_location_id) REFERENCES address_location(location_id),
    FOREIGN KEY (request_status_id) REFERENCES status_request(request_status_id),
    FOREIGN KEY (approver_user_id) REFERENCES user(user_id),
    FOREIGN KEY (estimate_billing_status_id) REFERENCES billing_status_master(billing_status_id),
    FOREIGN KEY (invoice_billing_status_id) REFERENCES billing_status_master(billing_status_id),
    FOREIGN KEY (billing_updated_by_user_id) REFERENCES user(user_id)
);

-- 仮押さえ/確定：個体割当
CREATE TABLE IF NOT EXISTS loan_reservation (
    reservation_id INTEGER PRIMARY KEY AUTOINCREMENT,
    loan_id INTEGER NOT NULL,
    item_id INTEGER NOT NULL,
    reserve_status TEXT NOT NULL CHECK (reserve_status IN ('provisional', 'confirmed', 'cancelled')),
    reserved_dt TEXT NOT NULL,
    reserved_by_user_id INTEGER NOT NULL,
    FOREIGN KEY (loan_id) REFERENCES loan(loan_id),
    FOREIGN KEY (item_id) REFERENCES equipment_item(item_id),
    FOREIGN KEY (reserved_by_user_id) REFERENCES user(user_id)
);

-- 申請・承認・受渡・返却などの履歴
CREATE TABLE IF NOT EXISTS loan_action (
    action_id INTEGER PRIMARY KEY AUTOINCREMENT,
    loan_id INTEGER NOT NULL,
    action_type TEXT NOT NULL,
    action_dt TEXT NOT NULL,
    actor_user_id INTEGER NOT NULL,
    note TEXT,
    FOREIGN KEY (loan_id) REFERENCES loan(loan_id),
    FOREIGN KEY (actor_user_id) REFERENCES user(user_id)
);

-- 延長申請：別管理
CREATE TABLE IF NOT EXISTS loan_extension (
    extension_id INTEGER PRIMARY KEY AUTOINCREMENT,
    loan_id INTEGER NOT NULL,
    requested_end_dt TEXT NOT NULL,
    reason TEXT,
    status TEXT NOT NULL CHECK (status IN ('申請中', '承認', '却下')),
    requested_by_user_id INTEGER NOT NULL,
    requested_dt TEXT NOT NULL,
    approved_by_user_id INTEGER,
    approved_dt TEXT,
    FOREIGN KEY (loan_id) REFERENCES loan(loan_id),
    FOREIGN KEY (requested_by_user_id) REFERENCES user(user_id),
    FOREIGN KEY (approved_by_user_id) REFERENCES user(user_id)
);

-- ============================================================================
-- 修理・メンテナンス
-- ============================================================================

-- 修理/点検チケット
CREATE TABLE IF NOT EXISTS maintenance_ticket (
    ticket_id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    ticket_type TEXT NOT NULL,
    status TEXT NOT NULL,
    description TEXT,
    opened_by_user_id INTEGER,
    start_dt TEXT,
    end_dt TEXT,
    result_note TEXT,
    FOREIGN KEY (item_id) REFERENCES equipment_item(item_id),
    FOREIGN KEY (opened_by_user_id) REFERENCES user(user_id)
);

-- 修理不可期間（オプション）
CREATE TABLE IF NOT EXISTS maintenance_block (
    block_id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    start_dt TEXT NOT NULL,
    end_dt TEXT NOT NULL,
    reason TEXT,
    FOREIGN KEY (item_id) REFERENCES equipment_item(item_id)
);

-- ============================================================================
-- 見積/請求ステータス履歴
-- ============================================================================

-- 見積/請求ステータスの変更履歴（手入力を追跡するため推奨）
CREATE TABLE IF NOT EXISTS loan_billing_status_history (
    history_id INTEGER PRIMARY KEY AUTOINCREMENT,
    loan_id INTEGER NOT NULL,
    target TEXT NOT NULL CHECK (target IN ('estimate', 'invoice')),
    old_billing_status_id INTEGER,
    new_billing_status_id INTEGER,
    changed_by_user_id INTEGER NOT NULL,
    changed_dt TEXT NOT NULL,
    note TEXT,
    FOREIGN KEY (loan_id) REFERENCES loan(loan_id),
    FOREIGN KEY (old_billing_status_id) REFERENCES billing_status_master(billing_status_id),
    FOREIGN KEY (new_billing_status_id) REFERENCES billing_status_master(billing_status_id),
    FOREIGN KEY (changed_by_user_id) REFERENCES user(user_id)
);

-- ============================================================================
-- インデックス
-- ============================================================================

-- 貸出管理の検索高速化
CREATE INDEX IF NOT EXISTS idx_loan_borrower ON loan(borrower_party_id);
CREATE INDEX IF NOT EXISTS idx_loan_requester ON loan(requester_user_id);
CREATE INDEX IF NOT EXISTS idx_loan_status ON loan(request_status_id);
CREATE INDEX IF NOT EXISTS idx_loan_date_range ON loan(start_dt, end_dt);

-- 仮押さえの期間検索用（アプリケーション層での競合防止に使用）
CREATE INDEX IF NOT EXISTS idx_loan_reservation_item ON loan_reservation(item_id);
CREATE INDEX IF NOT EXISTS idx_loan_reservation_loan ON loan_reservation(loan_id);

-- 機材状態の検索
CREATE INDEX IF NOT EXISTS idx_equipment_item_status ON equipment_item(equipment_status_id);
CREATE INDEX IF NOT EXISTS idx_equipment_item_home_location ON equipment_item(home_location_id);

-- メンテナンスの期間検索
CREATE INDEX IF NOT EXISTS idx_maintenance_block ON maintenance_block(item_id, start_dt, end_dt);

-- ============================================================================
-- 注記：仮押さえ競合防止について
-- ============================================================================
--
-- SQLiteではテーブルレベルの複雑な制約が難しいため、以下の戦略を推奨：
--
-- 【アプリケーション層での実装】
-- 1. 新規仮押さえ登録時：
--    - 対象item_idについて、既に登録済みの仮押さえ/確定予約を確認
--    - 期間重複チェック：
--      SELECT * FROM loan_reservation
--      WHERE item_id = ?
--      AND reserve_status IN ('provisional', 'confirmed')
--      AND (
--        (loan_id IN (SELECT loan_id FROM loan WHERE start_dt < ? AND end_dt > ?))
--        OR (loan_id IN (SELECT loan_id FROM loan WHERE start_dt < ? AND end_dt > ?))
--      )
--      - 重複があれば登録を拒否
--
-- 2. トランザクション管理：
--    - BEGIN TRANSACTION → チェック → 登録 → COMMIT
--    - 実装言語のORMやドライバが提供するロック機能を活用
--
-- 3. UI層：
--    - 仮押さえ時点で「この個体は利用不可」と表示
--    - キャンセル時に自動的に他の予約を復活させる仕組み
--
-- 【デリケートな部分】
-- - 複数ユーザーが同時に同じ個体を仮押さえしようとする場合
--   → トランザクション分離レベル（READ COMMITTED等）で対応
-- - 承認前の予約をどのくらい保持するか
--   → ポリシーを定める（例：72時間後に自動キャンセル）
--
-- ============================================================================
