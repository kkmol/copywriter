import { useRef, useState, useEffect } from 'react'
import { Code2, Columns2, Eye, Sparkles, Send, Figma } from 'lucide-react'
import { useEditorStore } from '@/stores/editorStore'
import { useUIStore } from '@/stores/uiStore'
import { useAgentStream } from '@/hooks/useAgentStream'
import { SAMPLE_MARKDOWN } from '@/lib/sampleDoc'
import { API_BASE } from '@/lib/api'
import { MarkdownEditor } from './MarkdownEditor'
import { RenderedPreview } from './RenderedPreview'
import { ReviewSidebar } from './ReviewSidebar'
import { SelectionPopover } from './SelectionPopover'
import { VariantModal } from './VariantModal'
import type { MarkdownEditorHandle, SelectionInfo } from './MarkdownEditor'
import type { PopoverPhase, RewriteOption } from './SelectionPopover'
import type { VariantResult } from './VariantModal'
import styles from './EditorView.module.css'

type Tab = 'markdown' | 'split' | 'preview'

const TABS: { id: Tab; label: string; Icon: React.FC<{ size?: number }> }[] = [
  { id: 'markdown', label: 'Markdown', Icon: Code2    },
  { id: 'split',    label: 'Split',    Icon: Columns2 },
  { id: 'preview',  label: 'Preview',  Icon: Eye      },
]

export function EditorView() {
  const [tab, setTab] = useState<Tab>('split')
  const [selectionMode, setSelectionMode] = useState(true)
  const [selection, setSelection] = useState<SelectionInfo | null>(null)
  const [popoverPhase, setPopoverPhase] = useState<PopoverPhase>('input')
  const [rewrites, setRewrites] = useState<RewriteOption[]>([])
  const [variantResult, setVariantResult] = useState<VariantResult | null>(null)

  const editorHandle = useRef<MarkdownEditorHandle>(null)
  const hasMounted   = useRef(false)
  const isRunningRef = useRef(false)

  const {
    content,
    annotations,
    resolvedIds,
    activeAnnotationId,
    setContent,
    setActiveAnnotation,
    resolveAnnotation,
  } = useEditorStore()

  const { role } = useUIStore()
  const { trigger, status, thinking } = useAgentStream()

  const editorContent = content || SAMPLE_MARKDOWN
  const visibleAnnotations = annotations.filter(a => !resolvedIds.has(a.id))
  const fcaCount   = visibleAnnotations.filter(a => a.rule_type === 'fca').length
  const styleCount = visibleAnnotations.filter(a => a.rule_type !== 'fca').length
  const isRunning  = status === 'running'
  const canEdit    = role !== 'viewer'

  useEffect(() => { isRunningRef.current = isRunning }, [isRunning])

  useEffect(() => {
    if (!hasMounted.current) { hasMounted.current = true; return }
    const t = setTimeout(() => {
      if (!isRunningRef.current) {
        trigger({ intent: 'review', brief: 'Review this email for regulatory compliance and brand style.' })
      }
    }, 2500)
    return () => clearTimeout(t)
  }, [editorContent]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleReview() {
    trigger({ intent: 'review', brief: 'Review this email for regulatory compliance and brand style.' })
  }

  function handleAccept(annotationId: string, rewrite: string) {
    const ann = annotations.find(a => a.id === annotationId)
    if (ann) setContent(editorContent.replace(ann.anchor_text, rewrite))
    resolveAnnotation(annotationId)
    setActiveAnnotation(null)
  }

  function dismissPopover() {
    editorHandle.current?.clearGeneratingMark()
    setSelection(null)
    setPopoverPhase('input')
    setRewrites([])
  }

  async function handleSelectionSubmit(instruction: string) {
    if (!selection) return
    setPopoverPhase('loading')
    editorHandle.current?.applyGeneratingMark(selection.from, selection.to)

    try {
      const res = await fetch(`${API_BASE}/selections/rewrite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: selection.text, instruction }),
      })
      const data = await res.json() as
        | { type: 'rewrites'; items: RewriteOption[] }
        | VariantResult

      editorHandle.current?.clearGeneratingMark()

      if (data.type === 'rewrites') {
        setRewrites(data.items)
        setPopoverPhase('results')
      } else {
        setVariantResult(data)
        setSelection(null)
        setPopoverPhase('input')
      }
    } catch {
      dismissPopover()
    }
  }

  function handleUseRewrite(content: string) {
    if (selection) {
      editorHandle.current?.replaceRange(selection.from, selection.to, content)
    }
    dismissPopover()
  }

  function handleUseSingleVariant(content: string) {
    if (selection) {
      editorHandle.current?.replaceRange(selection.from, selection.to, content)
    } else {
      setContent(editorContent + '\n\n' + content)
    }
    setVariantResult(null)
  }

  return (
    <div className={styles.shell}>
      {/* ── Toolbar ── */}
      <div className={styles.toolbar}>
        {/* View tabs */}
        <div className={styles.tabs}>
          {TABS.map(t => (
            <button
              key={t.id}
              className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
              onClick={() => setTab(t.id)}
            >
              <t.Icon size={11} />
              {t.label}
            </button>
          ))}
        </div>

        <div className={styles.toolbarDivider} />

        {/* Issue counts */}
        <div className={styles.counts}>
          {fcaCount > 0 && <span className={styles.countFca}>{fcaCount} Regulatory</span>}
          {styleCount > 0 && <span className={styles.countStyle}>{styleCount} style</span>}
        </div>

        {/* Right actions */}
        <div className={styles.toolbarRight}>
          {/* AI refine toggle */}
          {canEdit && (
            <button
              className={`${styles.aiRefineBtn} ${selectionMode ? styles.aiRefineBtnActive : ''}`}
              onClick={() => setSelectionMode(s => !s)}
              title="Highlight text in the preview to get AI rewrites"
            >
              <Sparkles size={11} />
              AI refine
            </button>
          )}

          <div className={styles.toolbarDivider} />

          {/* Integration stubs */}
          <button className={styles.integrationBtn} title="Send to Braze">
            <Send size={11} />
            Braze
          </button>
          <button className={styles.integrationBtn} title="Open in Figma">
            <Figma size={11} />
            Figma
          </button>

          <div className={styles.toolbarDivider} />

          {/* Review */}
          {canEdit && (
            <button
              className={`${styles.reviewBtn} ${isRunning ? styles.reviewBtnRunning : ''}`}
              onClick={handleReview}
              disabled={isRunning}
              data-testid="review-button"
            >
              {isRunning ? 'Reviewing…' : 'Review'}
            </button>
          )}
        </div>
      </div>

      {/* ── Thinking strip ── */}
      {thinking && (
        <div className={styles.thinkingStrip} data-testid="agent-status">
          <span className={styles.thinkingDot} />
          {thinking}
        </div>
      )}

      {/* ── Panes ── */}
      <div className={styles.panes}>
        {(tab === 'markdown' || tab === 'split') && (
          <MarkdownEditor
            ref={editorHandle}
            content={editorContent}
            onChange={setContent}
            annotations={visibleAnnotations}
            activeAnnotationId={activeAnnotationId}
            onAnnotationClick={setActiveAnnotation}
            onSelectionChange={canEdit ? (sel) => {
              setSelection(sel)
              if (sel) { setPopoverPhase('input'); setRewrites([]) }
            } : undefined}
            readOnly={!canEdit}
          />
        )}
        {(tab === 'preview' || tab === 'split') && (
          <RenderedPreview
            content={editorContent}
            annotations={visibleAnnotations}
            activeAnnotationId={activeAnnotationId}
            onAnnotationClick={setActiveAnnotation}
            selectionMode={selectionMode && canEdit}
          />
        )}

        {visibleAnnotations.length > 0 && (
          <ReviewSidebar
            annotations={visibleAnnotations}
            activeId={activeAnnotationId}
            onSelect={setActiveAnnotation}
            onAccept={handleAccept}
            onDismiss={(id) => { resolveAnnotation(id); setActiveAnnotation(null) }}
          />
        )}
      </div>

      {/* ── Selection popover ── */}
      {selection && (
        <SelectionPopover
          rect={selection.rect}
          phase={popoverPhase}
          selectedText={selection.text}
          rewrites={rewrites}
          onSubmit={handleSelectionSubmit}
          onUse={handleUseRewrite}
          onDismiss={dismissPopover}
        />
      )}

      {/* ── Variant modal ── */}
      {variantResult && (
        <VariantModal
          result={variantResult}
          onClose={() => setVariantResult(null)}
          onUseSingle={handleUseSingleVariant}
        />
      )}
    </div>
  )
}
