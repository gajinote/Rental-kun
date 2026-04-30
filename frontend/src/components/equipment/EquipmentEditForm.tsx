import { useState } from 'react'
import type { EquipmentItem } from '../../types'
import { EQUIPMENT_STATUS } from '../../types/constants'
import FormField from '../ui/FormField'
import Button from '../ui/Button'

interface EquipmentEditFormProps {
  item: EquipmentItem
  onSubmit: (data: { equipment_status_id?: number; note?: string }) => Promise<void>
  onCancel: () => void
}

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

export default function EquipmentEditForm({ item, onSubmit, onCancel }: EquipmentEditFormProps) {
  const [statusId, setStatusId] = useState(item.equipment_status_id)
  const [note, setNote] = useState(item.note ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        equipment_status_id: statusId,
        note: note || undefined,
      })
    } catch {
      setError('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 text-sm text-gray-600 space-y-1">
        <p><span className="font-medium">資産番号:</span> {item.asset_no || '—'}</p>
        <p><span className="font-medium">シリアル番号:</span> {item.serial_no || '—'}</p>
      </div>

      <FormField label="ステータス" required>
        <select
          className={inputClass}
          value={statusId}
          onChange={e => setStatusId(Number(e.target.value))}
        >
          {Object.entries(EQUIPMENT_STATUS).map(([id, s]) => (
            <option key={id} value={id}>{s.label}</option>
          ))}
        </select>
      </FormField>

      <FormField label="備考">
        <textarea
          className={`${inputClass} resize-none`}
          rows={2}
          value={note}
          onChange={e => setNote(e.target.value)}
        />
      </FormField>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>
          {saving ? '保存中...' : '更新'}
        </Button>
      </div>
    </form>
  )
}
