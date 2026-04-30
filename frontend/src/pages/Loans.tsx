import { useEffect, useState, useMemo } from 'react'
import { loansApi } from '../api/loans'
import { usersApi, partiesApi } from '../api/users'
import type { Loan, User, Party, LoanCreate } from '../types'
import { REQUEST_STATUS, ACTIVE_STATUS_IDS } from '../types/constants'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import LoanForm from '../components/loans/LoanForm'
import LoanDetailModal from '../components/loans/LoanDetailModal'

export default function Loans() {
  const [loans, setLoans] = useState<Loan[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [parties, setParties] = useState<Party[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterKeyword, setFilterKeyword] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [detailTarget, setDetailTarget] = useState<Loan | null>(null)

  const userMap = useMemo(() => new Map(users.map(u => [u.user_id, u])), [users])
  const partyMap = useMemo(() => new Map(parties.map(p => [p.party_id, p])), [parties])

  const load = () =>
    Promise.all([loansApi.getAll(), usersApi.getAll(), partiesApi.getAll()])
      .then(([l, u, p]) => { setLoans(l); setUsers(u); setParties(p) })
      .catch(() => setError('データの取得に失敗しました'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let result = [...loans].sort((a, b) => b.loan_id - a.loan_id)
    if (filterStatus === 'active') {
      result = result.filter(l => ACTIVE_STATUS_IDS.has(l.request_status_id))
    } else if (filterStatus !== 'all') {
      result = result.filter(l => String(l.request_status_id) === filterStatus)
    }
    if (filterKeyword.trim()) {
      const kw = filterKeyword.toLowerCase()
      result = result.filter(l => {
        const user = userMap.get(l.requester_user_id)
        const party = partyMap.get(l.borrower_party_id)
        return (
          String(l.loan_id).includes(kw) ||
          (l.purpose ?? '').toLowerCase().includes(kw) ||
          (user?.display_name ?? '').toLowerCase().includes(kw) ||
          (party?.name ?? '').toLowerCase().includes(kw)
        )
      })
    }
    return result
  }, [loans, filterStatus, filterKeyword, userMap, partyMap])

  const handleCreate = async (data: LoanCreate) => {
    await loansApi.create(data)
    setShowCreate(false)
    setLoading(true)
    load()
  }

  const handleDelete = async (loan: Loan) => {
    const label = `貸出 #${loan.loan_id}`
    if (!window.confirm(`${label} を削除しますか？`)) return
    await loansApi.delete(loan.loan_id)
    setLoans(prev => prev.filter(l => l.loan_id !== loan.loan_id))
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

  const activeCount = loans.filter(l => ACTIVE_STATUS_IDS.has(l.request_status_id)).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">貸出管理</h2>
        <Button onClick={() => setShowCreate(true)}>+ 新規貸出</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="全件数"    value={loans.length}  color="blue" />
        <StatCard label="アクティブ" value={activeCount}   color="green" />
        <StatCard label="返却済"    value={loans.filter(l => l.request_status_id === 5).length} color="gray" />
        <StatCard label="却下・取消" value={loans.filter(l => l.request_status_id === 6 || l.request_status_id === 7).length} color="red" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="ID・目的・申請者・相手先で検索..."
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
          <option value="active">アクティブのみ</option>
          {Object.entries(REQUEST_STATUS).map(([id, s]) => (
            <option key={id} value={id}>{s.label}</option>
          ))}
        </select>
        {(filterStatus !== 'all' || filterKeyword) && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterStatus('all'); setFilterKeyword('') }}>
            フィルタ解除
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs text-gray-400">
          {filtered.length} 件 {filtered.length !== loans.length && `/ 全 ${loans.length} 件`}
        </div>

        {filtered.length === 0 ? (
          <p className="py-16 text-center text-gray-400 text-sm">該当する貸出がありません</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">ID</th>
                  <th className="px-5 py-3 text-left">目的</th>
                  <th className="px-5 py-3 text-left">申請者</th>
                  <th className="px-5 py-3 text-left">借用先</th>
                  <th className="px-5 py-3 text-left">開始日</th>
                  <th className="px-5 py-3 text-left">終了日</th>
                  <th className="px-5 py-3 text-left">ステータス</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(loan => {
                  const status = REQUEST_STATUS[loan.request_status_id]
                  const user = userMap.get(loan.requester_user_id)
                  const party = partyMap.get(loan.borrower_party_id)
                  return (
                    <tr key={loan.loan_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3 font-mono text-gray-400">#{loan.loan_id}</td>
                      <td className="px-5 py-3 text-gray-700 max-w-[160px] truncate">
                        {loan.purpose || <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-5 py-3 text-gray-700">
                        {user ? user.display_name : `#${loan.requester_user_id}`}
                      </td>
                      <td className="px-5 py-3 text-gray-700">
                        {party ? party.name : `#${loan.borrower_party_id}`}
                      </td>
                      <td className="px-5 py-3 text-gray-600">{loan.start_dt.slice(0, 10)}</td>
                      <td className="px-5 py-3 text-gray-600">{loan.end_dt.slice(0, 10)}</td>
                      <td className="px-5 py-3">
                        {status
                          ? <Badge variant={status.color}>{status.label}</Badge>
                          : <Badge>ID:{loan.request_status_id}</Badge>
                        }
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailTarget(loan)}
                          >
                            詳細
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(loan)}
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

      {/* Detail Modal */}
      {detailTarget && (
        <LoanDetailModal
          loan={detailTarget}
          users={users}
          parties={parties}
          onClose={() => setDetailTarget(null)}
          onUpdate={updated => {
            setLoans(prev => prev.map(l => l.loan_id === updated.loan_id ? updated : l))
            setDetailTarget(updated)
          }}
        />
      )}

      {/* Create Modal */}
      {showCreate && (
        <Modal title="新規貸出作成" onClose={() => setShowCreate(false)}>
          {users.length === 0 || parties.length === 0 ? (
            <p className="text-sm text-yellow-700 bg-yellow-50 rounded-lg p-4">
              ユーザーと相手先を先に登録してください。
            </p>
          ) : (
            <LoanForm
              users={users}
              parties={parties}
              onSubmit={handleCreate}
              onCancel={() => setShowCreate(false)}
            />
          )}
        </Modal>
      )}
    </div>
  )
}
