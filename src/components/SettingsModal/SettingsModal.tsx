import { X } from 'lucide-react'
import { useUIStore } from '@/stores/uiStore'
import { ROLE_META } from '@/lib/roles'
import type { UserRole } from '@/types/api'
import styles from './SettingsModal.module.css'

const ROLES: UserRole[] = ['admin', 'editor', 'viewer']

export function SettingsModal() {
  const role = useUIStore((s) => s.role)
  const setRole = useUIStore((s) => s.setRole)
  const setShowSettings = useUIStore((s) => s.setShowSettings)

  return (
    <div className={styles.backdrop} onClick={() => setShowSettings(false)}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <span className={styles.title}>Settings</span>
          <button className={styles.close} onClick={() => setShowSettings(false)}>
            <X size={14} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Role preview</div>
            <p className={styles.hint}>
              Switch your role to preview permission boundaries. In production this is set by Cognito group.
            </p>
            <div className={styles.roleList}>
              {ROLES.map((r) => {
                const meta = ROLE_META[r]
                return (
                  <button
                    key={r}
                    className={`${styles.roleOption} ${role === r ? styles.roleOptionActive : ''}`}
                    onClick={() => setRole(r)}
                    style={role === r ? { borderColor: meta.color, background: meta.bg } : undefined}
                  >
                    <span className={styles.roleDot} style={{ background: meta.color }} />
                    <span className={styles.roleName} style={role === r ? { color: meta.color } : undefined}>
                      {meta.label}
                    </span>
                    {role === r && <span className={styles.roleCheck}>✓</span>}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
