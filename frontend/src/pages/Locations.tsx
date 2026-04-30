import { useEffect, useState, useMemo } from 'react'
import { locationsApi } from '../api/locations'
import type { AddressLocation } from '../types'
import StatCard from '../components/ui/StatCard'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import FormField from '../components/ui/FormField'

const LOCATION_KINDS = ['社内', '社外', '配送先'] as const

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

type FormData = { name: string; kind: string; address: string; note: string }
const EMPTY: FormData = { name: '', kind: '', address: '', note: '' }

function LocationForm({ initial, onSubmit, onCancel, submitLabel }: {
  initial: FormData
  onSubmit: (data: FormData) => Promise<void>
  onCancel: () => void
  submitLabel: string
}) {
  const [form, setForm] = useState<FormData>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof FormData>(k: K, v: FormData[K]) =>
    setForm(prev => ({ ...prev, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setError('場所名は必須です'); return }
    setSaving(true); setError(null)
    try {
      await onSubmit(form)
    } catch {
      setError('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="場所名" required>
        <input type="text" className={inputClass} value={form.name}
          onChange={e => set('name', e.target.value)} placeholder="例：第1会議室" required />
      </FormField>
      <FormField label="種別">
        <select className={inputClass} value={form.kind} onChange={e => set('kind', e.target.value)}>
          <option value="">（未設定）</option>
          {LOCATION_KINDS.map(k => <option key={k} value={k}>{k}</option>)}
        </select>
      </FormField>
      <FormField label="住所・場所詳細">
        <input type="text" className={inputClass} value={form.address}
          onChange={e => set('address', e.target.value)} placeholder="例：3F 第1会議室" />
      </FormField>
      <FormField label="備考">
        <textarea className={`${inputClass} resize-none`} rows={3} value={form.note}
          onChange={e => set('note', e.target.value)} />
      </FormField>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>{saving ? '保存中...' : submitLabel}</Button>
      </div>
    </form>
  )
}

const kindBadgeClass = (kind: string | undefined) => {
  switch (kind) {
    case '社内': return 'bg-blue-50 text-blue-700'
    case '社外': return 'bg-purple-50 text-purple-700'
    case '配送先': return 'bg-orange-50 text-orange-700'
    default: return 'bg-gray-100 text-gray-500'
  }
}

export default function Locations() {
  const [locations, setLocations] = useState<AddressLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [filterKind, setFilterKind] = useState<string>('all')
  const [filterKeyword, setFilterKeyword] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<AddressLocation | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const load = () =>
    locationsApi.getAll()
      .then(setLocations)
      .catch(() => setError('データの取得に失敗しました'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let result = [...locations].sort((a, b) => a.location_id - b.location_id)
    if (filterKind !== 'all') result = result.filter(l => (l.kind ?? '') === filterKind)
    if (filterKeyword.trim()) {
      const kw = filterKeyword.toLowerCase()
      result = result.filter(l =>
        l.name.toLowerCase().includes(kw) ||
        (l.address ?? '').toLowerCase().includes(kw) ||
        (l.note ?? '').toLowerCase().includes(kw)
      )
    }
    return result
  }, [locations, filterKind, filterKeyword])

  const countByKind = (kind: string) => locations.filter(l => l.kind === kind).length

  const handleCreate = async (data: FormData) => {
    const created = await locationsApi.create({
      name: data.name,
      kind: data.kind || undefined,
      address: data.address || undefined,
      note: data.note || undefined,
    })
    setLocations(prev => [...prev, created])
    setShowCreate(false)
  }

  const handleEdit = async (data: FormData) => {
    if (!editTarget) return
    const updated = await locationsApi.update(editTarget.location_id, {
      name: data.name,
      kind: data.kind || undefined,
      address: data.address || undefined,
      note: data.note || undefined,
    })
    setLocations(prev => prev.map(l => l.location_id === editTarget.location_id ? updated : l))
    setEditTarget(null)
  }

  const handleDelete = async (loc: AddressLocation) => {
    if (!window.confirm(`「${loc.name}」を削除しますか？`)) return
    setDeleteError(null)
    try {
      await locationsApi.delete(loc.location_id)
      setLocations(prev => prev.filter(l => l.location_id !== loc.location_id))
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      setDeleteError(status === 409
        ? `「${loc.name}」は機材または貸出に使用されているため削除できません。`
        : '削除に失敗しました'
      )
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400 text-sm">読み込み中...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 p-6 text-red-700 text-sm">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">場所管理</h2>
        <Button onClick={() => { setDeleteError(null); setShowCreate(true) }}>+ 場所を追加</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="全場所"  value={locations.length}      color="blue"   />
        <StatCard label="社内"    value={countByKind('社内')}   color="green"  />
        <StatCard label="社外"    value={countByKind('社外')}   color="yellow" />
        <StatCard label="配送先"  value={countByKind('配送先')} color="gray"   />
      </div>

      {/* Delete error */}
      {deleteError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex justify-between items-start gap-3">
          <span>{deleteError}</span>
          <button onClick={() => setDeleteError(null)} className="text-red-400 hover:text-red-600 shrink-0">×</button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="場所名・住所・備考で検索..."
          value={filterKeyword}
          onChange={e => setFilterKeyword(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={filterKind}
          onChange={e => setFilterKind(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">すべての種別</option>
          {LOCATION_KINDS.map(k => <option key={k} value={k}>{k}</option>)}
          <option value="">（未設定）</option>
        </select>
        {(filterKind !== 'all' || filterKeyword) && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterKind('all'); setFilterKeyword('') }}>
            フィルタ解除
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs text-gray-400">
          {filtered.length} 件 {filtered.length !== locations.length && `/ 全 ${locations.length} 件`}
        </div>

        {filtered.length === 0 ? (
          <p className="py-16 text-center text-gray-400 text-sm">
            {locations.length === 0 ? '場所がまだ登録されていません' : '該当する場所がありません'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">ID</th>
                  <th className="px-5 py-3 text-left">場所名</th>
                  <th className="px-5 py-3 text-left">種別</th>
                  <th className="px-5 py-3 text-left">住所・詳細</th>
                  <th className="px-5 py-3 text-left">備考</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(loc => (
                  <tr key={loc.location_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-gray-400">#{loc.location_id}</td>
                    <td className="px-5 py-3 font-medium text-gray-800">{loc.name}</td>
                    <td className="px-5 py-3">
                      {loc.kind
                        ? <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${kindBadgeClass(loc.kind)}`}>{loc.kind}</span>
                        : <span className="text-gray-300">—</span>
                      }
                    </td>
                    <td className="px-5 py-3 text-gray-600 max-w-[200px] truncate">
                      {loc.address || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-gray-500 max-w-[180px] truncate">
                      {loc.note || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => { setDeleteError(null); setEditTarget(loc) }}>
                          編集
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(loc)}
                          className="text-red-400 hover:text-red-600 hover:bg-red-50"
                        >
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
        <Modal title="場所を追加" onClose={() => setShowCreate(false)}>
          <LocationForm initial={EMPTY} onSubmit={handleCreate} onCancel={() => setShowCreate(false)} submitLabel="追加" />
        </Modal>
      )}

      {editTarget && (
        <Modal title={`場所 #${editTarget.location_id} 編集`} onClose={() => setEditTarget(null)}>
          <LocationForm
            initial={{
              name: editTarget.name,
              kind: editTarget.kind ?? '',
              address: editTarget.address ?? '',
              note: editTarget.note ?? '',
            }}
            onSubmit={handleEdit}
            onCancel={() => setEditTarget(null)}
            submitLabel="保存"
          />
        </Modal>
      )}
    </div>
  )
}
