import { useEffect, useState, useMemo } from 'react'
import { equipmentApi, equipmentTypesApi } from '../api/equipment'
import type { EquipmentItem, EquipmentType } from '../types'
import { EQUIPMENT_STATUS } from '../types/constants'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import EquipmentCreateForm from '../components/equipment/EquipmentCreateForm'
import EquipmentEditForm from '../components/equipment/EquipmentEditForm'
import EquipmentTypesTab from '../components/equipment/EquipmentTypesTab'

type PageTab = 'items' | 'types'

export default function Equipment() {
  const [pageTab, setPageTab] = useState<PageTab>('items')
  const [items, setItems] = useState<EquipmentItem[]>([])
  const [types, setTypes] = useState<EquipmentType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterKeyword, setFilterKeyword] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<EquipmentItem | null>(null)

  const typeMap = useMemo(() => new Map(types.map(t => [t.type_id, t])), [types])
  const itemCountByType = useMemo(() => {
    const m = new Map<number, number>()
    items.forEach(i => m.set(i.type_id, (m.get(i.type_id) ?? 0) + 1))
    return m
  }, [items])

  const load = () =>
    Promise.all([equipmentApi.getAll(), equipmentTypesApi.getAll()])
      .then(([i, t]) => { setItems(i); setTypes(t) })
      .catch(() => setError('データの取得に失敗しました'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let result = [...items].sort((a, b) => a.item_id - b.item_id)
    if (filterStatus !== 'all') {
      result = result.filter(i => String(i.equipment_status_id) === filterStatus)
    }
    if (filterType !== 'all') {
      result = result.filter(i => String(i.type_id) === filterType)
    }
    if (filterKeyword.trim()) {
      const kw = filterKeyword.toLowerCase()
      result = result.filter(i => {
        const typeName = typeMap.get(i.type_id)?.type_name ?? ''
        return (
          String(i.item_id).includes(kw) ||
          (i.asset_no ?? '').toLowerCase().includes(kw) ||
          (i.serial_no ?? '').toLowerCase().includes(kw) ||
          typeName.toLowerCase().includes(kw)
        )
      })
    }
    return result
  }, [items, filterStatus, filterType, filterKeyword, typeMap])

  const handleCreate = async (data: Parameters<typeof equipmentApi.create>[0]) => {
    await equipmentApi.create(data)
    setShowCreate(false)
    setLoading(true)
    load()
  }

  const handleEdit = async (data: { equipment_status_id?: number; note?: string }) => {
    if (!editTarget) return
    await equipmentApi.update(editTarget.item_id, data)
    setItems(prev =>
      prev.map(i => i.item_id === editTarget.item_id ? { ...i, ...data } : i)
    )
    setEditTarget(null)
  }

  const handleDelete = async (item: EquipmentItem) => {
    const label = item.asset_no ? `資産番号 ${item.asset_no}` : `機材 #${item.item_id}`
    if (!window.confirm(`${label} を削除しますか？`)) return
    await equipmentApi.delete(item.item_id)
    setItems(prev => prev.filter(i => i.item_id !== item.item_id))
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

  const countByStatus = (id: number) => items.filter(i => i.equipment_status_id === id).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">機材管理</h2>
        {pageTab === 'items' && (
          <Button onClick={() => setShowCreate(true)}>+ 機材登録</Button>
        )}
      </div>

      {/* Page tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {([['items', '機材一覧'], ['types', '機材種類']] as [PageTab, string][]).map(([key, label]) => (
          <button key={key} onClick={() => setPageTab(key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              pageTab === key
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {label}
            {key === 'types' && (
              <span className="ml-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500">
                {types.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Types tab */}
      {pageTab === 'types' && (
        <EquipmentTypesTab
          types={types}
          itemCountByType={itemCountByType}
          onTypesChange={setTypes}
        />
      )}

      {/* Items tab content (hidden when types tab active) */}
      {pageTab === 'items' && (<>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="全機材"   value={items.length}          color="blue"   />
        <StatCard label="利用可"   value={countByStatus(1)}      color="green"  />
        <StatCard label="貸出中"   value={countByStatus(2)}      color="yellow" />
        <StatCard
          label="要注意"
          value={countByStatus(3) + countByStatus(4) + countByStatus(5)}
          sub="故障・修理中・点検中"
          color={countByStatus(3) > 0 ? 'red' : 'gray'}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="ID・資産番号・シリアル・種類で検索..."
          value={filterKeyword}
          onChange={e => setFilterKeyword(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">すべてのステータス</option>
          {Object.entries(EQUIPMENT_STATUS).map(([id, s]) => (
            <option key={id} value={id}>{s.label}</option>
          ))}
        </select>
        <select
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">すべての種類</option>
          {types.map(t => (
            <option key={t.type_id} value={String(t.type_id)}>{t.type_name}</option>
          ))}
        </select>
        {(filterStatus !== 'all' || filterType !== 'all' || filterKeyword) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setFilterStatus('all'); setFilterType('all'); setFilterKeyword('') }}
          >
            フィルタ解除
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs text-gray-400">
          {filtered.length} 件 {filtered.length !== items.length && `/ 全 ${items.length} 件`}
        </div>

        {filtered.length === 0 ? (
          <p className="py-16 text-center text-gray-400 text-sm">該当する機材がありません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">ID</th>
                  <th className="px-5 py-3 text-left">種類</th>
                  <th className="px-5 py-3 text-left">資産番号</th>
                  <th className="px-5 py-3 text-left">シリアル番号</th>
                  <th className="px-5 py-3 text-left">ステータス</th>
                  <th className="px-5 py-3 text-left">備考</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(item => {
                  const status = EQUIPMENT_STATUS[item.equipment_status_id]
                  const type = typeMap.get(item.type_id)
                  return (
                    <tr key={item.item_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3 font-mono text-gray-400">#{item.item_id}</td>
                      <td className="px-5 py-3 text-gray-700">
                        <div>{type?.type_name ?? `type#${item.type_id}`}</div>
                        {(type?.maker || type?.model) && (
                          <div className="text-xs text-gray-400">
                            {[type.maker, type.model].filter(Boolean).join(' ')}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono text-gray-600">
                        {item.asset_no || <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-5 py-3 font-mono text-gray-600">
                        {item.serial_no || <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-5 py-3">
                        {status
                          ? <Badge variant={status.color}>{status.label}</Badge>
                          : <Badge>ID:{item.equipment_status_id}</Badge>
                        }
                      </td>
                      <td className="px-5 py-3 text-gray-500 max-w-[180px] truncate">
                        {item.note || <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditTarget(item)}
                          >
                            編集
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(item)}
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
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <Modal title="機材登録" onClose={() => setShowCreate(false)}>
          {types.length === 0 ? (
            <p className="text-sm text-yellow-700 bg-yellow-50 rounded-lg p-4">
              機材種類が登録されていません。先に種類を追加してください。
            </p>
          ) : (
            <EquipmentCreateForm
              types={types}
              onSubmit={handleCreate}
              onCancel={() => setShowCreate(false)}
            />
          )}
        </Modal>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <Modal
          title={`機材 #${editTarget.item_id} 編集`}
          onClose={() => setEditTarget(null)}
        >
          <EquipmentEditForm
            item={editTarget}
            onSubmit={handleEdit}
            onCancel={() => setEditTarget(null)}
          />
        </Modal>
      )}
      </>)}
    </div>
  )
}
