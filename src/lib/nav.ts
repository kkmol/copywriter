export type ItemStatus = 'active' | 'draft' | 'fca-review' | 'sent' | 'batch'

export interface NavItem {
  id: string
  label: string
  meta: string
  status: ItemStatus
}

export interface NavSection {
  id: string
  label: string
  icon: string
  items: NavItem[]
}

export interface NavScope {
  key: string
  label: string
  sections: NavSection[]
}

export const NAV_SCOPES: NavScope[] = [
  {
    key: 'mine',
    label: 'My work',
    sections: [
      {
        id: 'my-campaigns',
        label: 'Campaigns',
        icon: 'layout-template',
        items: [
          { id: 'campaign-1', label: 'ISA Season 2025',       meta: '8 emails', status: 'active' },
          { id: 'campaign-2', label: 'Pension Transfer Drive', meta: '5 emails', status: 'draft'  },
        ],
      },
      {
        id: 'my-oneoff',
        label: 'One-off comms',
        icon: 'file-text',
        items: [
          { id: 'oneoff-1', label: 'Market volatility notice', meta: 'Sent',  status: 'sent'  },
          { id: 'oneoff-2', label: 'Platform downtime alert',  meta: 'Draft', status: 'draft' },
        ],
      },
    ],
  },
  {
    key: 'team',
    label: 'Team',
    sections: [
      {
        id: 'team-campaigns',
        label: 'Campaigns',
        icon: 'layout-template',
        items: [
          { id: 'campaign-3', label: 'Junior ISA Launch', meta: '3 emails', status: 'fca-review' },
        ],
      },
      {
        id: 'team-oneoff',
        label: 'One-off comms',
        icon: 'file-text',
        items: [
          { id: 'oneoff-3', label: 'Fee change notice', meta: 'Approved', status: 'sent' },
        ],
      },
      {
        id: 'servicing',
        label: 'Servicing',
        icon: 'layers',
        items: [
          { id: 'servicing-1', label: 'Batch templates', meta: '172', status: 'batch' },
        ],
      },
    ],
  },
]

export const STATUS_COLORS: Record<ItemStatus, string> = {
  active:       '#0F6479',
  draft:        '#B8B4A4',
  'fca-review': '#C28A3D',
  sent:         '#5B8A6B',
  batch:        '#4A6C8C',
}

export function itemToRoute(id: string): string {
  if (id.startsWith('campaign')) return `/campaign/${id}`
  if (id === 'servicing-1')       return '/servicing'
  return `/editor/${id}`
}

export function routeToActiveId(pathname: string): string | null {
  const parts = pathname.split('/')
  if ((parts[1] === 'editor' || parts[1] === 'campaign') && parts[2]) return parts[2]
  if (parts[1] === 'servicing') return 'servicing-1'
  return null
}

export function findNavItem(id: string): NavItem | undefined {
  for (const scope of NAV_SCOPES) {
    for (const section of scope.sections) {
      const item = section.items.find(i => i.id === id)
      if (item) return item
    }
  }
}

export function findNavSection(id: string): NavSection | undefined {
  for (const scope of NAV_SCOPES) {
    for (const section of scope.sections) {
      if (section.items.some(i => i.id === id)) return section
    }
  }
}
