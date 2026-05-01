import { NavLink } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'ダッシュボード' },
  { to: '/loans', label: '貸出管理' },
  { to: '/equipment', label: '機材管理' },
  { to: '/users', label: 'ユーザー' },
  { to: '/parties', label: '相手先' },
  { to: '/maintenance', label: 'メンテナンス' },
  { to: '/locations', label: '場所管理' },
  { to: '/reports',   label: 'レポート' },
]

export default function Sidebar() {
  return (
    <aside className="w-56 shrink-0 bg-gray-900 text-white min-h-screen flex flex-col">
      <div className="px-4 py-5 border-b border-gray-700">
        <h1 className="text-lg font-bold">Rental Kun</h1>
      </div>
      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-300 hover:bg-gray-700 hover:text-white'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
