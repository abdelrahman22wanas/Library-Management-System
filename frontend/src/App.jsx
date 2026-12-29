import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import DashboardPage from './pages/DashboardPage'
import BooksPage from './pages/BooksPage'
import UsersPage from './pages/UsersPage'
import LoansPage from './pages/LoansPage'
import { isDemo } from './api/client'

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      {isDemo && (
        <p className="bg-amber-50 text-amber-800 text-sm text-center px-4 py-2">
          Demo mode: sample data, and your changes stay in this browser.
        </p>
      )}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/books" element={<BooksPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/loans" element={<LoansPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
