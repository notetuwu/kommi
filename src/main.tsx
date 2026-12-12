import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import '@fontsource-variable/fredoka'
import '@fontsource-variable/playfair-display'
import '@fontsource-variable/cinzel'
import '@fontsource-variable/nunito'
import '@fontsource-variable/quicksand'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/caveat'
import '@fontsource-variable/pixelify-sans'
import '@fontsource-variable/jetbrains-mono'
import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router'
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
import Gallery from './pages/Gallery'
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
import { ConfirmHost, ToastProvider } from './ui'

/** A page opened from a link starts at its top. Going back keeps the place the browser remembers. */
function useTopOfPage(pathname: string) {
  const arrived = useNavigationType()

  // biome-ignore lint/correctness/useExhaustiveDependencies: the page that was opened is what counts, not how
  useLayoutEffect(() => {
    if (arrived !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
}

/** A site nobody has set up yet shows only the setup page. */
function Pages() {
  const { pathname } = useLocation()
  // Texts are read with a plain t(), so the pages are drawn again when the language changes.
  useLanguage(pathname)
  useTopOfPage(pathname)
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
      <Route path="/gallery" element={<Gallery />} />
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
            <ConfirmHost />
          </SiteProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
