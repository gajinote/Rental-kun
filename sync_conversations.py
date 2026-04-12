#!/usr/bin/env python3
"""
プロジェクト配下の会話MDファイルを SQLite に同期するスクリプト

.claude/conversations/*.md ファイルを解析して、
~/database/CLAUDE_history.db に保存する。
"""

import os
import sqlite3
import glob
import re
from pathlib import Path


DB_PATH = os.path.expanduser("~/database/CLAUDE_history.db")
# このスクリプトを実行する場所のプロジェクト配下
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CONVERSATIONS_DIR = os.path.join(SCRIPT_DIR, ".claude", "conversations")


def init_db():
    """SQLiteスキーマを初期化"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # conversations テーブル
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS conversations (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            filename   TEXT UNIQUE NOT NULL,
            date       TEXT NOT NULL,
            title      TEXT NOT NULL,
            summary    TEXT,
            file_mtime REAL NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """)

    # messages テーブル
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
            turn_index      INTEGER NOT NULL,
            role            TEXT NOT NULL,
            text            TEXT NOT NULL,
            created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """)

    conn.commit()
    conn.close()


def extract_date_and_title(filename):
    """
    ファイル名から date と title を抽出
    形式: YYYY-MM-DD_<title>.md
    """
    name_without_ext = filename.rsplit('.md', 1)[0]
    if '_' not in name_without_ext:
        return None, filename

    parts = name_without_ext.split('_', 1)
    date_str = parts[0]
    title = parts[1] if len(parts) > 1 else ''

    # YYYY-MM-DD 形式チェック
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', date_str):
        return None, filename

    return date_str, title


def extract_section(content, start_marker, end_marker=None):
    """
    MDコンテンツからセクションを抽出

    start_marker から end_marker (あれば) までを返す。
    end_marker がなければ最後まで。
    """
    if start_marker not in content:
        return ""

    start_idx = content.find(start_marker) + len(start_marker)

    if end_marker and end_marker in content[start_idx:]:
        end_idx = start_idx + content[start_idx:].find(end_marker)
        return content[start_idx:end_idx].strip()
    else:
        return content[start_idx:].strip()


def parse_messages(history_text):
    """
    会話履歴を User / Claude に分割して返す

    Returns:
        List[Tuple[int, str, str]]: (turn_index, role, text_with_prefix)
    """
    messages = []
    turn_index = 0

    # H3 レベルの見出しで分割
    pattern = r'^### (User|Claude)\s*$'
    lines = history_text.split('\n')

    current_role = None
    current_text = []

    for line in lines:
        match = re.match(pattern, line)
        if match:
            # 前のブロックを保存
            if current_role is not None and current_text:
                text_content = '\n'.join(current_text).strip()
                prefix = "クエリ: " if current_role == "User" else "文章: "
                messages.append((
                    turn_index,
                    current_role.lower(),
                    prefix + text_content
                ))
                turn_index += 1

            # 新しいロールを開始
            current_role = match.group(1)
            current_text = []
        else:
            if current_role is not None:
                current_text.append(line)

    # 最後のブロックを保存
    if current_role is not None and current_text:
        text_content = '\n'.join(current_text).strip()
        prefix = "クエリ: " if current_role == "User" else "文章: "
        messages.append((
            turn_index,
            current_role.lower(),
            prefix + text_content
        ))

    return messages


def sync_file(file_path):
    """
    1つのMDファイルをDB に同期

    Returns:
        bool: 同期されたかどうか
    """
    filename = os.path.basename(file_path)
    file_mtime = os.path.getmtime(file_path)

    # ファイル名から日付とタイトルを抽出
    date_str, title = extract_date_and_title(filename)
    if date_str is None:
        print(f"⚠️  ファイル名の形式が不正: {filename}")
        return False

    # ファイルを読み込む
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
    except Exception as e:
        print(f"❌ ファイル読み込みエラー {filename}: {e}")
        return False

    # セクションを抽出
    summary = extract_section(content, "## まとめ", "## 会話履歴")
    history_text = extract_section(content, "## 会話履歴")
    messages = parse_messages(history_text)

    # DB接続
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    try:
        # conversations レコードをチェック
        cursor.execute(
            "SELECT id, file_mtime FROM conversations WHERE filename = ?",
            (filename,)
        )
        result = cursor.fetchone()

        if result is None:
            # 新規登録
            cursor.execute("""
                INSERT INTO conversations
                (filename, date, title, summary, file_mtime)
                VALUES (?, ?, ?, ?, ?)
            """, (filename, date_str, title, summary, file_mtime))
            conversation_id = cursor.lastrowid
            print(f"✅ 新規登録: {filename}")
        else:
            conversation_id, stored_mtime = result

            # mtimeが変わっていなければスキップ
            if stored_mtime == file_mtime:
                print(f"⏭️  スキップ（更新なし）: {filename}")
                conn.close()
                return False

            # UPDATE
            cursor.execute("""
                UPDATE conversations
                SET summary = ?, file_mtime = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (summary, file_mtime, conversation_id))

            # 既存メッセージを削除（再登録）
            cursor.execute(
                "DELETE FROM messages WHERE conversation_id = ?",
                (conversation_id,)
            )
            print(f"🔄 更新: {filename}")

        # messages レコードを挿入
        for turn_idx, role, text in messages:
            cursor.execute("""
                INSERT INTO messages
                (conversation_id, turn_index, role, text)
                VALUES (?, ?, ?, ?)
            """, (conversation_id, turn_idx, role, text))

        conn.commit()
        print(f"   → {len(messages)} 件の発言を保存")
        return True

    except Exception as e:
        conn.rollback()
        print(f"❌ DB操作エラー {filename}: {e}")
        return False
    finally:
        conn.close()


def main():
    """メイン処理: 全ファイルを同期"""
    # DB初期化
    init_db()
    print(f"📁 DB: {DB_PATH}")

    # conversations ディレクトリを取得
    if not os.path.isdir(CONVERSATIONS_DIR):
        print(f"⚠️  ディレクトリなし: {CONVERSATIONS_DIR}")
        return

    # MDファイルを列挙
    md_files = sorted(glob.glob(os.path.join(CONVERSATIONS_DIR, "*.md")))

    if not md_files:
        print(f"⚠️  MDファイルなし: {CONVERSATIONS_DIR}")
        return

    print(f"📂 {len(md_files)} 件のファイルを処理中...\n")

    synced_count = 0
    for file_path in md_files:
        if sync_file(file_path):
            synced_count += 1

    print(f"\n✨ 完了: {synced_count} ファイル同期")


if __name__ == "__main__":
    main()
