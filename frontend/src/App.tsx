import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Dashboard from './pages/Dashboard'
import Loans from './pages/Loans'
import Equipment from './pages/Equipment'
import Users from './pages/Users'
import Parties from './pages/Parties'
import Maintenance from './pages/Maintenance'
import Locations from './pages/Locations'
import Reports from './pages/Reports'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="loans" element={<Loans />} />
          <Route path="equipment" element={<Equipment />} />
          <Route path="users" element={<Users />} />
          <Route path="parties" element={<Parties />} />
          <Route path="maintenance" element={<Maintenance />} />
          <Route path="locations" element={<Locations />} />
          <Route path="reports" element={<Reports />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
