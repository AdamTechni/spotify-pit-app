import { createBrowserRouter, Navigate } from 'react-router-dom'
import { LoginPage } from '../features/auth/LoginPage'
import { RequireAuth } from '../features/auth/RequireAuth'
import { CsvImportPage } from '../features/csv/CsvImportPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { MonthsPage } from '../features/months/MonthsPage'
import { PitPage } from '../features/pit/PitPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { AppLayout } from './layout/AppLayout'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/months', element: <MonthsPage /> },
          { path: '/import', element: <CsvImportPage /> },
          { path: '/pit', element: <PitPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
])
