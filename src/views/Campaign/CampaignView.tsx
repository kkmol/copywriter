import { Fragment, useState } from 'react'
import {
  ChevronDown, ChevronRight, Plus, ChevronsUpDown, ChevronsDownUp,
  TrendingUp, X, Users,
} from 'lucide-react'
import { CollectionShell } from '@/components/Collection/CollectionShell'
import type { Collection, CollectionEmail, EmailVariant, AudienceSegment } from '@/types/api'
import styles from './CampaignView.module.css'

// ── Static data (will come from API in production) ────────────────────────────

const AUDIENCES: AudienceSegment[] = [
  { id: 'aud-1', name: 'Active investors',     color: '#0F6479', count: 98200 },
  { id: 'aud-2', name: 'Dormant accounts',     color: '#C28A3D', count: 43800 },
  { id: 'aud-3', name: 'Cash ISA holders',     color: '#4A6C8C', count: 31500 },
  { id: 'aud-4', name: 'High-value prospects', color: '#5B8A6B', count: 12400 },
]

const CAMPAIGN: Collection = {
  id: 'campaign-1',
  type: 'campaign',
  name: 'ISA Season 2025',
  goal: 'Drive ISA top-ups before 5 April tax year end.',
  emails: [
    {
      id: 'e1', name: 'Warm-up: allowance reminder', sendDate: '10 Mar', status: 'sent',
      variants: [
        { audienceId: 'aud-1', subject: 'Your ISA allowance — act before 5 April',      status: 'sent', openRate: '41.2%', clickRate: '13.8%' },
        { audienceId: 'aud-2', subject: 'You still have £8,200 of ISA allowance left',   status: 'sent', openRate: '28.4%', clickRate: '7.2%'  },
        { audienceId: 'aud-3', subject: 'Is your cash ISA working as hard as it could?', status: 'sent', openRate: '35.1%', clickRate: '9.4%'  },
      ],
    },
    {
      id: 'e2', name: 'Mid-campaign: why invest now', sendDate: '20 Mar', status: 'draft',
      variants: [
        { audienceId: 'aud-1', subject: "Markets are up — your ISA isn't going to fill itself", status: 'draft', fcaFlag: true },
        { audienceId: 'aud-4', subject: 'High-value ISA strategies for 2025–26',               status: 'draft' },
      ],
    },
    {
      id: 'e3', name: 'Urgency: 2 weeks left', sendDate: '22 Mar', status: 'planned',
      variants: [
        { audienceId: 'aud-1', subject: '14 days to use your £20,000 ISA allowance',    status: 'planned' },
        { audienceId: 'aud-2', subject: "Still haven't used your ISA? Here's why now",  status: 'planned' },
        { audienceId: 'aud-3', subject: 'Switch to a stocks & shares ISA before April', status: 'planned' },
      ],
    },
    {
      id: 'e4', name: 'Last chance: 48 hours', sendDate: '3 Apr', status: 'planned',
      variants: [
        { audienceId: 'aud-1', subject: '48 hours left to use your ISA allowance',        status: 'planned' },
        { audienceId: 'aud-2', subject: 'Last chance — your ISA allowance expires Friday', status: 'planned' },
      ],
    },
  ],
}

// ── Status colour config ──────────────────────────────────────────────────────

const STATUS_CFG = {
  sent:    { dot: '#5B8A6B', ring: 'rgba(91,138,107,0.18)',  label: 'Sent',    labelColor: '#5B8A6B',      labelBg: 'rgba(91,138,107,0.09)',  borderColor: null  },
  draft:   { dot: 'var(--accent)', ring: 'rgba(15,100,121,0.14)', label: 'Draft',   labelColor: 'var(--accent)', labelBg: 'rgba(15,100,121,0.08)',  borderColor: null  },
  planned: { dot: 'transparent', ring: 'transparent',        label: 'Planned', labelColor: 'var(--fg-3)',   labelBg: 'var(--bg-quiet)',        borderColor: 'var(--border-strong)' },
} as const

function aud(id: string) {
  return AUDIENCES.find(a => a.id === id)
}

function avgOpenRate(variants: EmailVariant[]) {
  const sent = variants.filter(v => v.openRate)
  if (!sent.length) return null
  const avg = sent.reduce((s, v) => s + parseFloat(v.openRate!), 0) / sent.length
  return avg.toFixed(1) + '%'
}

// ── Variant card ──────────────────────────────────────────────────────────────

function VariantCard({ variant }: { variant: EmailVariant }) {
  const a = aud(variant.audienceId)
  const col = a?.color || 'var(--accent)'
  const [hov, setHov] = useState(false)
  const hasSent = !!variant.openRate

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        padding: '13px 14px', borderRadius: 9, cursor: 'pointer', textAlign: 'left',
        border: `1px solid ${hov ? col + '50' : col + '28'}`,
        background: hov ? col + '12' : col + '07',
        display: 'flex', flexDirection: 'column', gap: 7,
        transition: 'all 150ms', minHeight: 96,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 7, height: 7, borderRadius: 999, background: col, flexShrink: 0 }} />
          <span style={{ fontSize: 11, fontWeight: 500, color: col, fontFamily: 'var(--font-sans)' }}>
            {a?.name || variant.audienceId}
          </span>
        </div>
        {variant.fcaFlag && (
          <span style={{
            fontSize: 9, padding: '1px 5px', borderRadius: 3,
            background: 'rgba(176,70,60,0.1)', color: '#B0463C',
            fontFamily: 'var(--font-sans)', fontWeight: 600, letterSpacing: '0.04em',
          }}>Reg</span>
        )}
      </div>
      <p style={{
        fontSize: 12, color: 'var(--fg-1)', fontFamily: 'var(--font-sans)',
        lineHeight: 1.4, margin: 0, flex: 1,
        display: '-webkit-box', WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical', overflow: 'hidden',
      }}>
        "{variant.subject}"
      </p>
      {hasSent ? (
        <div style={{ display: 'flex', gap: 10 }}>
          <span style={{ fontSize: 11, fontFamily: 'var(--font-sans)' }}>
            <span style={{ color: '#5B8A6B', fontWeight: 600 }}>{variant.openRate}</span>
            <span style={{ color: 'var(--fg-3)' }}> open</span>
          </span>
          <span style={{ fontSize: 11, fontFamily: 'var(--font-sans)' }}>
            <span style={{ color: col, fontWeight: 600 }}>{variant.clickRate}</span>
            <span style={{ color: 'var(--fg-3)' }}> click</span>
          </span>
        </div>
      ) : (
        <span style={{ fontSize: 11, color: 'var(--fg-3)', fontFamily: 'var(--font-sans)' }}>
          {variant.status === 'draft' ? 'Draft — needs approval' : 'Planned'}
        </span>
      )}
    </div>
  )
}

// ── Campaign progress strip ───────────────────────────────────────────────────

function CampaignProgressStrip({ emails, expanded, onToggle }: {
  emails: CollectionEmail[]
  expanded: Set<string>
  onToggle: (id: string) => void
}) {
  const STATUS_COL = { sent: '#5B8A6B', draft: '#0F6479', planned: '#B8B4A4' } as const

  return (
    <div className={styles.progressStrip}>
      {emails.map(email => {
        const col = STATUS_COL[email.status] || STATUS_COL.planned
        const isActive = expanded.has(email.id)
        const avg = avgOpenRate(email.variants)
        const uniqueAuds = [...new Set(email.variants.map(v => v.audienceId))]

        return (
          <button
            key={email.id}
            onClick={() => onToggle(email.id)}
            className={styles.progressTile}
            style={{
              border: `1px solid ${isActive ? col + '55' : col + '22'}`,
              background: isActive ? col + '0f' : col + '07',
            }}
            onMouseEnter={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = col + '12'; (e.currentTarget as HTMLElement).style.borderColor = col + '40' } }}
            onMouseLeave={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = col + '07'; (e.currentTarget as HTMLElement).style.borderColor = col + '22' } }}
          >
            <div style={{ fontSize: 10, color: col, fontFamily: 'var(--font-sans)', fontWeight: 600, marginBottom: 4, letterSpacing: '0.02em' }}>
              {email.sendDate}
            </div>
            <div style={{ fontSize: 12, color: 'var(--fg)', fontFamily: 'var(--font-sans)', fontWeight: 500, lineHeight: 1.3, marginBottom: 8, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
              {email.name}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ display: 'flex', gap: 3 }}>
                {uniqueAuds.map(audId => {
                  const a = aud(audId)
                  return <span key={audId} style={{ width: 6, height: 6, borderRadius: 999, background: a?.color || 'var(--fg-3)' }} />
                })}
              </div>
              {avg ? (
                <span style={{ fontSize: 10, color: col, fontWeight: 600, fontFamily: 'var(--font-sans)', marginLeft: 2 }}>{avg} open</span>
              ) : (
                <span style={{ fontSize: 10, color: 'var(--fg-3)', fontFamily: 'var(--font-sans)' }}>{email.variants.length} variant{email.variants.length !== 1 ? 's' : ''}</span>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}

// ── Timeline connector ────────────────────────────────────────────────────────

function TimelineConnector() {
  return (
    <div className={styles.connector}>
      <div className={styles.connectorDateCol} />
      <div className={styles.connectorLineCol}>
        <div className={styles.connectorLine} />
      </div>
    </div>
  )
}

// ── Timeline node ─────────────────────────────────────────────────────────────

function TimelineNode({ email, isExpanded, onToggle }: {
  email: CollectionEmail
  isExpanded: boolean
  onToggle: () => void
}) {
  const st = STATUS_CFG[email.status] || STATUS_CFG.planned
  const avg = avgOpenRate(email.variants)
  const hasFca = email.variants.some(v => v.fcaFlag)

  return (
    <div className={styles.nodeRow}>
      {/* Date + dot */}
      <div className={styles.nodeLeft}>
        <div className={styles.nodeDateWrap}>
          <span className={styles.nodeDate}>{email.sendDate}</span>
        </div>
        <div className={styles.nodeDotWrap}>
          <div style={{
            width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
            background: st.dot,
            border: st.borderColor ? `2px solid ${st.borderColor}` : 'none',
            boxShadow: st.ring !== 'transparent' ? `0 0 0 4px ${st.ring}` : 'none',
          }} />
        </div>
      </div>

      {/* Card */}
      <div className={styles.nodeCard}>
        <div
          style={{
            borderRadius: 12, border: '1px solid var(--border)',
            background: 'var(--bg)', overflow: 'hidden',
            transition: 'border-color 150ms, box-shadow 150ms',
          }}
          onMouseEnter={e => { if (!isExpanded) { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-sm)' } }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none' }}
        >
          {/* Two-row header */}
          <div
            onClick={onToggle}
            style={{
              padding: '9px 14px',
              background: isExpanded ? 'var(--hl-teal-50)' : 'transparent',
              transition: 'background 150ms', cursor: 'pointer', userSelect: 'none',
            }}
          >
            {/* Row 1: chevron + name + FCA + status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {isExpanded ? <ChevronDown size={13} color="var(--fg-3)" style={{ flexShrink: 0 }} /> : <ChevronRight size={13} color="var(--fg-3)" style={{ flexShrink: 0 }} />}
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: 14, color: 'var(--fg)', letterSpacing: '-0.01em', flex: 1, lineHeight: 1.3 }}>
                {email.name}
              </span>
              {hasFca && (
                <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 3, background: 'rgba(176,70,60,0.08)', color: '#B0463C', fontFamily: 'var(--font-sans)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', flexShrink: 0 }}>Reg</span>
              )}
              <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 999, fontWeight: 500, flexShrink: 0, background: st.labelBg, color: st.labelColor, fontFamily: 'var(--font-sans)' }}>
                {st.label}
              </span>
            </div>

            {/* Row 2: audience dots + open bar or subject preview + add variant */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5, paddingLeft: 21 }}>
              <div style={{ display: 'flex', gap: 3, alignItems: 'center', flexShrink: 0 }}>
                {email.variants.map((v, i) => {
                  const a = aud(v.audienceId)
                  return <span key={i} style={{ width: 7, height: 7, borderRadius: 999, background: a?.color || 'var(--fg-3)' }} />
                })}
              </div>
              {avg ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 38, height: 3, borderRadius: 999, background: 'var(--border)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', borderRadius: 999, background: '#5B8A6B', width: `${Math.min((parseFloat(avg) / 50) * 100, 100)}%` }} />
                  </div>
                  <span style={{ fontSize: 11, color: '#5B8A6B', fontWeight: 600, fontFamily: 'var(--font-sans)' }}>{avg} avg</span>
                </div>
              ) : (
                <span style={{ fontSize: 11, color: 'var(--fg-3)', fontFamily: 'var(--font-sans)', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', maxWidth: 260 }}>
                  {email.variants[0]?.subject ? `"${email.variants[0].subject}"` : ''}
                </span>
              )}
              <span style={{ flex: 1 }} />
              <button
                onClick={e => e.stopPropagation()}
                className={styles.addVariantBtn}
              >
                <Plus size={9} />
                Add variant
              </button>
            </div>
          </div>

          {/* Expanded variant grid */}
          {isExpanded && (
            <div style={{ padding: '4px 16px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-raised)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 9, marginTop: 12 }}>
                {email.variants.map((v, i) => (
                  <VariantCard key={i} variant={v} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Audience drawer ───────────────────────────────────────────────────────────

function AudienceDrawer({ onClose }: { onClose: () => void }) {
  return (
    <div className={styles.drawerOverlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.drawer}>
        <div className={styles.drawerHeader}>
          <div>
            <div className={styles.drawerTitle}>Audience segments</div>
            <div className={styles.drawerSub}>Who receives each variant</div>
          </div>
          <button onClick={onClose} className={styles.drawerClose}><X size={16} /></button>
        </div>
        <div className={styles.drawerBody}>
          <div className={styles.drawerSectionLabel}>Imported from Braze</div>
          {AUDIENCES.filter(a => ['aud-1', 'aud-2', 'aud-3'].includes(a.id)).map(a => (
            <div key={a.id} className={styles.audienceItem}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: a.color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--fg)', fontFamily: 'var(--font-sans)', flex: 1 }}>{a.name}</span>
                <span style={{ fontSize: 12, color: 'var(--fg-2)', fontFamily: 'var(--font-sans)' }}>{(a.count / 1000).toFixed(0)}k</span>
              </div>
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: 'rgba(91,138,107,0.08)', color: '#5B8A6B', fontFamily: 'var(--font-sans)' }}>Synced 2h ago</span>
            </div>
          ))}
          <div className={styles.drawerSectionLabel} style={{ marginTop: 16 }}>Manual segments</div>
          {AUDIENCES.filter(a => a.id === 'aud-4').map(a => (
            <div key={a.id} className={styles.audienceItem}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: a.color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--fg)', fontFamily: 'var(--font-sans)', flex: 1 }}>{a.name}</span>
                <span style={{ fontSize: 12, color: 'var(--fg-2)', fontFamily: 'var(--font-sans)' }}>{(a.count / 1000).toFixed(0)}k</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main CampaignView ─────────────────────────────────────────────────────────

export function CampaignView() {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [audienceOpen, setAudienceOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [insightVisible, setInsightVisible] = useState(true)

  const emails = CAMPAIGN.emails || []

  function toggleEmail(id: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const allExpanded = expanded.size === emails.length
  function toggleAll() {
    setExpanded(allExpanded ? new Set() : new Set(emails.map(e => e.id)))
  }

  const uniqueAuds = [...new Set(emails.flatMap(e => e.variants.map(v => v.audienceId)))]
  const totalReach = AUDIENCES.filter(a => uniqueAuds.includes(a.id)).reduce((s, a) => s + a.count, 0)
  const sentCount  = emails.filter(e => e.status === 'sent').length
  const draftCount = emails.filter(e => e.status === 'draft').length

  const stats = [
    { value: String(emails.length),              label: 'emails'    },
    { value: String(uniqueAuds.length),           label: 'audiences' },
    { value: `${Math.round(totalReach / 1000)}k`, label: 'reach'     },
    { value: String(sentCount),                   label: 'sent'      },
    { value: String(draftCount),                  label: 'draft'     },
  ]

  const actions = [
    { label: 'Manage audiences', icon: <Users size={13} />, onClick: () => setAudienceOpen(true) },
    { label: 'Add email',        icon: <Plus size={13} />,  onClick: () => {}, primary: true },
  ]

  return (
    <CollectionShell
      collection={CAMPAIGN}
      type="campaign"
      stats={stats}
      actions={actions}
      chatOpen={chatOpen}
      onChatToggle={() => setChatOpen(v => !v)}
    >
      <div className={styles.main}>
        {/* Progress strip */}
        <CampaignProgressStrip emails={emails} expanded={expanded} onToggle={toggleEmail} />

        {/* Expand-all control */}
        <div className={styles.expandAllRow}>
          <button className={styles.expandAllBtn} onClick={toggleAll}>
            {allExpanded ? <ChevronsUpDown size={12} /> : <ChevronsDownUp size={12} />}
            {allExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        </div>

        {/* Timeline */}
        <div className={styles.timeline}>
          <div className={styles.timelineInner}>
            {emails.map((email, idx) => (
              <Fragment key={email.id}>
                {idx > 0 && <TimelineConnector />}
                <TimelineNode
                  email={email}
                  isExpanded={expanded.has(email.id)}
                  onToggle={() => toggleEmail(email.id)}
                />
              </Fragment>
            ))}
          </div>
        </div>

        {/* Dismissible insight bar */}
        {insightVisible && (
          <div className={styles.insightBar}>
            <TrendingUp size={12} color="var(--fg-3)" style={{ flexShrink: 0 }} />
            <span className={styles.insightText}>
              Active investors outperform dormant by 12.8pp on open rate. Ask AI for suggestions on the remaining sends.
            </span>
            <button className={styles.insightClose} onClick={() => setInsightVisible(false)}>
              <X size={13} />
            </button>
          </div>
        )}
      </div>

      {audienceOpen && <AudienceDrawer onClose={() => setAudienceOpen(false)} />}
    </CollectionShell>
  )
}
