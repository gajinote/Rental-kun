# PLAN: 予約状況画面（1週 / 2週 / 1ヶ月 切替ガントチャート）

## 背景・目的
現状、予約（仮押さえ）は貸出詳細モーダル（`LoanDetailModal.tsx`）の中で、貸出1件ずつしか確認できない。機材をまたいだ空き状況を見る手段がない。

そこで、機材ごとの予約とメンテナンス不可期間を横棒で並べるガントチャート画面を新設する。表示期間は 1週（7日）/ 2週（14日）/ 1ヶ月（30日）で切り替えられるようにする。

## 決定事項
- サイドバーに新規ページ「予約状況」（`/reservations`）を追加する。
- 表示はガントチャート形式（行 = 機材、列 = 日付）とする。
- 「1ヶ月」は起点日から30日間とする。
- 前へ / 次へは**全モード共通で7日（1週）送り**とし、「今日」ボタンで今週の月曜に戻る。

### 前提
予約の期間は `loan_reservation` ではなく、親 `loan` の `start_dt` / `end_dt` で決まる。貸出をまたいで予約を取得する API は現状ない。

---

## 1. バックエンド

### 1-1. 期間指定の予約一覧API（新規）
`GET /api/reservations?from=YYYY-MM-DD&to=YYYY-MM-DD&include_cancelled=false`

- 実装場所: `backend/app/routers/reservations.py` に `overview_router = APIRouter()` を追加し、`list_reservations_in_range` を実装する。
- `LoanReservation` と `Loan` を JOIN する。
- 重なり判定は `Loan.start_dt < to` かつ `Loan.end_dt > from` とし、既存の競合チェックと同じロジックを使う。
- `from` / `to` は `date` 型で受け取る（形式の検証は FastAPI に任せる）。比較時は `YYYY-MM-DDT00:00:00` に正規化し、TEXT として保存された ISO 8601 と文字列比較する。
  - `to` は排他的に扱う。たとえば `to=2026-05-08` の場合、5/8 0:00 以降に開始する貸出は含めない。
- 既定では `reserve_status in ('provisional', 'confirmed')` に絞る。`include_cancelled=true` のときは `cancelled` も含める。
- `from` / `to` は必須。`from >= to` の場合は 400 を返す。
- 結果は `Loan.start_dt` 昇順で返す。

### 1-2. レスポンススキーマ
`backend/schemas.py` に `ReservationTimelineResponse` を追加する。

| フィールド | 型 |
|---|---|
| reservation_id | int |
| loan_id | int |
| item_id | int |
| reserve_status | str |
| start_dt | str（Loan 由来） |
| end_dt | str（Loan 由来） |
| purpose | Optional[str] |
| borrower_party_id | int |
| request_status_id | int |

### 1-3. ルーター登録
`backend/main.py` で `overview_router` を次の設定で登録する。既存のルーター登録と同じ書き方にする。
- `prefix="/api/reservations"`
- `tags=["Reservations"]`
- `dependencies=[Depends(verify_api_key)]`

### 1-4. メンテナンス不可期間の期間絞り込み
- `GET /api/maintenance/blocks`（`backend/app/routers/maintenance.py` の `list_blocks`）に、任意クエリ `from` / `to` を追加する。重なり判定は 1-1 と同じ。
- 未指定なら従来どおり動作するため、後方互換を保てる。

---

## 2. フロントエンド

### 2-1. API・型
- `frontend/src/types/index.ts`: `ReservationTimeline` 型を追加する。
- `frontend/src/api/loans.ts`: `reservationsApi.getRange(from, to)` を追加する。
- `frontend/src/api/maintenance.ts`: `blocksApi.getAll` に任意の `{ from, to }` を指定できるようにする。

### 2-2. 日付ユーティリティ（新規 `frontend/src/utils/date.ts`）
- 次の関数を用意する: `startOfWeek(date)`（月曜始まり）、`addDays(date, n)`、`toYmd(date)`、`dayDiff(a, b)`
- 日付はすべてローカル時刻で扱う。`toISOString()` は UTC 基準のため、日付がずれるので使わない。

### 2-3. ページ（新規 `frontend/src/pages/Reservations.tsx`）
- **状態**
  - `viewMode`: `'week' | '2weeks' | 'month'`（それぞれ 7 / 14 / 30 日）
  - `startDate`: 初期値は今週の月曜
- **ツールバー**
  - `◀ 前週` / `今日` / `次週 ▶`（どのモードでも ±7日）
  - 期間ラベル（例: `2026/10/12 〜 2026/10/18`）
  - ビュー切替ボタン（1週 / 2週 / 1ヶ月）。スタイルは `Equipment.tsx` のタブを踏襲する。
- **フィルタ**
  - 機材種類のセレクトとキーワード入力（資産番号・シリアル）。
  - `Equipment.tsx` のフィルタ実装を流用する。
- **データ取得**
  - `startDate` / `viewMode` が変わるたびに `reservationsApi.getRange` と `blocksApi.getAll({ from, to })` を取得する。
  - 機材・機材種類は初回のみ取得する（`equipmentApi.getAll()` / `equipmentTypesApi.getAll()`）。

### 2-4. ガントチャート（新規 `frontend/src/components/reservations/ReservationGantt.tsx`）
- **レイアウト**
  - CSS Grid で組む。左に機材名列を `sticky` で固定し、右に `repeat(days, minmax(cellW, 1fr))` で日付列を並べる。
  - 1ヶ月表示ではセル幅を狭め、横スクロールできるようにする。
- **ヘッダー**
  - 日付と曜日を表示する。
  - 土日は背景をグレーにし、今日の列はハイライトする。
- **バー**
  - 期間を表示範囲でクリップし、`grid-column: start / span n` で配置する。
  - 色分け: 確定 = 青、仮押さえ = 淡い青の破線枠、メンテ不可 = グレーの斜線。
  - 同じ行でバーが重なる場合は、縦に段を分ける（レーン割当）。
- **操作**
  - バーの `title` に貸出番号・目的・期間・ステータスを表示する。
  - 予約バーをクリックすると `LoanDetailModal` を開く。開き方は `Loans.tsx` を流用する。
- **その他**
  - 凡例を表示する。
  - 予約が0件のときは空状態を表示する。

### 2-5. ルーティング・ナビゲーション
- `frontend/src/App.tsx`: `<Route path="reservations" element={<Reservations />} />` を追加する。
- `frontend/src/components/layout/Sidebar.tsx`: 「貸出管理」の直後に `{ to: '/reservations', label: '予約状況' }` を追加する。

---

## 3. テスト・ドキュメント
- 新規 `backend/tests/test_reservation_timeline.py` を作成する。既存の `prereqs` / `sample_loan` フィクスチャを使う。テストする内容は次のとおり。
  - 範囲内の予約を取得できる。
  - 範囲外の予約は除外される。
  - 境界: 終了が `from` ちょうど、または開始が `to` ちょうどの予約は除外される。
  - キャンセル済みは既定で除外され、`include_cancelled=true` で含まれる。
  - `from >= to` は 400 を返す。
  - `/api/maintenance/blocks` の `from` / `to` で絞り込める。
- `CLAUDE.md`: エンドポイント表と主な画面の一覧に、予約状況を追記する。

---

## 4. 確認方法
1. `cd backend && pytest` を実行し、既存の77件と新規テストがすべて通ることを確認する。
2. アプリを起動し（`docker compose up`、または backend で `python main.py` と frontend で `npm run dev`）、`/reservations` を開いて次を確認する。
   - 1週 / 2週 / 1ヶ月の切替で、列数が 7 / 14 / 30 になる。
   - 前週・次週で7日ずつ移動し、「今日」で今週に戻る。
   - 表示範囲をまたぐ予約が、端で切れた状態で表示される。
   - メンテナンス不可期間が表示される。
   - バーをクリックすると貸出詳細が開く。
3. `npm run build` と `npm run lint` が通ることを確認する。

---

## 5. 進捗チェックリスト
- [ ] 1-1 / 1-2 / 1-3 予約一覧API・スキーマ・ルーター登録
- [ ] 1-4 blocks の期間絞り込み
- [ ] 3 バックエンドテスト
- [ ] 2-1 フロントエンド API・型
- [ ] 2-2 日付ユーティリティ
- [ ] 2-3 / 2-4 ページ・ガントチャート
- [ ] 2-5 ルーティング・サイドバー
- [ ] 4 動作確認（pytest / build / lint / ブラウザ）
- [ ] 3 CLAUDE.md 更新
