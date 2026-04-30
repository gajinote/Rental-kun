import { useEffect, useState, useMemo } from 'react'
import { ticketsApi, blocksApi } from '../api/maintenance'
import type { MaintenanceTicket, MaintenanceBlock } from '../types'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import FormField from '../components/ui/FormField'

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

const TICKET_TYPES = ['修理', '点検', '清掃', 'その他']
const TICKET_STATUSES = ['受付中', '対応中', '完了', '取消']

const ticketStatusColor = (status: string): 'gray' | 'blue' | 'green' | 'yellow' | 'red' => {
  if (status === '完了') return 'green'
  if (status === '対応中') return 'blue'
  if (status === '受付中') return 'yellow'
  return 'gray'
}

// ── Ticket Forms ──────────────────────────────────────────────────────────────

type TicketCreateData = { item_id: number; ticket_type: string; status: string; description: string; start_dt: string }
type TicketUpdateData = { status: string; end_dt: string; result_note: string }

function TicketCreateForm({ onSubmit, onCancel }: { onSubmit: (d: TicketCreateData) => Promise<void>; onCancel: () => void }) {
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState<TicketCreateData>({ item_id: 0, ticket_type: TICKET_TYPES[0], status: '受付中', description: '', start_dt: today })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof TicketCreateData>(k: K, v: TicketCreateData[K]) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.item_id) { setError('機材IDは必須です'); return }
    setSaving(true); setError(null)
    try { await onSubmit(form) } catch { setError('保存に失敗しました') } finally { setSaving(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="機材ID" required>
        <input type="number" className={inputClass} value={form.item_id || ''}
          onChange={e => set('item_id', Number(e.target.value))} min={1} required />
      </FormField>
      <FormField label="種別" required>
        <select className={inputClass} value={form.ticket_type} onChange={e => set('ticket_type', e.target.value)}>
          {TICKET_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
      </FormField>
      <FormField label="ステータス" required>
        <select className={inputClass} value={form.status} onChange={e => set('status', e.target.value)}>
          {TICKET_STATUSES.filter(s => s !== '取消').map(s => <option key={s}>{s}</option>)}
        </select>
      </FormField>
      <FormField label="説明">
        <textarea className={`${inputClass} resize-none`} rows={3} value={form.description}
          onChange={e => set('description', e.target.value)} />
      </FormField>
      <FormField label="開始日">
        <input type="date" className={inputClass} value={form.start_dt} onChange={e => set('start_dt', e.target.value)} />
      </FormField>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>{saving ? '保存中...' : '登録'}</Button>
      </div>
    </form>
  )
}

function TicketEditForm({ ticket, onSubmit, onCancel }: { ticket: MaintenanceTicket; onSubmit: (d: TicketUpdateData) => Promise<void>; onCancel: () => void }) {
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState<TicketUpdateData>({ status: ticket.status, end_dt: ticket.end_dt?.slice(0, 10) ?? '', result_note: ticket.result_note ?? '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof TicketUpdateData>(k: K, v: TicketUpdateData[K]) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError(null)
    try { await onSubmit(form) } catch { setError('保存に失敗しました') } finally { setSaving(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="text-sm text-gray-500 bg-gray-50 rounded-lg p-3">
        機材 #{ticket.item_id} — {ticket.ticket_type}
      </div>
      <FormField label="ステータス" required>
        <select className={inputClass} value={form.status} onChange={e => set('status', e.target.value)}>
          {TICKET_STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </FormField>
      <FormField label="完了日">
        <input type="date" className={inputClass} value={form.end_dt}
          onChange={e => set('end_dt', e.target.value)} max={today} />
      </FormField>
      <FormField label="対応結果">
        <textarea className={`${inputClass} resize-none`} rows={3} value={form.result_note}
          onChange={e => set('result_note', e.target.value)} placeholder="任意" />
      </FormField>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>{saving ? '保存中...' : '保存'}</Button>
      </div>
    </form>
  )
}

// ── Block Forms ───────────────────────────────────────────────────────────────

type BlockFormData = { item_id: number; start_dt: string; end_dt: string; reason: string }

function BlockForm({ initial, onSubmit, onCancel, submitLabel }: {
  initial: BlockFormData; onSubmit: (d: BlockFormData) => Promise<void>; onCancel: () => void; submitLabel: string
}) {
  const [form, setForm] = useState<BlockFormData>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof BlockFormData>(k: K, v: BlockFormData[K]) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.item_id) { setError('機材IDは必須です'); return }
    if (form.end_dt < form.start_dt) { setError('終了日は開始日以降にしてください'); return }
    setSaving(true); setError(null)
    try { await onSubmit(form) } catch { setError('保存に失敗しました') } finally { setSaving(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="機材ID" required>
        <input type="number" className={inputClass} value={form.item_id || ''}
          onChange={e => set('item_id', Number(e.target.value))} min={1} required />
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
      <FormField label="理由">
        <input type="text" className={inputClass} value={form.reason}
          onChange={e => set('reason', e.target.value)} placeholder="任意" />
      </FormField>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>{saving ? '保存中...' : submitLabel}</Button>
      </div>
    </form>
  )
}

// ── Tickets Tab ───────────────────────────────────────────────────────────────

function TicketsTab() {
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterKeyword, setFilterKeyword] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<MaintenanceTicket | null>(null)

  const load = () =>
    ticketsApi.getAll()
      .then(setTickets)
      .catch(() => setError('データの取得に失敗しました'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let result = [...tickets].sort((a, b) => b.ticket_id - a.ticket_id)
    if (filterStatus !== 'all') result = result.filter(t => t.status === filterStatus)
    if (filterKeyword.trim()) {
      const kw = filterKeyword.toLowerCase()
      result = result.filter(t =>
        String(t.ticket_id).includes(kw) ||
        String(t.item_id).includes(kw) ||
        t.ticket_type.toLowerCase().includes(kw) ||
        (t.description ?? '').toLowerCase().includes(kw)
      )
    }
    return result
  }, [tickets, filterStatus, filterKeyword])

  const handleCreate = async (data: TicketCreateData) => {
    await ticketsApi.create({
      item_id: data.item_id,
      ticket_type: data.ticket_type,
      status: data.status,
      description: data.description || undefined,
      start_dt: data.start_dt ? data.start_dt + 'T00:00:00' : undefined,
    })
    setShowCreate(false)
    setLoading(true)
    load()
  }

  const handleEdit = async (data: TicketUpdateData) => {
    if (!editTarget) return
    await ticketsApi.update(editTarget.ticket_id, {
      status: data.status,
      end_dt: data.end_dt ? data.end_dt + 'T00:00:00' : undefined,
      result_note: data.result_note || undefined,
    })
    setTickets(prev => prev.map(t => t.ticket_id === editTarget.ticket_id ? { ...t, ...data } : t))
    setEditTarget(null)
  }

  const handleDelete = async (ticket: MaintenanceTicket) => {
    if (!window.confirm(`チケット #${ticket.ticket_id} を取消しますか？`)) return
    await ticketsApi.delete(ticket.ticket_id)
    setTickets(prev => prev.map(t => t.ticket_id === ticket.ticket_id ? { ...t, status: '取消' } : t))
  }

  if (loading) return <div className="flex items-center justify-center h-48"><p className="text-gray-400 text-sm">読み込み中...</p></div>
  if (error) return <div className="rounded-lg bg-red-50 border border-red-200 p-6 text-red-700 text-sm">{error}</div>

  const active = tickets.filter(t => t.status !== '取消' && t.status !== '完了').length
  const done = tickets.filter(t => t.status === '完了').length
  const cancelled = tickets.filter(t => t.status === '取消').length

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={() => setShowCreate(true)}>+ チケット登録</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="全件" value={tickets.length} color="blue" />
        <StatCard label="対応中" value={active} color="yellow" />
        <StatCard label="完了" value={done} color="green" />
        <StatCard label="取消" value={cancelled} color="gray" />
      </div>

      <div className="flex flex-wrap gap-3">
        <input type="text" placeholder="ID・機材ID・種別・説明で検索..."
          value={filterKeyword} onChange={e => setFilterKeyword(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="all">すべてのステータス</option>
          {TICKET_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {(filterStatus !== 'all' || filterKeyword) && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterStatus('all'); setFilterKeyword('') }}>フィルタ解除</Button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs text-gray-400">
          {filtered.length} 件 {filtered.length !== tickets.length && `/ 全 ${tickets.length} 件`}
        </div>
        {filtered.length === 0 ? (
          <p className="py-16 text-center text-gray-400 text-sm">該当するチケットがありません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">ID</th>
                  <th className="px-5 py-3 text-left">機材</th>
                  <th className="px-5 py-3 text-left">種別</th>
                  <th className="px-5 py-3 text-left">ステータス</th>
                  <th className="px-5 py-3 text-left">説明</th>
                  <th className="px-5 py-3 text-left">開始日</th>
                  <th className="px-5 py-3 text-left">完了日</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(t => (
                  <tr key={t.ticket_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-gray-400">#{t.ticket_id}</td>
                    <td className="px-5 py-3 font-mono text-gray-600">#{t.item_id}</td>
                    <td className="px-5 py-3 text-gray-700">{t.ticket_type}</td>
                    <td className="px-5 py-3">
                      <Badge variant={ticketStatusColor(t.status)}>{t.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-gray-500 max-w-[160px] truncate">
                      {t.description || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-gray-600">{t.start_dt ? t.start_dt.slice(0, 10) : <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3 text-gray-600">{t.end_dt ? t.end_dt.slice(0, 10) : <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3">
                      <div className="flex gap-1">
                        {t.status !== '取消' && (
                          <Button variant="ghost" size="sm" onClick={() => setEditTarget(t)}>編集</Button>
                        )}
                        {t.status !== '取消' && (
                          <Button variant="ghost" size="sm"
                            onClick={() => handleDelete(t)}
                            className="text-red-400 hover:text-red-600 hover:bg-red-50">
                            取消
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <Modal title="チケット登録" onClose={() => setShowCreate(false)}>
          <TicketCreateForm onSubmit={handleCreate} onCancel={() => setShowCreate(false)} />
        </Modal>
      )}
      {editTarget && (
        <Modal title={`チケット #${editTarget.ticket_id} 編集`} onClose={() => setEditTarget(null)}>
          <TicketEditForm ticket={editTarget} onSubmit={handleEdit} onCancel={() => setEditTarget(null)} />
        </Modal>
      )}
    </div>
  )
}

// ── Blocks Tab ────────────────────────────────────────────────────────────────

const TODAY = new Date().toISOString().slice(0, 10)
const EMPTY_BLOCK: BlockFormData = { item_id: 0, start_dt: TODAY, end_dt: TODAY, reason: '' }

function BlocksTab() {
  const [blocks, setBlocks] = useState<MaintenanceBlock[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterKeyword, setFilterKeyword] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<MaintenanceBlock | null>(null)

  const load = () =>
    blocksApi.getAll()
      .then(setBlocks)
      .catch(() => setError('データの取得に失敗しました'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let result = [...blocks].sort((a, b) => b.block_id - a.block_id)
    if (filterKeyword.trim()) {
      const kw = filterKeyword.toLowerCase()
      result = result.filter(b =>
        String(b.block_id).includes(kw) ||
        String(b.item_id).includes(kw) ||
        (b.reason ?? '').toLowerCase().includes(kw)
      )
    }
    return result
  }, [blocks, filterKeyword])

  const handleCreate = async (data: BlockFormData) => {
    await blocksApi.create({
      item_id: data.item_id,
      start_dt: data.start_dt + 'T00:00:00',
      end_dt: data.end_dt + 'T00:00:00',
      reason: data.reason || undefined,
    })
    setShowCreate(false)
    setLoading(true)
    load()
  }

  const handleEdit = async (data: BlockFormData) => {
    if (!editTarget) return
    await blocksApi.update(editTarget.block_id, {
      start_dt: data.start_dt + 'T00:00:00',
      end_dt: data.end_dt + 'T00:00:00',
      reason: data.reason || undefined,
    })
    setBlocks(prev => prev.map(b => b.block_id === editTarget.block_id
      ? { ...b, start_dt: data.start_dt + 'T00:00:00', end_dt: data.end_dt + 'T00:00:00', reason: data.reason || undefined }
      : b
    ))
    setEditTarget(null)
  }

  const handleDelete = async (block: MaintenanceBlock) => {
    if (!window.confirm(`不可期間 #${block.block_id} を削除しますか？`)) return
    await blocksApi.delete(block.block_id)
    setBlocks(prev => prev.filter(b => b.block_id !== block.block_id))
  }

  if (loading) return <div className="flex items-center justify-center h-48"><p className="text-gray-400 text-sm">読み込み中...</p></div>
  if (error) return <div className="rounded-lg bg-red-50 border border-red-200 p-6 text-red-700 text-sm">{error}</div>

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={() => setShowCreate(true)}>+ 不可期間登録</Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input type="text" placeholder="ID・機材ID・理由で検索..."
          value={filterKeyword} onChange={e => setFilterKeyword(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {filterKeyword && (
          <Button variant="ghost" size="sm" onClick={() => setFilterKeyword('')}>フィルタ解除</Button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs text-gray-400">
          {filtered.length} 件 {filtered.length !== blocks.length && `/ 全 ${blocks.length} 件`}
        </div>
        {filtered.length === 0 ? (
          <p className="py-16 text-center text-gray-400 text-sm">不可期間がありません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">ID</th>
                  <th className="px-5 py-3 text-left">機材</th>
                  <th className="px-5 py-3 text-left">開始日</th>
                  <th className="px-5 py-3 text-left">終了日</th>
                  <th className="px-5 py-3 text-left">理由</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(b => (
                  <tr key={b.block_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-gray-400">#{b.block_id}</td>
                    <td className="px-5 py-3 font-mono text-gray-600">#{b.item_id}</td>
                    <td className="px-5 py-3 text-gray-600">{b.start_dt.slice(0, 10)}</td>
                    <td className="px-5 py-3 text-gray-600">{b.end_dt.slice(0, 10)}</td>
                    <td className="px-5 py-3 text-gray-500 max-w-[200px] truncate">
                      {b.reason || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditTarget(b)}>編集</Button>
                        <Button variant="ghost" size="sm"
                          onClick={() => handleDelete(b)}
                          className="text-red-400 hover:text-red-600 hover:bg-red-50">
                          削除
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <Modal title="不可期間登録" onClose={() => setShowCreate(false)}>
          <BlockForm initial={EMPTY_BLOCK} onSubmit={handleCreate} onCancel={() => setShowCreate(false)} submitLabel="登録" />
        </Modal>
      )}
      {editTarget && (
        <Modal title={`不可期間 #${editTarget.block_id} 編集`} onClose={() => setEditTarget(null)}>
          <BlockForm
            initial={{ item_id: editTarget.item_id, start_dt: editTarget.start_dt.slice(0, 10), end_dt: editTarget.end_dt.slice(0, 10), reason: editTarget.reason ?? '' }}
            onSubmit={handleEdit}
            onCancel={() => setEditTarget(null)}
            submitLabel="保存"
          />
        </Modal>
      )}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

type Tab = 'tickets' | 'blocks'

export default function Maintenance() {
  const [tab, setTab] = useState<Tab>('tickets')

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">メンテナンス管理</h2>

      <div className="flex gap-1 border-b border-gray-200">
        {(['tickets', 'blocks'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === t
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'tickets' ? '修理・点検チケット' : '貸出不可期間'}
          </button>
        ))}
      </div>

      {tab === 'tickets' ? <TicketsTab /> : <BlocksTab />}
    </div>
  )
}
