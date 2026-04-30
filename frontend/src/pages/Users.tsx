import { useEffect, useState, useMemo } from 'react'
import { usersApi } from '../api/users'
import type { User } from '../types'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import FormField from '../components/ui/FormField'

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

type UserFormData = { display_name: string; dept: string; email: string; role: 'general' | 'admin' }

function UserForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial: UserFormData
  onSubmit: (data: UserFormData) => Promise<void>
  onCancel: () => void
  submitLabel: string
}) {
  const [form, setForm] = useState<UserFormData>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof UserFormData>(key: K, value: UserFormData[K]) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.display_name.trim()) { setError('表示名は必須です'); return }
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
      <FormField label="表示名" required>
        <input type="text" className={inputClass} value={form.display_name}
          onChange={e => set('display_name', e.target.value)} placeholder="例：山田 太郎" required />
      </FormField>
      <FormField label="部署">
        <input type="text" className={inputClass} value={form.dept}
          onChange={e => set('dept', e.target.value)} placeholder="例：営業部" />
      </FormField>
      <FormField label="メールアドレス">
        <input type="email" className={inputClass} value={form.email}
          onChange={e => set('email', e.target.value)} placeholder="例：yamada@example.com" />
      </FormField>
      <FormField label="ロール" required>
        <select className={inputClass} value={form.role} onChange={e => set('role', e.target.value as 'general' | 'admin')}>
          <option value="general">一般</option>
          <option value="admin">管理者</option>
        </select>
      </FormField>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={saving}>{saving ? '保存中...' : submitLabel}</Button>
      </div>
    </form>
  )
}

const EMPTY: UserFormData = { display_name: '', dept: '', email: '', role: 'general' }

export default function Users() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterRole, setFilterRole] = useState<string>('all')
  const [filterKeyword, setFilterKeyword] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<User | null>(null)

  const load = () =>
    usersApi.getAll()
      .then(setUsers)
      .catch(() => setError('データの取得に失敗しました'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let result = [...users].sort((a, b) => a.user_id - b.user_id)
    if (filterRole !== 'all') result = result.filter(u => u.role === filterRole)
    if (filterKeyword.trim()) {
      const kw = filterKeyword.toLowerCase()
      result = result.filter(u =>
        (u.display_name).toLowerCase().includes(kw) ||
        (u.dept ?? '').toLowerCase().includes(kw) ||
        (u.email ?? '').toLowerCase().includes(kw)
      )
    }
    return result
  }, [users, filterRole, filterKeyword])

  const handleCreate = async (data: UserFormData) => {
    const payload = {
      display_name: data.display_name,
      dept: data.dept || undefined,
      email: data.email || undefined,
      role: data.role,
    }
    await usersApi.create(payload as Omit<User, 'user_id'>)
    setShowCreate(false)
    setLoading(true)
    load()
  }

  const handleEdit = async (data: UserFormData) => {
    if (!editTarget) return
    await usersApi.update(editTarget.user_id, {
      display_name: data.display_name,
      dept: data.dept || undefined,
      email: data.email || undefined,
      role: data.role,
    })
    setUsers(prev => prev.map(u => u.user_id === editTarget.user_id ? { ...u, ...data } : u))
    setEditTarget(null)
  }

  const handleDelete = async (user: User) => {
    if (!window.confirm(`${user.display_name} を削除しますか？`)) return
    await usersApi.delete(user.user_id)
    setUsers(prev => prev.filter(u => u.user_id !== user.user_id))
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
        <h2 className="text-2xl font-bold text-gray-800">ユーザー管理</h2>
        <Button onClick={() => setShowCreate(true)}>+ ユーザー登録</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="全ユーザー" value={users.length} color="blue" />
        <StatCard label="管理者" value={users.filter(u => u.role === 'admin').length} color="yellow" />
        <StatCard label="一般" value={users.filter(u => u.role === 'general').length} color="green" />
      </div>

      <div className="flex flex-wrap gap-3">
        <input type="text" placeholder="名前・部署・メールで検索..."
          value={filterKeyword} onChange={e => setFilterKeyword(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select value={filterRole} onChange={e => setFilterRole(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="all">すべてのロール</option>
          <option value="admin">管理者</option>
          <option value="general">一般</option>
        </select>
        {(filterRole !== 'all' || filterKeyword) && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterRole('all'); setFilterKeyword('') }}>
            フィルタ解除
          </Button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs text-gray-400">
          {filtered.length} 件 {filtered.length !== users.length && `/ 全 ${users.length} 件`}
        </div>
        {filtered.length === 0 ? (
          <p className="py-16 text-center text-gray-400 text-sm">該当するユーザーがいません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">ID</th>
                  <th className="px-5 py-3 text-left">表示名</th>
                  <th className="px-5 py-3 text-left">部署</th>
                  <th className="px-5 py-3 text-left">メール</th>
                  <th className="px-5 py-3 text-left">ロール</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(user => (
                  <tr key={user.user_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-gray-400">#{user.user_id}</td>
                    <td className="px-5 py-3 font-medium text-gray-800">{user.display_name}</td>
                    <td className="px-5 py-3 text-gray-600">{user.dept || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3 text-gray-600">{user.email || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3">
                      <Badge variant={user.role === 'admin' ? 'yellow' : 'gray'}>
                        {user.role === 'admin' ? '管理者' : '一般'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditTarget(user)}>編集</Button>
                        <Button variant="ghost" size="sm"
                          onClick={() => handleDelete(user)}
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
        <Modal title="ユーザー登録" onClose={() => setShowCreate(false)}>
          <UserForm initial={EMPTY} onSubmit={handleCreate} onCancel={() => setShowCreate(false)} submitLabel="登録" />
        </Modal>
      )}

      {editTarget && (
        <Modal title={`ユーザー #${editTarget.user_id} 編集`} onClose={() => setEditTarget(null)}>
          <UserForm
            initial={{ display_name: editTarget.display_name, dept: editTarget.dept ?? '', email: editTarget.email ?? '', role: editTarget.role }}
            onSubmit={handleEdit}
            onCancel={() => setEditTarget(null)}
            submitLabel="保存"
          />
        </Modal>
      )}
    </div>
  )
}
