import { BrowserRouter, Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import DashboardPage from './pages/DashboardPage'
import PlaceholderPage from './pages/PlaceholderPage'
import ComponentsDemoPage from './pages/ComponentsDemoPage'
import LoginPage from './pages/LoginPage'
import ProtectedRoute from './components/ProtectedRoute'
import ToastProvider from './context/ToastProvider'
import AuthProvider from './context/AuthProvider'

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<MainLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route
                  path="/tenders"
                  element={<PlaceholderPage title="Tenders" description="Manage tenders, statuses and deadlines." />}
                />
                <Route
                  path="/awards"
                  element={<PlaceholderPage title="Awards & Work Orders" description="Record tender awards and work orders." />}
                />
                <Route
                  path="/projects"
                  element={<PlaceholderPage title="Projects" description="Manage projects and assignments." />}
                />
                <Route
                  path="/milestones"
                  element={<PlaceholderPage title="Milestones" description="Track project milestones and progress." />}
                />
                <Route
                  path="/employees"
                  element={<PlaceholderPage title="Employees" description="Manage employees and accounts." />}
                />
                <Route
                  path="/reports"
                  element={<PlaceholderPage title="Reports" description="Tender and project reports and analytics." />}
                />
                <Route
                  path="/audit-logs"
                  element={<PlaceholderPage title="Audit Logs" description="View system activity logs." />}
                />
                <Route path="/components-demo" element={<ComponentsDemoPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App