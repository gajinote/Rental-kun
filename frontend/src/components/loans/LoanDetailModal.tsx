import { useEffect, useState, useMemo } from 'react'
import { loansApi, reservationsApi, actionsApi, extensionsApi } from '../../api/loans'
import { equipmentApi, equipmentTypesApi } from '../../api/equipment'
import type {
  Loan, LoanUpdate, LoanReservation, LoanAction, LoanExtension,
  LoanExtensionCreate, EquipmentItem, EquipmentType, User, Party,
} from '../../types'
import { REQUEST_STATUS } from '../../types/constants'
import Modal from '../ui/Modal'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import FormField from '../ui/FormField'

type Tab = 'info' | 'reservations' | 'actions' | 'extensions'

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
const inlineInputClass = 'rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

const ACTION_TYPES = ['申請', '承認', '却下', '受渡', '返却', 'コメント', 'その他']

// ── 基本情報タブ ──────────────────────────────────────────────────────────────

function InfoTab({ loan, users, parties, onUpdate }: {
  loan: Loan
  users: User[]
  parties: Party[]
  onUpdate: (updated: Loan) => void
}) {
  const [form, setForm] = useState({
    request_status_id: loan.request_status_id,
    purpose: loan.purpose ?? '',
    start_dt: loan.start_dt.slice(0, 10),
    end_dt: loan.end_dt.slice(0, 10),
    note: loan.note ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const requester = users.find(u => u.user_id === loan.requester_user_id)
  const borrower = parties.find(p => p.party_id === loan.borrower_party_id)

  const set = <K extends keyof typeof form>(k: K, v: typeof form[K]) =>
    setForm(prev => ({ ...prev, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.end_dt < form.start_dt) { setError('終了日は開始日以降にしてください'); return }
    setSaving(true); setError(null); setSaved(false)
    try {
      const update: LoanUpdate = {
        request_status_id: form.request_status_id,
        purpose: form.purpose || undefined,
        start_dt: form.start_dt + 'T00:00:00',
        end_dt: form.end_dt + 'T00:00:00',
        note: form.note || undefined,
      }
      const updated = await loansApi.update(loan.loan_id, update)
      onUpdate(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      setError('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4 text-sm">
        <div>
          <p className="text-xs text-gray-400 mb-0.5">貸出ID</p>
          <p className="font-mono font-medium text-gray-700">#{loan.loan_id}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 mb-0.5">申請者</p>
          <p className="text-gray-700">{requester?.display_name ?? `#${loan.requester_user_id}`}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 mb-0.5">借用先</p>
          <p className="text-gray-700">{borrower?.name ?? `#${loan.borrower_party_id}`}</p>
        </div>
      </div>

      <FormField label="ステータス" required>
        <select className={inputClass} value={form.request_status_id}
          onChange={e => set('request_status_id', Number(e.target.value))}>
          {Object.entries(REQUEST_STATUS).map(([id, s]) => (
            <option key={id} value={id}>{s.label}</option>
          ))}
        </select>
      </FormField>

      <FormField label="目的">
        <input type="text" className={inputClass} value={form.purpose}
          onChange={e => set('purpose', e.target.value)} placeholder="例：イベント撮影" />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="開始日" required>
          <input type="date" className={inputClass} value={form.start_dt}
            onChange={e => set('start_dt', e.target.value)} required />
        </FormField>
        <FormField label="終了日" required>
          <input type="date" className={inputClass} value={form.end_dt}
            onChange={e => set('end_dt', e.target.value)} required />
        </FormField>
      </div>

      <FormField label="備考">
        <textarea className={`${inputClass} resize-none`} rows={3} value={form.note}
          onChange={e => set('note', e.target.value)} />
      </FormField>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? '保存中...' : saved ? '保存しました ✓' : '保存'}
        </Button>
      </div>
    </form>
  )
}

// ── 割当機材タブ ──────────────────────────────────────────────────────────────

function ReservationsTab({ loanId, reservations, setReservations, equipmentItems, equipmentTypes, users }: {
  loanId: number
  reservations: LoanReservation[]
  setReservations: React.Dispatch<React.SetStateAction<LoanReservation[]>>
  equipmentItems: EquipmentItem[]
  equipmentTypes: EquipmentType[]
  users: User[]
}) {
  const [form, setForm] = useState({
    item_id: 0,
    reserve_status: 'provisional' as 'provisional' | 'confirmed',
    reserved_by_user_id: users[0]?.user_id ?? 0,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const typeMap = useMemo(() => new Map(equipmentTypes.map(t => [t.type_id, t])), [equipmentTypes])
  const itemMap = useMemo(() => new Map(equipmentItems.map(i => [i.item_id, i])), [equipmentItems])

  const active = reservations.filter(r => r.reserve_status !== 'cancelled')
  const cancelled = reservations.filter(r => r.reserve_status === 'cancelled')

  const statusLabel = (s: string) =>
    s === 'provisional' ? '仮押さえ' : s === 'confirmed' ? '確定' : '取消'
  const statusColor = (s: string): 'yellow' | 'green' | 'gray' =>
    s === 'provisional' ? 'yellow' : s === 'confirmed' ? 'green' : 'gray'

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.item_id) { setError('機材を選択してください'); return }
    setSaving(true); setError(null)
    try {
      const created = await reservationsApi.create(loanId, {
        item_id: form.item_id,
        reserve_status: form.reserve_status,
        reserved_by_user_id: form.reserved_by_user_id,
      })
      setReservations(prev => [...prev, created])
      setForm(prev => ({ ...prev, item_id: 0 }))
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      setError(status === 409 ? '該当機材はこの期間すでに予約済みです' : '追加に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = async (r: LoanReservation) => {
    if (!window.confirm(`機材 #${r.item_id} の予約を取消しますか？`)) return
    await reservationsApi.delete(loanId, r.reservation_id)
    setReservations(prev =>
      prev.map(x => x.reservation_id === r.reservation_id ? { ...x, reserve_status: 'cancelled' } : x)
    )
  }

  return (
    <div className="space-y-4">
      {active.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-8">割当機材がありません</p>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-2 text-left">機材ID</th>
                <th className="px-4 py-2 text-left">資産番号</th>
                <th className="px-4 py-2 text-left">種類</th>
                <th className="px-4 py-2 text-left">ステータス</th>
                <th className="px-4 py-2 text-left">予約日</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {active.map(r => {
                const item = itemMap.get(r.item_id)
                const type = item ? typeMap.get(item.type_id) : undefined
                return (
                  <tr key={r.reservation_id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-mono text-gray-400">#{r.item_id}</td>
                    <td className="px-4 py-2 font-mono text-gray-600">{item?.asset_no ?? '—'}</td>
                    <td className="px-4 py-2 text-gray-600">{type?.type_name ?? '—'}</td>
                    <td className="px-4 py-2">
                      <Badge variant={statusColor(r.reserve_status)}>{statusLabel(r.reserve_status)}</Badge>
                    </td>
                    <td className="px-4 py-2 text-gray-500">{r.reserved_dt.slice(0, 10)}</td>
                    <td className="px-4 py-2">
                      <Button variant="ghost" size="sm" onClick={() => handleCancel(r)}
                        className="text-red-400 hover:text-red-600 hover:bg-red-50">取消</Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-gray-100 pt-4">
        <p className="text-xs font-medium text-gray-500 mb-3">機材を割り当てる</p>
        <form onSubmit={handleAdd} className="flex flex-wrap gap-2 items-center">
          <select className={`${inlineInputClass} flex-1 min-w-[180px]`} value={form.item_id}
            onChange={e => setForm(prev => ({ ...prev, item_id: Number(e.target.value) }))}>
            <option value={0}>機材を選択...</option>
            {equipmentItems.map(i => (
              <option key={i.item_id} value={i.item_id}>
                #{i.item_id}{i.asset_no ? ` (${i.asset_no})` : ''} {typeMap.get(i.type_id)?.type_name ?? ''}
              </option>
            ))}
          </select>
          <select className={inlineInputClass} value={form.reserve_status}
            onChange={e => setForm(prev => ({ ...prev, reserve_status: e.target.value as 'provisional' | 'confirmed' }))}>
            <option value="provisional">仮押さえ</option>
            <option value="confirmed">確定</option>
          </select>
          <select className={inlineInputClass} value={form.reserved_by_user_id}
            onChange={e => setForm(prev => ({ ...prev, reserved_by_user_id: Number(e.target.value) }))}>
            {users.map(u => <option key={u.user_id} value={u.user_id}>{u.display_name}</option>)}
          </select>
          <Button type="submit" disabled={saving || !form.item_id}>追加</Button>
        </form>
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>

      {cancelled.length > 0 && (
        <details className="text-xs text-gray-400">
          <summary className="cursor-pointer select-none">取消済み {cancelled.length}件</summary>
          <div className="mt-2 space-y-1 pl-2">
            {cancelled.map(r => (
              <div key={r.reservation_id} className="flex gap-3">
                <span className="font-mono">#{r.item_id}</span>
                <span>{itemMap.get(r.item_id)?.asset_no ?? '—'}</span>
                <span>{r.reserved_dt.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

// ── アクション履歴タブ ─────────────────────────────────────────────────────────

function ActionsTab({ loanId, actions, setActions, users }: {
  loanId: number
  actions: LoanAction[]
  setActions: React.Dispatch<React.SetStateAction<LoanAction[]>>
  users: User[]
}) {
  const [form, setForm] = useState({
    action_type: ACTION_TYPES[0],
    actor_user_id: users[0]?.user_id ?? 0,
    note: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const userMap = useMemo(() => new Map(users.map(u => [u.user_id, u])), [users])
  const sorted = [...actions].sort((a, b) => b.action_id - a.action_id)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError(null)
    try {
      const created = await actionsApi.create(loanId, {
        action_type: form.action_type,
        actor_user_id: form.actor_user_id,
        note: form.note || undefined,
      })
      setActions(prev => [...prev, created])
      setForm(prev => ({ ...prev, note: '' }))
    } catch {
      setError('記録に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      {sorted.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-8">アクション履歴がありません</p>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-2 text-left">種別</th>
                <th className="px-4 py-2 text-left">実施者</th>
                <th className="px-4 py-2 text-left">日時</th>
                <th className="px-4 py-2 text-left">メモ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map(a => (
                <tr key={a.action_id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 font-medium text-gray-700">{a.action_type}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {userMap.get(a.actor_user_id)?.display_name ?? `#${a.actor_user_id}`}
                  </td>
                  <td className="px-4 py-2 text-gray-500 whitespace-nowrap">
                    {a.action_dt.slice(0, 16).replace('T', ' ')}
                  </td>
                  <td className="px-4 py-2 text-gray-500 max-w-[200px] truncate">
                    {a.note ?? <span className="text-gray-300">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-gray-100 pt-4">
        <p className="text-xs font-medium text-gray-500 mb-3">アクションを記録する</p>
        <form onSubmit={handleAdd} className="space-y-2">
          <div className="flex gap-2">
            <select className={inlineInputClass} value={form.action_type}
              onChange={e => setForm(prev => ({ ...prev, action_type: e.target.value }))}>
              {ACTION_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
            <select className={`${inlineInputClass} flex-1`} value={form.actor_user_id}
              onChange={e => setForm(prev => ({ ...prev, actor_user_id: Number(e.target.value) }))}>
              {users.map(u => <option key={u.user_id} value={u.user_id}>{u.display_name}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <input type="text" className={`${inlineInputClass} flex-1`}
              placeholder="メモ（任意）" value={form.note}
              onChange={e => setForm(prev => ({ ...prev, note: e.target.value }))} />
            <Button type="submit" disabled={saving}>記録</Button>
          </div>
        </form>
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    </div>
  )
}

// ── 延長申請タブ ──────────────────────────────────────────────────────────────

function ExtensionsTab({ loanId, extensions, setExtensions, users }: {
  loanId: number
  extensions: LoanExtension[]
  setExtensions: React.Dispatch<React.SetStateAction<LoanExtension[]>>
  users: User[]
}) {
  const [form, setForm] = useState({
    requested_end_dt: '',
    reason: '',
    requested_by_user_id: users[0]?.user_id ?? 0,
  })
  const [approverUserId, setApproverUserId] = useState(users[0]?.user_id ?? 0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const userMap = useMemo(() => new Map(users.map(u => [u.user_id, u])), [users])
  const sorted = [...extensions].sort((a, b) => b.extension_id - a.extension_id)
  const hasPending = sorted.some(e => e.status === '申請中')

  const statusColor = (s: string): 'blue' | 'green' | 'red' | 'gray' =>
    s === '申請中' ? 'blue' : s === '承認' ? 'green' : s === '却下' ? 'red' : 'gray'

  const handleDecision = async (ext: LoanExtension, status: '承認' | '却下') => {
    try {
      const updated = await extensionsApi.update(loanId, ext.extension_id, {
        status,
        approved_by_user_id: status === '承認' ? approverUserId : undefined,
      })
      setExtensions(prev => prev.map(x => x.extension_id === ext.extension_id ? updated : x))
    } catch {
      // no-op
    }
  }

  const handleCancel = async (ext: LoanExtension) => {
    if (!window.confirm('延長申請を取消しますか？')) return
    await extensionsApi.delete(loanId, ext.extension_id)
    setExtensions(prev =>
      prev.map(x => x.extension_id === ext.extension_id ? { ...x, status: '取消' as const } : x)
    )
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.requested_end_dt) { setError('延長希望日は必須です'); return }
    setSaving(true); setError(null)
    try {
      const payload: LoanExtensionCreate = {
        requested_end_dt: form.requested_end_dt + 'T00:00:00',
        reason: form.reason || undefined,
        status: '申請中',
        requested_by_user_id: form.requested_by_user_id,
      }
      const created = await extensionsApi.create(loanId, payload)
      setExtensions(prev => [...prev, created])
      setForm(prev => ({ ...prev, requested_end_dt: '', reason: '' }))
    } catch {
      setError('申請に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      {sorted.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-8">延長申請がありません</p>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-2 text-left">申請日</th>
                <th className="px-4 py-2 text-left">延長希望日</th>
                <th className="px-4 py-2 text-left">申請者</th>
                <th className="px-4 py-2 text-left">理由</th>
                <th className="px-4 py-2 text-left">ステータス</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map(ext => (
                <tr key={ext.extension_id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-gray-500">{ext.requested_dt.slice(0, 10)}</td>
                  <td className="px-4 py-2 font-medium text-gray-800">{ext.requested_end_dt.slice(0, 10)}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {userMap.get(ext.requested_by_user_id)?.display_name ?? `#${ext.requested_by_user_id}`}
                  </td>
                  <td className="px-4 py-2 text-gray-500 max-w-[120px] truncate">
                    {ext.reason ?? <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-2">
                    <Badge variant={statusColor(ext.status)}>{ext.status}</Badge>
                  </td>
                  <td className="px-4 py-2">
                    {ext.status === '申請中' && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleDecision(ext, '承認')}
                          className="text-green-600 hover:bg-green-50">承認</Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDecision(ext, '却下')}
                          className="text-red-400 hover:bg-red-50">却下</Button>
                        <Button variant="ghost" size="sm" onClick={() => handleCancel(ext)}
                          className="text-gray-400 hover:bg-gray-100">取消</Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {hasPending && (
        <div className="flex items-center gap-2 text-sm text-gray-600 bg-blue-50 rounded-lg px-4 py-2">
          <span className="text-gray-500 text-xs">承認者:</span>
          <select className="rounded-lg border border-gray-300 px-2 py-1 text-sm bg-white"
            value={approverUserId}
            onChange={e => setApproverUserId(Number(e.target.value))}>
            {users.map(u => <option key={u.user_id} value={u.user_id}>{u.display_name}</option>)}
          </select>
          <span className="text-xs text-gray-400">を選択してから「承認」を押してください</span>
        </div>
      )}

      <div className="border-t border-gray-100 pt-4">
        <p className="text-xs font-medium text-gray-500 mb-3">延長申請を追加する</p>
        <form onSubmit={handleAdd} className="space-y-2">
          <div className="flex gap-2 flex-wrap">
            <input type="date" className={inlineInputClass}
              value={form.requested_end_dt}
              onChange={e => setForm(prev => ({ ...prev, requested_end_dt: e.target.value }))} />
            <select className={`${inlineInputClass} flex-1 min-w-[140px]`}
              value={form.requested_by_user_id}
              onChange={e => setForm(prev => ({ ...prev, requested_by_user_id: Number(e.target.value) }))}>
              {users.map(u => <option key={u.user_id} value={u.user_id}>{u.display_name}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <input type="text" className={`${inlineInputClass} flex-1`}
              placeholder="延長理由（任意）" value={form.reason}
              onChange={e => setForm(prev => ({ ...prev, reason: e.target.value }))} />
            <Button type="submit" disabled={saving || !form.requested_end_dt}>申請</Button>
          </div>
        </form>
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    </div>
  )
}

// ── メインコンポーネント ───────────────────────────────────────────────────────

interface Props {
  loan: Loan
  users: User[]
  parties: Party[]
  onClose: () => void
  onUpdate: (updated: Loan) => void
}

export default function LoanDetailModal({ loan, users, parties, onClose, onUpdate }: Props) {
  const [tab, setTab] = useState<Tab>('info')
  const [reservations, setReservations] = useState<LoanReservation[]>([])
  const [actions, setActions] = useState<LoanAction[]>([])
  const [extensions, setExtensions] = useState<LoanExtension[]>([])
  const [equipmentItems, setEquipmentItems] = useState<EquipmentItem[]>([])
  const [equipmentTypes, setEquipmentTypes] = useState<EquipmentType[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      reservationsApi.getAll(loan.loan_id),
      actionsApi.getAll(loan.loan_id),
      extensionsApi.getAll(loan.loan_id),
      equipmentApi.getAll(),
      equipmentTypesApi.getAll(),
    ]).then(([res, acts, exts, items, types]) => {
      setReservations(res)
      setActions(acts)
      setExtensions(exts)
      setEquipmentItems(items)
      setEquipmentTypes(types)
    }).finally(() => setLoading(false))
  }, [loan.loan_id])

  const activeReservations = reservations.filter(r => r.reserve_status !== 'cancelled').length
  const activeExtensions = extensions.filter(e => e.status !== '取消').length

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: 'info',         label: '基本情報' },
    { key: 'reservations', label: '割当機材',   count: activeReservations },
    { key: 'actions',      label: 'アクション', count: actions.length },
    { key: 'extensions',   label: '延長申請',   count: activeExtensions },
  ]

  return (
    <Modal title={`貸出 #${loan.loan_id} 詳細`} onClose={onClose} size="lg">
      <div className="flex gap-1 border-b border-gray-200 -mx-6 px-6 mb-5">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap ${
              tab === t.key
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span className="ml-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <p className="text-gray-400 text-sm">読み込み中...</p>
        </div>
      ) : (
        <>
          {tab === 'info' && (
            <InfoTab loan={loan} users={users} parties={parties} onUpdate={onUpdate} />
          )}
          {tab === 'reservations' && (
            <ReservationsTab
              loanId={loan.loan_id}
              reservations={reservations}
              setReservations={setReservations}
              equipmentItems={equipmentItems}
              equipmentTypes={equipmentTypes}
              users={users}
            />
          )}
          {tab === 'actions' && (
            <ActionsTab
              loanId={loan.loan_id}
              actions={actions}
              setActions={setActions}
              users={users}
            />
          )}
          {tab === 'extensions' && (
            <ExtensionsTab
              loanId={loan.loan_id}
              extensions={extensions}
              setExtensions={setExtensions}
              users={users}
            />
          )}
        </>
      )}
    </Modal>
  )
}
