import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loansApi } from '../api/loans'
import { equipmentApi } from '../api/equipment'
import { usersApi } from '../api/users'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import type { Loan, EquipmentItem, User } from '../types'
import { REQUEST_STATUS, ACTIVE_STATUS_IDS } from '../types/constants'

interface MaintenanceTicket {
  ticket_id: number
  status: string
}

export default function Dashboard() {
  const [loans, setLoans] = useState<Loan[]>([])
  const [equipment, setEquipment] = useState<EquipmentItem[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      loansApi.getAll(),
      equipmentApi.getAll(),
      usersApi.getAll(),
      fetch(`${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'}/api/maintenance/tickets`)
        .then(r => r.json() as Promise<MaintenanceTicket[]>),
    ])
      .then(([l, e, u, t]) => {
        setLoans(l)
        setEquipment(e)
        setUsers(u)
        setTickets(t)
      })
      .catch(() => setError('データの取得に失敗しました。バックエンドが起動しているか確認してください。'))
      .finally(() => setLoading(false))
  }, [])

  const activeLoans = loans.filter(l => ACTIVE_STATUS_IDS.has(l.request_status_id))
  const availableEquipment = equipment.filter(e => e.equipment_status_id === 1)
  const openTickets = tickets.filter(t => t.status !== '完了' && t.status !== '取消')
  const recentLoans = [...loans].sort((a, b) => b.loan_id - a.loan_id).slice(0, 8)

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
    <div className="space-y-8">
      <h2 className="text-2xl font-bold text-gray-800">ダッシュボード</h2>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="アクティブな貸出"
          value={activeLoans.length}
          sub={`全 ${loans.length} 件`}
          color="blue"
        />
        <StatCard
          label="利用可能な機材"
          value={availableEquipment.length}
          sub={`全 ${equipment.length} 台`}
          color="green"
        />
        <StatCard
          label="登録ユーザー"
          value={users.length}
          color="yellow"
        />
        <StatCard
          label="未完了メンテ"
          value={openTickets.length}
          sub={`全 ${tickets.length} 件`}
          color={openTickets.length > 0 ? 'red' : 'green'}
        />
      </div>

      {/* Recent Loans */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-700">最近の貸出</h3>
          <Link to="/loans" className="text-sm text-blue-600 hover:underline">
            すべて見る →
          </Link>
        </div>

        {recentLoans.length === 0 ? (
          <p className="px-5 py-8 text-center text-gray-400 text-sm">貸出データがありません</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 text-left">ID</th>
                <th className="px-5 py-3 text-left">開始日</th>
                <th className="px-5 py-3 text-left">終了日</th>
                <th className="px-5 py-3 text-left">申請者</th>
                <th className="px-5 py-3 text-left">ステータス</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentLoans.map(loan => {
                const status = REQUEST_STATUS[loan.request_status_id]
                return (
                  <tr key={loan.loan_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-gray-500">#{loan.loan_id}</td>
                    <td className="px-5 py-3 text-gray-700">{loan.start_dt.slice(0, 10)}</td>
                    <td className="px-5 py-3 text-gray-700">{loan.end_dt.slice(0, 10)}</td>
                    <td className="px-5 py-3 text-gray-700">
                      ユーザー #{loan.requester_user_id}
                    </td>
                    <td className="px-5 py-3">
                      {status ? (
                        <Badge variant={status.color}>{status.label}</Badge>
                      ) : (
                        <Badge>ID:{loan.request_status_id}</Badge>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Equipment Overview */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-700">機材概況</h3>
          <Link to="/equipment" className="text-sm text-blue-600 hover:underline">
            すべて見る →
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-px bg-gray-100">
          {[
            { label: '利用可',   count: equipment.filter(e => e.equipment_status_id === 1).length, color: 'text-green-600' },
            { label: '貸出中',   count: equipment.filter(e => e.equipment_status_id === 2).length, color: 'text-blue-600' },
            { label: '故障',     count: equipment.filter(e => e.equipment_status_id === 3).length, color: 'text-red-600' },
            { label: '修理中',   count: equipment.filter(e => e.equipment_status_id === 4).length, color: 'text-yellow-600' },
            { label: '点検中',   count: equipment.filter(e => e.equipment_status_id === 5).length, color: 'text-yellow-600' },
            { label: '廃棄',     count: equipment.filter(e => e.equipment_status_id === 6).length, color: 'text-gray-400' },
          ].map(item => (
            <div key={item.label} className="bg-white px-5 py-4">
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.count}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
