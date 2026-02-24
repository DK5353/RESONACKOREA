import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './stores/authStore'
import { ToastProvider } from './components/common/Toast'
import ProtectedRoute from './components/common/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import HomePage from './pages/HomePage'
import DocumentListPage from './pages/DocumentListPage'
import DocumentDetailPage from './pages/DocumentDetailPage'
import DocumentFormPage from './pages/DocumentFormPage'
import ScheduleCalendarPage from './pages/ScheduleCalendarPage'
import ConstructionSchedulePage from './pages/ConstructionSchedulePage'
import MaintenanceSchedulePage from './pages/MaintenanceSchedulePage'
import LeaveManagementPage from './pages/LeaveManagementPage'
import ImprovementPage from './pages/ImprovementPage'
import RepairPage from './pages/RepairPage'

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<HomePage />} />

              {/* 4.1 생산기술 매뉴얼 */}
              <Route path="/manuals" element={<DocumentListPage menuType="MANUAL" title="생산기술 매뉴얼" basePath="/manuals" />} />
              <Route path="/manuals/new" element={<DocumentFormPage menuType="MANUAL" basePath="/manuals" title="매뉴얼" />} />
              <Route path="/manuals/:id" element={<DocumentDetailPage basePath="/manuals" />} />
              <Route path="/manuals/:id/edit" element={<DocumentFormPage menuType="MANUAL" basePath="/manuals" title="매뉴얼" />} />

              {/* 4.2 장치/건축 도면 */}
              <Route path="/drawings" element={<DocumentListPage menuType="DRAWING" title="장치/건축 도면" basePath="/drawings" />} />
              <Route path="/drawings/new" element={<DocumentFormPage menuType="DRAWING" basePath="/drawings" title="도면" />} />
              <Route path="/drawings/:id" element={<DocumentDetailPage basePath="/drawings" />} />
              <Route path="/drawings/:id/edit" element={<DocumentFormPage menuType="DRAWING" basePath="/drawings" title="도면" />} />

              {/* 4.3 전체 스케줄 */}
              <Route path="/schedules" element={<ScheduleCalendarPage />} />

              {/* 4.4 공사 마스터 스케줄 */}
              <Route path="/construction" element={<ConstructionSchedulePage />} />

              {/* 4.5 메인테넌스 */}
              <Route path="/maintenance" element={<MaintenanceSchedulePage />} />

              {/* 4.6 연차관리 */}
              <Route path="/leaves" element={<LeaveManagementPage />} />

              {/* 4.7 설비 개선 */}
              <Route path="/improvements" element={<ImprovementPage />} />

              {/* 4.8 수리관리 */}
              <Route path="/repairs" element={<RepairPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
