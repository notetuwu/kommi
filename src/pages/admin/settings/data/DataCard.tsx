import { Download, HardDriveDownload } from 'lucide-react'

/** Everything the site stores, as one file: for a backup at home, or for moving to another server. */
export function DataCard({ isOwner }: { isOwner: boolean }) {
  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <HardDriveDownload /> Download your data
        </h3>
      </div>
      <p className="muted small">
        One zip file with everything: commissions, clients, payments, messages, settings, and every image and finished
        file. A note inside explains how to put it back. It can be large if you have uploaded many files.
      </p>
      <p className="muted small">
        The file contains your clients' contact details, so keep it somewhere private. The keys for email, PayPal and
        the spam check are left out on purpose.
      </p>
      {isOwner ? (
        <div>
          <a className="btn" href="/api/admin/export" download>
            <Download />
            Download everything
          </a>
        </div>
      ) : (
        <p className="muted small">
          <strong>Only the owner account can download the data.</strong>
        </p>
      )}
    </div>
  )
}
