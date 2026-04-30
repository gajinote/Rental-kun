import { useState } from 'react'
import { equipmentTypesApi } from '../../api/equipment'
import type { EquipmentType } from '../../types'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import FormField from '../ui/FormField'

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

type TypeFormData = { type_name: string; maker: string; model: string; spec: string }

function TypeForm({ initial, onSubmit, onCancel, submitLabel }: {
  initial: TypeFormData
  onSubmit: (data: TypeFormData) => Promise<void>
  onCancel: () => void
  submitLabel: string
}) {
  const [form, setForm] = useState<TypeFormData>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof TypeFormData>(k: K, v: TypeFormData[K]) =>
    setForm(prev => ({ ...prev, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.type_name.trim()) { setError('種類名は必須です'); return }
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
      <FormField label="種類名" required>
        <input type="text" className={inputClass} value={form.type_name}
          onChange={e => set('type_name', e.target.value)} placeholder="例：カメラ" required />
      </FormField>
      <FormField label="メーカー">
        <input type="text" className={inputClass} value={form.maker}
          onChange={e => set('maker', e.target.value)} placeholder="例：Sony" />
      </FormField>
      <FormField label="型番">
        <input type="text" className={inputClass} value={form.model}
          onChange={e => set('model', e.target.value)} placeholder="例：Alpha 7 IV" />
      </FormField>
      <FormField label="仕様">
        <textarea className={`${inputClass} resize-none`} rows={3} value={form.spec}
          onChange={e => set('spec', e.target.value)} placeholder="例：35mm フルサイズ、33MP" />
      </FormField>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>{saving ? '保存中...' : submitLabel}</Button>
      </div>
    </form>
  )
}

const EMPTY: TypeFormData = { type_name: '', maker: '', model: '', spec: '' }

interface Props {
  types: EquipmentType[]
  itemCountByType: Map<number, number>
  onTypesChange: (types: EquipmentType[]) => void
}

export default function EquipmentTypesTab({ types, itemCountByType, onTypesChange }: Props) {
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<EquipmentType | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const handleCreate = async (data: TypeFormData) => {
    const created = await equipmentTypesApi.create({
      type_name: data.type_name,
      maker: data.maker || undefined,
      model: data.model || undefined,
      spec: data.spec || undefined,
    })
    onTypesChange([...types, created])
    setShowCreate(false)
  }

  const handleEdit = async (data: TypeFormData) => {
    if (!editTarget) return
    const updated = await equipmentTypesApi.update(editTarget.type_id, {
      type_name: data.type_name,
      maker: data.maker || undefined,
      model: data.model || undefined,
      spec: data.spec || undefined,
    })
    onTypesChange(types.map(t => t.type_id === editTarget.type_id ? updated : t))
    setEditTarget(null)
  }

  const handleDelete = async (type: EquipmentType) => {
    const count = itemCountByType.get(type.type_id) ?? 0
    if (count > 0) {
      setDeleteError(`「${type.type_name}」はこの種類の機材が ${count} 台あるため削除できません。先に機材を削除または種類変更してください。`)
      return
    }
    if (!window.confirm(`「${type.type_name}」を削除しますか？`)) return
    setDeleteError(null)
    try {
      await equipmentTypesApi.delete(type.type_id)
      onTypesChange(types.filter(t => t.type_id !== type.type_id))
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      setDeleteError(status === 409
        ? `「${type.type_name}」はこの種類の機材があるため削除できません。`
        : '削除に失敗しました'
      )
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{types.length} 種類登録済み</p>
        <Button onClick={() => { setDeleteError(null); setShowCreate(true) }}>+ 種類を追加</Button>
      </div>

      {deleteError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex justify-between items-start gap-3">
          <span>{deleteError}</span>
          <button onClick={() => setDeleteError(null)} className="text-red-400 hover:text-red-600 shrink-0">×</button>
        </div>
      )}

      {types.length === 0 ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center text-sm text-yellow-700">
          機材種類がまだ登録されていません。「+ 種類を追加」から登録してください。
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">ID</th>
                  <th className="px-5 py-3 text-left">種類名</th>
                  <th className="px-5 py-3 text-left">メーカー</th>
                  <th className="px-5 py-3 text-left">型番</th>
                  <th className="px-5 py-3 text-left">仕様</th>
                  <th className="px-5 py-3 text-right">機材数</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[...types].sort((a, b) => a.type_id - b.type_id).map(type => {
                  const count = itemCountByType.get(type.type_id) ?? 0
                  return (
                    <tr key={type.type_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3 font-mono text-gray-400">#{type.type_id}</td>
                      <td className="px-5 py-3 font-medium text-gray-800">{type.type_name}</td>
                      <td className="px-5 py-3 text-gray-600">{type.maker ?? <span className="text-gray-300">—</span>}</td>
                      <td className="px-5 py-3 text-gray-600">{type.model ?? <span className="text-gray-300">—</span>}</td>
                      <td className="px-5 py-3 text-gray-500 max-w-[200px] truncate">
                        {type.spec ?? <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className={`font-medium ${count > 0 ? 'text-blue-600' : 'text-gray-300'}`}>
                          {count}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="sm" onClick={() => { setDeleteError(null); setEditTarget(type) }}>
                            編集
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(type)}
                            className="text-red-400 hover:text-red-600 hover:bg-red-50"
                          >
                            削除
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreate && (
        <Modal title="機材種類を追加" onClose={() => setShowCreate(false)}>
          <TypeForm initial={EMPTY} onSubmit={handleCreate} onCancel={() => setShowCreate(false)} submitLabel="追加" />
        </Modal>
      )}

      {editTarget && (
        <Modal title={`種類 #${editTarget.type_id} 編集`} onClose={() => setEditTarget(null)}>
          <TypeForm
            initial={{ type_name: editTarget.type_name, maker: editTarget.maker ?? '', model: editTarget.model ?? '', spec: editTarget.spec ?? '' }}
            onSubmit={handleEdit}
            onCancel={() => setEditTarget(null)}
            submitLabel="保存"
          />
        </Modal>
      )}
    </div>
  )
}
