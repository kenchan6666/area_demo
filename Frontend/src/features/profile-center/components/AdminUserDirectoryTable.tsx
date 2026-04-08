import type { UserProfile } from '../types/profileCenter.types'

type AdminUserDirectoryTableProps = {
  users: UserProfile[]
  onSelectUser: (userProfileId: string) => void
}

const STATUS_COLORS: Record<string, string> = {
  active: 'var(--risk-safe)',
  suspended: 'var(--risk-critical)',
  soft_deleted: 'var(--risk-warning)',
}

export function AdminUserDirectoryTable({ users, onSelectUser }: AdminUserDirectoryTableProps) {
  return (
    <section className="portal-card" aria-label="Admin user directory table">
      <h3>User Directory</h3>
      <div className="mobile-scroll-region">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>
                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      color: 'var(--t-900)',
                      fontWeight: 600,
                      fontSize: '0.82rem',
                      textAlign: 'left',
                    }}
                    onClick={() => onSelectUser(user.id)}
                  >
                    {user.displayName}
                  </button>
                </td>
                <td
                  style={{
                    color: STATUS_COLORS[user.profileStatus] ?? 'var(--t-700)',
                    fontWeight: 500,
                    fontSize: '0.78rem',
                  }}
                >
                  {user.profileStatus}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}