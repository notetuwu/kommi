import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import '@fontsource-variable/fredoka'
import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { queryClient } from './api/query'
import { EmoteSuggest } from './chat/emote-suggest'
import { useLanguage } from './i18n'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import Detail from './pages/admin/Detail'
import Invite from './pages/admin/Invite'
import Login from './pages/admin/Login'
import Overview from './pages/admin/Overview'
import Settings from './pages/admin/Settings'
import Showcase from './pages/admin/Showcase'
import StreamEditor from './pages/admin/Stream'
import Client from './pages/Client'
import Confirm from './pages/Confirm'
import Find from './pages/Find'
import Home from './pages/Home'
import Leave from './pages/Leave'
import ReceiptPage from './pages/Receipt'
import Request from './pages/Request'
import Rights from './pages/Rights'
import Setup from './pages/Setup'
import Stream from './pages/Stream'
import Track from './pages/Track'
import WaitlistConfirm from './pages/WaitlistConfirm'
import { SiteProvider, useSite } from './site'
import './styles/index.css'
import { ToastProvider } from './ui'

/** A site nobody has set up yet shows only the setup page. */
function Pages() {
  // Texts are read with a plain t(), so the pages are drawn again when the language changes.
  useLanguage(useLocation().pathname)
  const { site } = useSite()
  if (site.needsSetup) {
    return (
      <Routes>
        <Route path="/setup/:code?" element={<Setup />} />
        <Route path="*" element={<Navigate to="/setup" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/request" element={<Request />} />
      <Route path="/confirm/:token" element={<Confirm />} />
      <Route path="/track/:code" element={<Track />} />
      <Route path="/track/:code/receipt/:paymentId" element={<ReceiptPage />} />
      <Route path="/rights/:code" element={<Rights />} />
      <Route path="/stream/:token" element={<Stream />} />
      <Route path="/waitlist/leave/:token" element={<Leave />} />
      <Route path="/waitlist/confirm/:token" element={<WaitlistConfirm />} />
      <Route path="/client/:token" element={<Client />} />
      <Route path="/find" element={<Find />} />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin/invite/:token" element={<Invite />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Overview />} />
        <Route path="commissions" element={<Dashboard />} />
        <Route path="c/:id" element={<Detail />} />
        <Route path="showcase" element={<Showcase />} />
        <Route path="stream" element={<StreamEditor />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no element with the id "root".')

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <SiteProvider>
            <Pages />
            <EmoteSuggest />
          </SiteProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
