import { useState } from 'react'
import type { User, Party, LoanCreate } from '../../types'
import FormField from '../ui/FormField'
import Button from '../ui/Button'

interface LoanFormProps {
  users: User[]
  parties: Party[]
  onSubmit: (data: LoanCreate) => Promise<void>
  onCancel: () => void
}

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

export default function LoanForm({ users, parties, onSubmit, onCancel }: LoanFormProps) {
  const today = new Date().toISOString().slice(0, 10)

  const [form, setForm] = useState<LoanCreate>({
    requester_user_id: users[0]?.user_id ?? 0,
    borrower_party_id: parties[0]?.party_id ?? 0,
    purpose: '',
    start_dt: today,
    end_dt: today,
    request_status_id: 1,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof LoanCreate>(key: K, value: LoanCreate[K]) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.end_dt < form.start_dt) {
      setError('終了日は開始日以降にしてください')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        ...form,
        start_dt: form.start_dt + 'T00:00:00',
        end_dt: form.end_dt + 'T00:00:00',
      })
    } catch {
      setError('保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="申請者" required>
        <select
          className={inputClass}
          value={form.requester_user_id}
          onChange={e => set('requester_user_id', Number(e.target.value))}
          required
        >
          {users.map(u => (
            <option key={u.user_id} value={u.user_id}>
              {u.display_name} {u.dept ? `（${u.dept}）` : ''}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="借用先（相手先）" required>
        <select
          className={inputClass}
          value={form.borrower_party_id}
          onChange={e => set('borrower_party_id', Number(e.target.value))}
          required
        >
          {parties.map(p => (
            <option key={p.party_id} value={p.party_id}>
              {p.name}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="目的">
        <input
          type="text"
          className={inputClass}
          value={form.purpose ?? ''}
          onChange={e => set('purpose', e.target.value)}
          placeholder="例：イベント撮影"
        />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="開始日" required>
          <input
            type="date"
            className={inputClass}
            value={form.start_dt}
            onChange={e => set('start_dt', e.target.value)}
            required
          />
        </FormField>
        <FormField label="終了日" required>
          <input
            type="date"
            className={inputClass}
            value={form.end_dt}
            onChange={e => set('end_dt', e.target.value)}
            required
          />
        </FormField>
      </div>

      <FormField label="備考">
        <textarea
          className={`${inputClass} resize-none`}
          rows={3}
          value={form.note ?? ''}
          onChange={e => set('note', e.target.value)}
          placeholder="任意"
        />
      </FormField>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>
          {saving ? '保存中...' : '作成'}
        </Button>
      </div>
    </form>
  )
}
