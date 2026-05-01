import { useEffect, useState, useMemo } from 'react'
import { loansApi } from '../api/loans'
import { partiesApi } from '../api/users'
import { locationsApi } from '../api/locations'
import { ticketsApi } from '../api/maintenance'
import { statusesApi } from '../api/statuses'
import type { Loan, Party, AddressLocation, MaintenanceTicket, RequestStatus } from '../types'
import StatCard from '../components/ui/StatCard'

type Tab = 'monthly' | 'party' | 'maintenance' | 'location'

const MONTHS = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月']

// ── Shared helpers ──────────────────────────────────────────────────────────

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-100 rounded-full h-1.5 min-w-[60px]">
        <div className="h-1.5 rounded-full bg-blue-400 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-500 w-5 text-right tabular-nums">{value}</span>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-sm font-semibold text-gray-700 mb-3">{children}</h3>
}

function EmptyRow({ cols }: { cols: number }) {
  return (
    <tr>
      <td colSpan={cols} className="px-5 py-10 text-center text-gray-400 text-sm">データがありません</td>
    </tr>
  )
}

// ── Monthly / Annual tab ─────────────────────────────────────────────────────

interface MonthlyTabProps {
  loans: Loan[]
  approvedIds: Set<number>
  returnedId: number | undefined
  cancelledIds: Set<number>
}

function MonthlyTab({ loans, approvedIds, returnedId, cancelledIds }: MonthlyTabProps) {
  const years = useMemo(() => {
    const ys = new Set(loans.map(l => new Date(l.start_dt).getFullYear()))
    ys.add(new Date().getFullYear())
    return [...ys].sort((a, b) => b - a)
  }, [loans])

  const [year, setYear] = useState(() => new Date().getFullYear())

  const monthlyData = useMemo(() => {
    type Row = { total: number; approved: number; returned: number; cancelled: number }
    const m: Record<number, Row> = {}
    loans
      .filter(l => new Date(l.start_dt).getFullYear() === year)
      .forEach(l => {
        const mo = new Date(l.start_dt).getMonth()
        if (!m[mo]) m[mo] = { total: 0, approved: 0, returned: 0, cancelled: 0 }
        m[mo].total++
        if (approvedIds.has(l.request_status_id))  m[mo].approved++
        if (returnedId !== undefined && l.request_status_id === returnedId) m[mo].returned++
        if (cancelledIds.has(l.request_status_id)) m[mo].cancelled++
      })
    return m
  }, [loans, year, approvedIds, returnedId, cancelledIds])

  const maxCount = useMemo(
    () => Math.max(...Object.values(monthlyData).map(d => d.total), 1),
    [monthlyData]
  )

  const totals = useMemo(
    () => Object.values(monthlyData).reduce(
      (acc, d) => ({ total: acc.total + d.total, approved: acc.approved + d.approved, returned: acc.returned + d.returned, cancelled: acc.cancelled + d.cancelled }),
      { total: 0, approved: 0, returned: 0, cancelled: 0 }
    ),
    [monthlyData]
  )

  const annualRows = useMemo(
    () => years.map(y => {
      const ls = loans.filter(l => new Date(l.start_dt).getFullYear() === y)
      return {
        year: y,
        total: ls.length,
        returned: returnedId !== undefined ? ls.filter(l => l.request_status_id === returnedId).length : 0,
        cancelled: ls.filter(l => cancelledIds.has(l.request_status_id)).length,
      }
    }),
    [loans, years, returnedId, cancelledIds]
  )
  const maxAnnual = Math.max(...annualRows.map(r => r.total), 1)

  return (
    <div className="space-y-8">
      {/* Monthly */}
      <div>
        <div className="flex items-center gap-3 mb-3">
          <SectionTitle>月次集計</SectionTitle>
          <select
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            className="rounded-lg border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 -mt-3"
          >
            {years.map(y => <option key={y} value={y}>{y}年</option>)}
          </select>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 text-left">月</th>
                <th className="px-5 py-3 text-right">依頼件数</th>
                <th className="px-5 py-3 text-right">承認数</th>
                <th className="px-5 py-3 text-right">返却済</th>
                <th className="px-5 py-3 text-right">取消</th>
                <th className="px-5 py-3 text-left w-36">推移</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MONTHS.map((label, i) => {
                const d = monthlyData[i] ?? { total: 0, approved: 0, returned: 0, cancelled: 0 }
                return (
                  <tr key={i} className={d.total > 0 ? 'hover:bg-gray-50' : ''}>
                    <td className={`px-5 py-2.5 font-medium ${d.total === 0 ? 'text-gray-300' : ''}`}>{label}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{d.total > 0 ? d.total : <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-green-600">{d.approved > 0 ? d.approved : <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-blue-600">{d.returned > 0 ? d.returned : <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-red-400">{d.cancelled > 0 ? d.cancelled : <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-2.5">{d.total > 0 && <Bar value={d.total} max={maxCount} />}</td>
                  </tr>
                )
              })}
              <tr className="bg-gray-50 font-semibold text-gray-700 border-t-2 border-gray-200">
                <td className="px-5 py-2.5">合計</td>
                <td className="px-5 py-2.5 text-right tabular-nums">{totals.total}</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-green-600">{totals.approved}</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-blue-600">{totals.returned}</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-red-400">{totals.cancelled}</td>
                <td className="px-5 py-2.5"></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-400 mt-2">※ 売上集計は機材単価データが必要なため現在未対応</p>
      </div>

      {/* Annual */}
      <div>
        <SectionTitle>年次サマリー</SectionTitle>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 text-left">年度</th>
                <th className="px-5 py-3 text-right">依頼件数</th>
                <th className="px-5 py-3 text-right">返却済</th>
                <th className="px-5 py-3 text-right">取消</th>
                <th className="px-5 py-3 text-left w-36">推移</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {annualRows.length === 0
                ? <EmptyRow cols={5} />
                : annualRows.map(({ year: y, total, returned, cancelled }) => (
                  <tr key={y} className={total > 0 ? 'hover:bg-gray-50' : ''}>
                    <td className={`px-5 py-2.5 font-medium ${total === 0 ? 'text-gray-300' : ''}`}>{y}年</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{total || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-blue-600">{returned || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-red-400">{cancelled || <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-2.5">{total > 0 && <Bar value={total} max={maxAnnual} />}</td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ── Party tab ────────────────────────────────────────────────────────────────

interface PartyTabProps {
  loans: Loan[]
  parties: Party[]
  returnedId: number | undefined
}

function PartyTab({ loans, parties, returnedId }: PartyTabProps) {
  const data = useMemo(() => {
    const partyMap = new Map(parties.map(p => [p.party_id, p]))
    const counts = new Map<number, { total: number; returned: number; lastDt: string }>()
    loans.forEach(l => {
      const prev = counts.get(l.borrower_party_id) ?? { total: 0, returned: 0, lastDt: '' }
      counts.set(l.borrower_party_id, {
        total: prev.total + 1,
        returned: prev.returned + (returnedId !== undefined && l.request_status_id === returnedId ? 1 : 0),
        lastDt: l.start_dt > prev.lastDt ? l.start_dt : prev.lastDt,
      })
    })
    return [...counts.entries()]
      .flatMap(([pid, stats]) => {
        const party = partyMap.get(pid)
        return party ? [{ party, ...stats }] : []
      })
      .sort((a, b) => b.total - a.total)
  }, [loans, parties, returnedId])

  const maxCount = Math.max(...data.map(d => d.total), 1)

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
          <tr>
            <th className="px-5 py-3 text-left">相手先</th>
            <th className="px-5 py-3 text-left">種別</th>
            <th className="px-5 py-3 text-right">依頼件数</th>
            <th className="px-5 py-3 text-right">返却済</th>
            <th className="px-5 py-3 text-left">最終利用日</th>
            <th className="px-5 py-3 text-left w-36">割合</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {data.length === 0
            ? <EmptyRow cols={6} />
            : data.map(({ party, total, returned, lastDt }) => (
              <tr key={party.party_id} className="hover:bg-gray-50">
                <td className="px-5 py-3 font-medium text-gray-800">{party.name}</td>
                <td className="px-5 py-3 text-gray-500 text-xs">{party.party_type === 'org' ? '組織' : '個人'}</td>
                <td className="px-5 py-3 text-right tabular-nums font-medium">{total}</td>
                <td className="px-5 py-3 text-right tabular-nums text-blue-600">{returned}</td>
                <td className="px-5 py-3 text-gray-500 text-xs">{lastDt ? lastDt.slice(0, 10) : '—'}</td>
                <td className="px-5 py-3"><Bar value={total} max={maxCount} /></td>
              </tr>
            ))
          }
        </tbody>
      </table>
    </div>
  )
}

// ── Maintenance tab ──────────────────────────────────────────────────────────

const TICKET_STATUS_STYLE: Record<string, string> = {
  '受付中': 'bg-yellow-50 text-yellow-700',
  '対応中': 'bg-blue-50 text-blue-700',
  '完了':   'bg-green-50 text-green-700',
  '取消':   'bg-gray-100 text-gray-500',
}

function MaintenanceTab({ tickets }: { tickets: MaintenanceTicket[] }) {
  const byStatus = useMemo(() => {
    const m: Record<string, number> = {}
    tickets.forEach(t => { m[t.status] = (m[t.status] ?? 0) + 1 })
    return m
  }, [tickets])

  const byType = useMemo(() => {
    const m: Record<string, number> = {}
    tickets.forEach(t => { m[t.ticket_type] = (m[t.ticket_type] ?? 0) + 1 })
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [tickets])

  const active = useMemo(
    () => tickets
      .filter(t => t.status === '受付中' || t.status === '対応中')
      .sort((a, b) => b.ticket_id - a.ticket_id),
    [tickets]
  )

  const maxTypeCount = Math.max(...byType.map(([, c]) => c), 1)

  return (
    <div className="space-y-8">
      {/* Status summary */}
      <div>
        <SectionTitle>ステータス別集計</SectionTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(['受付中', '対応中', '完了', '取消'] as const).map(s => (
            <div key={s} className="bg-white rounded-xl border border-gray-200 px-4 py-4 text-center">
              <p className={`text-3xl font-bold ${byStatus[s] ?? 0 > 0 ? 'text-gray-800' : 'text-gray-300'}`}>
                {byStatus[s] ?? 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">{s}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Type breakdown */}
      <div>
        <SectionTitle>種別内訳</SectionTitle>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 text-left">種別</th>
                <th className="px-5 py-3 text-right">件数</th>
                <th className="px-5 py-3 text-left w-48">割合</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {byType.length === 0
                ? <EmptyRow cols={3} />
                : byType.map(([type, count]) => (
                  <tr key={type} className="hover:bg-gray-50">
                    <td className="px-5 py-2.5 text-gray-700">{type}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{count}</td>
                    <td className="px-5 py-2.5"><Bar value={count} max={maxTypeCount} /></td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>

      {/* Active tickets */}
      <div>
        <SectionTitle>対応中チケット（受付中・対応中）</SectionTitle>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 text-left">ID</th>
                <th className="px-5 py-3 text-left">機材 ID</th>
                <th className="px-5 py-3 text-left">種別</th>
                <th className="px-5 py-3 text-left">ステータス</th>
                <th className="px-5 py-3 text-left">概要</th>
                <th className="px-5 py-3 text-left">開始日</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {active.length === 0
                ? <EmptyRow cols={6} />
                : active.map(t => (
                  <tr key={t.ticket_id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-gray-400">#{t.ticket_id}</td>
                    <td className="px-5 py-3 font-mono text-gray-600">#{t.item_id}</td>
                    <td className="px-5 py-3 text-gray-700">{t.ticket_type}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${TICKET_STATUS_STYLE[t.status] ?? 'bg-gray-100 text-gray-500'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-500 max-w-[200px] truncate">{t.description ?? '—'}</td>
                    <td className="px-5 py-3 text-gray-500 text-xs">{t.start_dt?.slice(0, 10) ?? '—'}</td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ── Location tab ─────────────────────────────────────────────────────────────

function LocationTab({ loans, locations }: { loans: Loan[]; locations: AddressLocation[] }) {
  const data = useMemo(() => {
    const locMap = new Map(locations.map(l => [l.location_id, l]))
    const counts = new Map<number, { pickup: number; returnCount: number }>()

    const bump = (id: number | undefined | null, key: 'pickup' | 'returnCount') => {
      if (!id) return
      const prev = counts.get(id) ?? { pickup: 0, returnCount: 0 }
      counts.set(id, { ...prev, [key]: prev[key] + 1 })
    }

    loans.forEach(l => {
      bump(l.pickup_location_id, 'pickup')
      bump(l.return_location_id, 'returnCount')
    })

    return [...counts.entries()]
      .flatMap(([lid, stats]) => {
        const location = locMap.get(lid)
        return location ? [{ location, ...stats, total: stats.pickup + stats.returnCount }] : []
      })
      .sort((a, b) => b.total - a.total)
  }, [loans, locations])

  const maxTotal = Math.max(...data.map(d => d.total), 1)

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
          <tr>
            <th className="px-5 py-3 text-left">場所</th>
            <th className="px-5 py-3 text-left">種別</th>
            <th className="px-5 py-3 text-right">受渡件数</th>
            <th className="px-5 py-3 text-right">返却件数</th>
            <th className="px-5 py-3 text-right">合計</th>
            <th className="px-5 py-3 text-left w-36">割合</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {data.length === 0
            ? <EmptyRow cols={6} />
            : data.map(({ location, pickup, returnCount, total }) => (
              <tr key={location.location_id} className="hover:bg-gray-50">
                <td className="px-5 py-3 font-medium text-gray-800">{location.name}</td>
                <td className="px-5 py-3 text-gray-500 text-xs">{location.kind ?? '—'}</td>
                <td className="px-5 py-3 text-right tabular-nums">{pickup}</td>
                <td className="px-5 py-3 text-right tabular-nums">{returnCount}</td>
                <td className="px-5 py-3 text-right tabular-nums font-medium">{total}</td>
                <td className="px-5 py-3"><Bar value={total} max={maxTotal} /></td>
              </tr>
            ))
          }
        </tbody>
      </table>
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────

const TABS: [Tab, string][] = [
  ['monthly',     '月次・年次集計'],
  ['party',       '相手先別'],
  ['maintenance', 'メンテナンス'],
  ['location',    'サイト別'],
]

export default function Reports() {
  const [tab, setTab] = useState<Tab>('monthly')
  const [loans, setLoans] = useState<Loan[]>([])
  const [parties, setParties] = useState<Party[]>([])
  const [locations, setLocations] = useState<AddressLocation[]>([])
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([])
  const [statuses, setStatuses] = useState<RequestStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      loansApi.getAll(),
      partiesApi.getAll(),
      locationsApi.getAll(),
      ticketsApi.getAll(),
      statusesApi.getRequestStatuses(),
    ])
      .then(([l, p, loc, t, s]) => {
        setLoans(l); setParties(p); setLocations(loc); setTickets(t); setStatuses(s)
      })
      .catch(() => setError('データの取得に失敗しました'))
      .finally(() => setLoading(false))
  }, [])

  // ステータス名 → ID のマップ（DBのID順序に依存しない）
  const statusByName = useMemo(
    () => new Map(statuses.map(s => [s.name, s.request_status_id])),
    [statuses]
  )

  const approvedIds  = useMemo(() => new Set(['承認済', '貸出中', '返却済'].map(n => statusByName.get(n)).filter((id): id is number => id !== undefined)), [statusByName])
  const cancelledIds = useMemo(() => new Set(['却下', '取消'].map(n => statusByName.get(n)).filter((id): id is number => id !== undefined)), [statusByName])
  const returnedId   = statusByName.get('返却済')
  const activeId     = statusByName.get('貸出中')

  const activeLoans   = useMemo(() => activeId !== undefined ? loans.filter(l => l.request_status_id === activeId) : [], [loans, activeId])
  const activeTickets = useMemo(() => tickets.filter(t => ['受付中', '対応中'].includes(t.status)), [tickets])
  const thisMonth     = useMemo(() => {
    const now = new Date()
    return loans.filter(l => {
      const d = new Date(l.start_dt)
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    })
  }, [loans])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400 text-sm">読み込み中...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 p-6 text-red-700 text-sm">{error}</div>
    )
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">レポート</h2>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="総依頼件数"   value={loans.length}                                         color="blue"   />
        <StatCard label="現在貸出中"   value={activeLoans.length}                                   color="yellow" />
        <StatCard label="今月の依頼"   value={thisMonth.length}                                     color="green"  />
        <StatCard label="対応中メンテ" value={activeTickets.length} color={activeTickets.length > 0 ? 'red' : 'gray'} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === key
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'monthly'     && <MonthlyTab loans={loans} approvedIds={approvedIds} returnedId={returnedId} cancelledIds={cancelledIds} />}
      {tab === 'party'       && <PartyTab loans={loans} parties={parties} returnedId={returnedId} />}
      {tab === 'maintenance' && <MaintenanceTab tickets={tickets} />}
      {tab === 'location'    && <LocationTab loans={loans} locations={locations} />}
    </div>
  )
}
