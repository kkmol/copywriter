import { useMemo } from 'react'
import { marked } from 'marked'
import { Eye, Paperclip, MoreHorizontal, Reply, Forward } from 'lucide-react'
import type { Annotation } from '@/types/api'
import styles from './RenderedPreview.module.css'

interface Props {
  content: string
  annotations: Annotation[]
  activeAnnotationId: string | null
  onAnnotationClick: (id: string) => void
  selectionMode?: boolean
}

function parseEmail(markdown: string) {
  const subjectMatch = markdown.match(/^## Subject:\s*(.+)$/m)
  const previewMatch = markdown.match(/^\*\*Preview text:\*\*\s*(.+)$/m)
  const subject   = subjectMatch?.[1]?.trim()  ?? ''
  const preheader = previewMatch?.[1]?.trim() ?? ''
  const hrIdx = markdown.indexOf('\n---\n')
  const body = hrIdx >= 0 ? markdown.slice(hrIdx + 5).trim() : markdown
  return { subject, preheader, body }
}

function injectHighlights(
  html: string,
  annotations: Annotation[],
  activeId: string | null,
): string {
  const sorted = [...annotations].sort(
    (a, b) => b.anchor_text.length - a.anchor_text.length,
  )
  let result = html
  for (const ann of sorted) {
    const cls = [
      'preview-issue-mark',
      `preview-issue-mark--${ann.rule_type}`,
      `preview-issue-mark--${ann.severity}`,
      ann.id === activeId ? 'preview-issue-mark--active' : '',
    ].filter(Boolean).join(' ')

    const ruleCode = ann.rule_id.split(' ')[0]
    const escaped = ann.anchor_text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    result = result.replace(
      new RegExp(escaped),
      `<mark class="${cls}" data-annotation-id="${ann.id}">${ann.anchor_text}<sup class="preview-issue-sup">${ruleCode}</sup></mark>`,
    )
  }
  return result
}

export function RenderedPreview({
  content,
  annotations,
  activeAnnotationId,
  onAnnotationClick,
  selectionMode,
}: Props) {
  const { subject, preheader, body } = useMemo(() => parseEmail(content), [content])

  const bodyHtml = useMemo(() => marked.parse(body) as string, [body])
  const bodyWithMarks = useMemo(
    () => injectHighlights(bodyHtml, annotations, activeAnnotationId),
    [bodyHtml, annotations, activeAnnotationId],
  )
  const preheaderWithMarks = useMemo(
    () => injectHighlights(preheader, annotations, activeAnnotationId),
    [preheader, annotations, activeAnnotationId],
  )

  function handleClick(e: React.MouseEvent) {
    const el = (e.target as HTMLElement).closest('[data-annotation-id]') as HTMLElement | null
    if (el?.dataset.annotationId) onAnnotationClick(el.dataset.annotationId)
  }

  return (
    <div className={styles.pane} data-testid="rendered-preview">
      <div className={styles.header}>
        <span className={styles.headerLeft}>
          <Eye size={11} />
          rendered email
        </span>
        {selectionMode && (
          <span className={styles.selectionHint}>Highlight text to refine</span>
        )}
      </div>

      <div className={styles.scroll} onClick={handleClick}>
        <div className={styles.client}>

          {/* ── Email client header chrome ── */}
          <div className={styles.clientChrome}>
            <div className={styles.subjectRow}>
              <span className={styles.subjectText}>{subject || 'No subject'}</span>
              <div className={styles.chromeActions}>
                <button className={styles.chromeBtn}><Reply size={13} /></button>
                <button className={styles.chromeBtn}><Forward size={13} /></button>
                <button className={styles.chromeBtn}><MoreHorizontal size={13} /></button>
              </div>
            </div>

            {/* Sender row */}
            <div className={styles.senderRow}>
              <div className={styles.avatar}>HL</div>
              <div className={styles.senderMeta}>
                <div className={styles.senderLine}>
                  <span className={styles.senderName}>Hargreaves Lansdown</span>
                  <span className={styles.senderEmail}>&lt;campaigns@hl.co.uk&gt;</span>
                </div>
                <div className={styles.recipientLine}>
                  <span className={styles.metaLabel}>To</span>
                  <span className={styles.metaValue}>[first_name] &lt;you@email.co.uk&gt;</span>
                </div>
              </div>
              <span className={styles.dateStamp}>Mon, 10 Mar 2025, 09:14</span>
            </div>

            {/* Metadata fields */}
            <div className={styles.metaFields}>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>Preheader</span>
                <span
                  className={styles.metaValue}
                  dangerouslySetInnerHTML={{ __html: preheaderWithMarks }}
                />
              </div>
              {annotations.length > 0 && (
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Review</span>
                  <span className={styles.metaValue}>
                    <span className={styles.fcaBadge}>
                      {annotations.filter(a => a.rule_type === 'fca').length} regulatory issues
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* ── Email body card ── */}
          <div className={styles.emailCard}>
            <div className={styles.emailHeader}>
              <span className={styles.emailBrand}>Hargreaves Lansdown</span>
              <div className={styles.emailHeaderNav}>
                <span>ISA</span>
                <span>SIPP</span>
                <span>Funds</span>
                <span>Help</span>
              </div>
            </div>

            {/* TODO: sanitize with DOMPurify once auth is in place */}
            <div
              className={styles.bodyContent}
              dangerouslySetInnerHTML={{ __html: bodyWithMarks }}
            />

            <div className={styles.emailFooter}>
              <span>Hargreaves Lansdown, One College Square South, Anchor Road, Bristol, BS1 5HL</span>
              <span>Unsubscribe · Privacy Policy · View in browser</span>
            </div>
          </div>

          {/* Attachment stub */}
          <div className={styles.attachmentRow}>
            <Paperclip size={11} />
            <span>No attachments</span>
          </div>

        </div>
      </div>
    </div>
  )
}
