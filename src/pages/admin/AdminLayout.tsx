import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Images, LayoutDashboard, LogOut, Palette, Settings, Timer } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router'
import { ApiError, api } from '../../api'
import { queries } from '../../api/queries'
import { forgetAccount } from '../../api/query'
import { useSave } from '../../api/save'
import { Button, Loader, ThemeToggle } from '../../ui'
import { RunningTime } from '../../work-time'

/** A reminder on every page that the work timer is running, leading to what it is running for. */
function RunningChip() {
  const { data } = useQuery(queries.timer())
  if (!data?.running) return null
  return (
    <Link
      to={`/admin/c/${data.running.commissionId}`}
      className="btn secondary sm"
      title={`Timing "${data.running.title}"`}
    >
      <Timer />
      <RunningTime since={data.running.startedAt} />
    </Link>
  )
}

export default function AdminLayout() {
  const navigate = useNavigate()
  const me = useQuery(queries.me())

  const leave = () => {
    navigate('/admin/login')
    forgetAccount()
  }
  const logout = useSave({ save: api.logout, showsOwnError: true, onSaved: leave, onFailed: leave })

  // The dashboard is private: keep it out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  const loggedOut = me.error instanceof ApiError && me.error.status === 401
  if (me.isPending) return <Loader />
  if (loggedOut || !me.data) return <Navigate to="/admin/login" replace />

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
          <RunningChip />
          <ThemeToggle />
          <a className="btn ghost sm" href="/" target="_blank" rel="noreferrer">
            <ExternalLink />
            <span className="hide-sm">View site</span>
          </a>
          <Button variant="ghost" size="sm" onClick={() => logout.mutate()}>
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
