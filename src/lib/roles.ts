import type { UserRole } from '@/types/api'

export const ROLE_META: Record<UserRole, { label: string; color: string; bg: string }> = {
  admin:  { label: 'Admin',  color: '#0F6479', bg: 'rgba(15,100,121,0.10)' },
  editor: { label: 'Editor', color: '#5B8A6B', bg: 'rgba(91,138,107,0.10)' },
  viewer: { label: 'Viewer', color: '#6B6A60', bg: 'rgba(107,106,96,0.10)' },
}
