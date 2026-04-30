import { useState } from 'react'
import type { EquipmentType } from '../../types'
import { EQUIPMENT_STATUS } from '../../types/constants'
import FormField from '../ui/FormField'
import Button from '../ui/Button'

interface FormData {
  type_id: number
  asset_no: string
  serial_no: string
  equipment_status_id: number
  note: string
}

interface EquipmentCreateFormProps {
  types: EquipmentType[]
  onSubmit: (data: Omit<FormData, 'asset_no' | 'serial_no' | 'note'> & {
    asset_no?: string; serial_no?: string; note?: string
  }) => Promise<void>
  onCancel: () => void
}

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

export default function EquipmentCreateForm({ types, onSubmit, onCancel }: EquipmentCreateFormProps) {
  const [form, setForm] = useState<FormData>({
    type_id: types[0]?.type_id ?? 0,
    asset_no: '',
    serial_no: '',
    equipment_status_id: 1,
    note: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof FormData>(key: K, value: FormData[K]) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        type_id: form.type_id,
        equipment_status_id: form.equipment_status_id,
        ...(form.asset_no  && { asset_no: form.asset_no }),
        ...(form.serial_no && { serial_no: form.serial_no }),
        ...(form.note      && { note: form.note }),
      })
    } catch {
      setError('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="機材種類" required>
        <select
          className={inputClass}
          value={form.type_id}
          onChange={e => set('type_id', Number(e.target.value))}
          required
        >
          {types.map(t => (
            <option key={t.type_id} value={t.type_id}>
              {t.type_name}
              {t.maker ? ` — ${t.maker}` : ''}
              {t.model ? ` ${t.model}` : ''}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="資産番号">
          <input
            type="text"
            className={inputClass}
            value={form.asset_no}
            onChange={e => set('asset_no', e.target.value)}
            placeholder="例：EQ-001"
          />
        </FormField>
        <FormField label="シリアル番号">
          <input
            type="text"
            className={inputClass}
            value={form.serial_no}
            onChange={e => set('serial_no', e.target.value)}
            placeholder="例：SN123456"
          />
        </FormField>
      </div>

      <FormField label="初期ステータス" required>
        <select
          className={inputClass}
          value={form.equipment_status_id}
          onChange={e => set('equipment_status_id', Number(e.target.value))}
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
          value={form.note}
          onChange={e => set('note', e.target.value)}
          placeholder="任意"
        />
      </FormField>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving || types.length === 0}>
          {saving ? '保存中...' : '登録'}
        </Button>
      </div>
    </form>
  )
}
