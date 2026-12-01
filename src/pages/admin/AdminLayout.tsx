import { ExternalLink, Images, LayoutDashboard, LogOut, Palette, Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router'
import { api } from '../../api'
import { Button, Loader, ThemeToggle } from '../../ui'

export default function AdminLayout() {
  const navigate = useNavigate()
  const [auth, setAuth] = useState<'checking' | 'in' | 'out'>('checking')

  useEffect(() => {
    api
      .me()
      .then(() => setAuth('in'))
      .catch(() => setAuth('out'))
  }, [])

  // The dashboard is private: keep it out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  if (auth === 'checking') return <Loader />
  if (auth === 'out') return <Navigate to="/admin/login" replace />

  const logout = async () => {
    await api.logout().catch(() => {})
    navigate('/admin/login')
  }

  return (
    <>
      <header className="admin-bar">
        <div className="container">
          <nav className="admin-nav">
            <NavLink to="/admin" end>
              <LayoutDashboard />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/admin/commissions">
              <Palette />
              <span>Commissions</span>
            </NavLink>
            <NavLink to="/admin/showcase">
              <Images />
              <span>Showcase</span>
            </NavLink>
            <NavLink to="/admin/settings">
              <Settings />
              <span>Settings</span>
            </NavLink>
          </nav>
          <ThemeToggle />
          <a className="btn ghost sm" href="/" target="_blank" rel="noreferrer">
            <ExternalLink />
            <span className="hide-sm">View site</span>
          </a>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut />
            <span className="hide-sm">Log out</span>
          </Button>
        </div>
      </header>
      <main className="admin-main">
        <div className="container">
          <Outlet />
        </div>
      </main>
    </>
  )
}
