import { useEffect, useState, useMemo } from 'react'
import { partiesApi } from '../api/users'
import type { Party } from '../types'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import FormField from '../components/ui/FormField'

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

type PartyFormData = { party_type: 'person' | 'org'; name: string; email: string; phone: string; note: string }

function PartyForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial: PartyFormData
  onSubmit: (data: PartyFormData) => Promise<void>
  onCancel: () => void
  submitLabel: string
}) {
  const [form, setForm] = useState<PartyFormData>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof PartyFormData>(key: K, value: PartyFormData[K]) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setError('名称は必須です'); return }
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
      <FormField label="種別" required>
        <select className={inputClass} value={form.party_type}
          onChange={e => set('party_type', e.target.value as 'person' | 'org')}>
          <option value="person">個人</option>
          <option value="org">組織</option>
        </select>
      </FormField>
      <FormField label="名称" required>
        <input type="text" className={inputClass} value={form.name}
          onChange={e => set('name', e.target.value)} placeholder="例：株式会社○○ / 田中 一郎" required />
      </FormField>
      <FormField label="メールアドレス">
        <input type="email" className={inputClass} value={form.email}
          onChange={e => set('email', e.target.value)} placeholder="例：contact@example.com" />
      </FormField>
      <FormField label="電話番号">
        <input type="tel" className={inputClass} value={form.phone}
          onChange={e => set('phone', e.target.value)} placeholder="例：03-0000-0000" />
      </FormField>
      <FormField label="備考">
        <textarea className={`${inputClass} resize-none`} rows={3} value={form.note}
          onChange={e => set('note', e.target.value)} placeholder="任意" />
      </FormField>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>{saving ? '保存中...' : submitLabel}</Button>
      </div>
    </form>
  )
}

const EMPTY: PartyFormData = { party_type: 'org', name: '', email: '', phone: '', note: '' }

export default function Parties() {
  const [parties, setParties] = useState<Party[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterType, setFilterType] = useState<string>('all')
  const [filterKeyword, setFilterKeyword] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<Party | null>(null)

  const load = () =>
    partiesApi.getAll()
      .then(setParties)
      .catch(() => setError('データの取得に失敗しました'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let result = [...parties].sort((a, b) => a.party_id - b.party_id)
    if (filterType !== 'all') result = result.filter(p => p.party_type === filterType)
    if (filterKeyword.trim()) {
      const kw = filterKeyword.toLowerCase()
      result = result.filter(p =>
        p.name.toLowerCase().includes(kw) ||
        (p.email ?? '').toLowerCase().includes(kw) ||
        (p.phone ?? '').toLowerCase().includes(kw)
      )
    }
    return result
  }, [parties, filterType, filterKeyword])

  const handleCreate = async (data: PartyFormData) => {
    const payload: Omit<Party, 'party_id'> = {
      party_type: data.party_type,
      name: data.name,
      email: data.email || undefined,
      phone: data.phone || undefined,
      note: data.note || undefined,
    }
    await partiesApi.create(payload)
    setShowCreate(false)
    setLoading(true)
    load()
  }

  const handleEdit = async (data: PartyFormData) => {
    if (!editTarget) return
    await partiesApi.update(editTarget.party_id, {
      party_type: data.party_type,
      name: data.name,
      email: data.email || undefined,
      phone: data.phone || undefined,
      note: data.note || undefined,
    })
    setParties(prev => prev.map(p => p.party_id === editTarget.party_id ? { ...p, ...data } : p))
    setEditTarget(null)
  }

  const handleDelete = async (party: Party) => {
    if (!window.confirm(`${party.name} を削除しますか？`)) return
    await partiesApi.delete(party.party_id)
    setParties(prev => prev.filter(p => p.party_id !== party.party_id))
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <p className="text-gray-400 text-sm">読み込み中...</p>
    </div>
  )

  if (error) return (
    <div className="rounded-lg bg-red-50 border border-red-200 p-6 text-red-700 text-sm">{error}</div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">相手先管理</h2>
        <Button onClick={() => setShowCreate(true)}>+ 相手先登録</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="全件" value={parties.length} color="blue" />
        <StatCard label="組織" value={parties.filter(p => p.party_type === 'org').length} color="green" />
        <StatCard label="個人" value={parties.filter(p => p.party_type === 'person').length} color="gray" />
      </div>

      <div className="flex flex-wrap gap-3">
        <input type="text" placeholder="名称・メール・電話で検索..."
          value={filterKeyword} onChange={e => setFilterKeyword(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select value={filterType} onChange={e => setFilterType(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="all">すべての種別</option>
          <option value="org">組織</option>
          <option value="person">個人</option>
        </select>
        {(filterType !== 'all' || filterKeyword) && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterType('all'); setFilterKeyword('') }}>
            フィルタ解除
          </Button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs text-gray-400">
          {filtered.length} 件 {filtered.length !== parties.length && `/ 全 ${parties.length} 件`}
        </div>
        {filtered.length === 0 ? (
          <p className="py-16 text-center text-gray-400 text-sm">該当する相手先がありません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">ID</th>
                  <th className="px-5 py-3 text-left">種別</th>
                  <th className="px-5 py-3 text-left">名称</th>
                  <th className="px-5 py-3 text-left">メール</th>
                  <th className="px-5 py-3 text-left">電話</th>
                  <th className="px-5 py-3 text-left">備考</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(party => (
                  <tr key={party.party_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-gray-400">#{party.party_id}</td>
                    <td className="px-5 py-3">
                      <Badge variant={party.party_type === 'org' ? 'blue' : 'gray'}>
                        {party.party_type === 'org' ? '組織' : '個人'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 font-medium text-gray-800">{party.name}</td>
                    <td className="px-5 py-3 text-gray-600">{party.email || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3 text-gray-600">{party.phone || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3 text-gray-500 max-w-[140px] truncate">
                      {party.note || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditTarget(party)}>編集</Button>
                        <Button variant="ghost" size="sm"
                          onClick={() => handleDelete(party)}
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
        <Modal title="相手先登録" onClose={() => setShowCreate(false)}>
          <PartyForm initial={EMPTY} onSubmit={handleCreate} onCancel={() => setShowCreate(false)} submitLabel="登録" />
        </Modal>
      )}

      {editTarget && (
        <Modal title={`相手先 #${editTarget.party_id} 編集`} onClose={() => setEditTarget(null)}>
          <PartyForm
            initial={{ party_type: editTarget.party_type, name: editTarget.name, email: editTarget.email ?? '', phone: editTarget.phone ?? '', note: editTarget.note ?? '' }}
            onSubmit={handleEdit}
            onCancel={() => setEditTarget(null)}
            submitLabel="保存"
          />
        </Modal>
      )}
    </div>
  )
}
