import { useState } from 'react'
import {
  User, ArrowLeftRight, FileBadge, Package, Shield, Calculator, DoorOpen,
  Grid3X3, ShieldCheck, ShieldAlert, ShieldX, Sparkles, Search,
  Download, Upload, Plus, X,
} from 'lucide-react'
import { CollectionShell } from '@/components/Collection/CollectionShell'
import type { Collection, ServiceTemplate } from '@/types/api'
import styles from './ServicingView.module.css'

// ── Static data ───────────────────────────────────────────────────────────────

interface Category {
  id: string
  label: string
  count: number
  icon: React.ReactNode
}

const CATEGORIES: Category[] = [
  { id: 'all',          label: 'All templates',      count: 172, icon: <Grid3X3 size={13} /> },
  { id: 'account',      label: 'Account management', count: 42,  icon: <User size={13} /> },
  { id: 'transactions', label: 'Transactions',        count: 31,  icon: <ArrowLeftRight size={13} /> },
  { id: 'regulatory',   label: 'Regulatory notices',  count: 28,  icon: <FileBadge size={13} /> },
  { id: 'product',      label: 'Product updates',     count: 24,  icon: <Package size={13} /> },
  { id: 'security',     label: 'Security alerts',     count: 18,  icon: <Shield size={13} /> },
  { id: 'tax',          label: 'Tax documents',       count: 17,  icon: <Calculator size={13} /> },
  { id: 'welcome',      label: 'Welcome & onboarding',count: 12,  icon: <DoorOpen size={13} /> },
]

const TEMPLATES: ServiceTemplate[] = [
  { id: 't1',  name: 'Account statement ready',         category: 'account',      status: 'up-to-date',   fcaStatus: 'ok',      channel: 'Email',        lastEdited: '2 Jan 2025'  },
  { id: 't2',  name: 'Direct debit confirmation',       category: 'transactions', status: 'up-to-date',   fcaStatus: 'ok',      channel: 'Email',        lastEdited: '15 Jan 2025' },
  { id: 't3',  name: 'Fund switch completed',           category: 'transactions', status: 'needs-review', fcaStatus: 'review',  channel: 'Email + App',  lastEdited: '3 Dec 2024'  },
  { id: 't4',  name: 'ISA transfer received',           category: 'account',      status: 'ai-updated',   fcaStatus: 'review',  channel: 'Email',        lastEdited: 'Today'       },
  { id: 't5',  name: 'Annual pension statement',        category: 'regulatory',   status: 'fca-flagged',  fcaStatus: 'flagged', channel: 'Email + Post', lastEdited: '1 Nov 2024'  },
  { id: 't6',  name: 'Suspicious login attempt',        category: 'security',     status: 'up-to-date',   fcaStatus: 'ok',      channel: 'Email + SMS',  lastEdited: '20 Jan 2025' },
  { id: 't7',  name: 'Dividend payment notification',   category: 'transactions', status: 'needs-review', fcaStatus: 'review',  channel: 'Email',        lastEdited: '5 Dec 2024'  },
  { id: 't8',  name: 'Tax year summary',                category: 'tax',          status: 'up-to-date',   fcaStatus: 'ok',      channel: 'Email',        lastEdited: '10 Apr 2024' },
  { id: 't9',  name: 'Password reset',                  category: 'security',     status: 'up-to-date',   fcaStatus: 'ok',      channel: 'Email',        lastEdited: '12 Jan 2025' },
  { id: 't10', name: 'Welcome to HL',                   category: 'welcome',      status: 'ai-updated',   fcaStatus: 'ok',      channel: 'Email',        lastEdited: 'Today'       },
  { id: 't11', name: 'Key investor information (KIID)', category: 'regulatory',   status: 'fca-flagged',  fcaStatus: 'flagged', channel: 'Email',        lastEdited: '3 Oct 2024'  },
  { id: 't12', name: 'Junior ISA transfer in',          category: 'account',      status: 'needs-review', fcaStatus: 'review',  channel: 'Email',        lastEdited: '8 Nov 2024'  },
]

const COLLECTION: Collection = {
  id: 'servicing-1',
  type: 'servicing',
  name: 'Service templates',
  goal: '172 transactional and regulatory email templates — triggered by customer actions and system events.',
}

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_CFG = {
  'up-to-date':   { label: 'Up to date',   color: '#5B8A6B', bg: 'rgba(91,138,107,0.09)'   },
  'needs-review': { label: 'Needs review', color: '#C28A3D', bg: 'rgba(194,138,61,0.09)'   },
  'fca-flagged':  { label: 'Reg flagged',  color: '#B0463C', bg: 'rgba(176,70,60,0.09)'    },
  'ai-updated':   { label: 'AI updated',   color: '#0F6479', bg: 'rgba(15,100,121,0.09)'   },
} as const

const FCA_CFG = {
  ok:      { icon: <ShieldCheck size={11} />, color: '#5B8A6B', label: 'Reg passed' },
  review:  { icon: <ShieldAlert size={11} />, color: '#C28A3D', label: 'In review'  },
  flagged: { icon: <ShieldX size={11} />,     color: '#B0463C', label: 'Flagged'    },
}

// ── Template card ─────────────────────────────────────────────────────────────

function TemplateCard({ template, selected, onToggleSelect }: {
  template: ServiceTemplate
  selected: boolean
  onToggleSelect: (id: string) => void
}) {
  const [hov, setHov] = useState(false)
  const st = STATUS_CFG[template.status] || STATUS_CFG['up-to-date']
  const fca = FCA_CFG[template.fcaStatus] || FCA_CFG.ok

  const borderColor = selected
    ? 'var(--hl-teal-400)'
    : template.status === 'fca-flagged' ? 'rgba(176,70,60,0.28)'
    : hov ? 'var(--border-strong)' : 'var(--border)'

  const cardBg = selected
    ? 'var(--hl-teal-50)'
    : template.status === 'fca-flagged'  ? 'rgba(176,70,60,0.025)'
    : template.status === 'needs-review' ? 'rgba(194,138,61,0.025)'
    : template.status === 'ai-updated'   ? 'rgba(15,100,121,0.025)'
    : 'var(--bg)'

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        borderRadius: 12, padding: 15,
        border: `1px solid ${borderColor}`,
        background: cardBg, cursor: 'pointer',
        display: 'flex', flexDirection: 'column',
        transition: 'all 150ms',
        boxShadow: hov && !selected ? 'var(--shadow-sm)' : 'none',
      }}
    >
      {/* Top row: checkbox + status badges */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 }}>
        <div
          onClick={e => { e.stopPropagation(); onToggleSelect(template.id) }}
          style={{ opacity: hov || selected ? 1 : 0, transition: 'opacity 150ms' }}
        >
          <input
            type="checkbox" checked={selected} onChange={() => {}}
            style={{ cursor: 'pointer', width: 14, height: 14, accentColor: 'var(--accent)' }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {template.status === 'ai-updated' && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, color: 'var(--accent)', fontFamily: 'var(--font-sans)', fontWeight: 500 }}>
              <Sparkles size={10} />AI
            </span>
          )}
          <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 999, fontWeight: 500, background: st.bg, color: st.color, fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
            {st.label}
          </span>
        </div>
      </div>

      {/* Name */}
      <div style={{ fontFamily: 'var(--font-serif)', fontSize: 14, color: 'var(--fg)', letterSpacing: '-0.01em', lineHeight: 1.35, flex: 1, marginBottom: 14 }}>
        {template.name}
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', paddingTop: 11, borderTop: '1px solid var(--border)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: fca.color, fontFamily: 'var(--font-sans)', fontSize: 11 }}>
          {fca.icon}
          {fca.label}
        </span>
        <span style={{ width: 1, height: 10, background: 'var(--border)', margin: '0 8px', flexShrink: 0 }} />
        <span style={{ fontSize: 11, color: 'var(--fg-2)', fontFamily: 'var(--font-sans)', flex: 1 }}>{template.channel}</span>
        <span style={{ fontSize: 11, color: 'var(--fg-3)', fontFamily: 'var(--font-sans)' }}>{template.lastEdited}</span>
      </div>
    </div>
  )
}

// ── Bulk toolbar ──────────────────────────────────────────────────────────────

function BulkToolbar({ count, onClear }: { count: number; onClear: () => void }) {
  return (
    <div className={styles.bulkBar}>
      <span className={styles.bulkCount}>{count} selected</span>
      {[
        { icon: <Sparkles size={12} />, label: 'AI update all' },
        { icon: <ShieldCheck size={12} />, label: 'Reg review' },
        { icon: <Download size={12} />, label: 'Export' },
      ].map(a => (
        <button key={a.label} className={styles.bulkBtn}>
          {a.icon}
          {a.label}
        </button>
      ))}
      <button className={styles.bulkClear} onClick={onClear}><X size={14} /></button>
    </div>
  )
}

// ── Main ServicingView ────────────────────────────────────────────────────────

export function ServicingView() {
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [chatOpen, setChatOpen] = useState(false)

  const catCollapsed = chatOpen

  const filtered = TEMPLATES.filter(t => {
    const matchCat = activeCategory === 'all' || t.category === activeCategory
    const matchQ   = t.name.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchQ
  })

  function toggleOne(id: string) {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  const flaggedCount = TEMPLATES.filter(t => t.fcaStatus === 'flagged').length
  const reviewCount  = TEMPLATES.filter(t => t.fcaStatus === 'review').length
  const aiCount      = TEMPLATES.filter(t => t.status === 'ai-updated').length

  const stats = [
    { value: '172',               label: 'templates'          },
    { value: String(flaggedCount), label: 'reg flagged'       },
    { value: String(reviewCount),  label: 'in review'         },
    { value: String(aiCount),      label: 'AI updated today'  },
  ]

  const actions = [
    { label: 'Import templates', icon: <Upload size={13} />, onClick: () => {} },
    { label: 'Add template',     icon: <Plus size={13} />,   onClick: () => {}, primary: true },
  ]

  return (
    <CollectionShell
      collection={COLLECTION}
      type="servicing"
      stats={stats}
      actions={actions}
      chatOpen={chatOpen}
      onChatToggle={() => setChatOpen(v => !v)}
    >
      <div className={styles.body}>
        {/* Category sidebar — collapses to icon-only when chat open */}
        <div
          className={styles.sidebar}
          style={{ width: catCollapsed ? 48 : 208 }}
        >
          <div className={styles.sidebarInner} style={{ padding: catCollapsed ? '14px 8px 8px' : '14px 14px 8px' }}>
            {!catCollapsed && (
              <div className={styles.sidebarLabel}>Categories</div>
            )}
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                title={catCollapsed ? cat.label : undefined}
                className={`${styles.catBtn} ${activeCategory === cat.id ? styles.catBtnActive : ''}`}
                style={{
                  gap: catCollapsed ? 0 : 8,
                  justifyContent: catCollapsed ? 'center' : 'flex-start',
                  padding: catCollapsed ? '8px' : '7px 10px',
                }}
              >
                {cat.icon}
                {!catCollapsed && (
                  <>
                    <span className={styles.catLabel}>{cat.label}</span>
                    <span className={styles.catCount}>{cat.count}</span>
                  </>
                )}
              </button>
            ))}
          </div>

          {/* FCA quick filters */}
          {!catCollapsed && (
            <div className={styles.fcaFilters}>
              <div className={styles.sidebarLabel}>Reg status</div>
              <button className={styles.fcaFilterBtn} style={{ color: '#B0463C' }}>
                <ShieldX size={12} />
                {flaggedCount} flagged
              </button>
              <button className={styles.fcaFilterBtn} style={{ color: '#C28A3D' }}>
                <ShieldAlert size={12} />
                {reviewCount} in review
              </button>
            </div>
          )}
        </div>

        {/* Main content */}
        <div className={styles.main}>
          {/* Search toolbar */}
          <div className={styles.searchBar}>
            <div className={styles.searchWrap}>
              <Search size={13} className={styles.searchIcon} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search templates…"
                className={styles.searchInput}
              />
            </div>
            {aiCount > 0 && (
              <span className={styles.aiPill}>
                <Sparkles size={11} />
                {aiCount} AI-updated today
              </span>
            )}
          </div>

          {/* Bulk toolbar — outside scroll container */}
          {selected.size > 0 && (
            <BulkToolbar count={selected.size} onClear={() => setSelected(new Set())} />
          )}

          {/* Card grid */}
          <div className={styles.grid}>
            <div className={styles.gridInner}>
              {filtered.map(t => (
                <TemplateCard
                  key={t.id}
                  template={t}
                  selected={selected.has(t.id)}
                  onToggleSelect={toggleOne}
                />
              ))}
            </div>
            {filtered.length === 0 && (
              <div className={styles.empty}>No templates match "{search}"</div>
            )}
          </div>

          {/* Footer */}
          <div className={styles.footer}>
            Showing {filtered.length} of 172 templates
            {selected.size > 0 && ` · ${selected.size} selected`}
          </div>
        </div>
      </div>
    </CollectionShell>
  )
}
