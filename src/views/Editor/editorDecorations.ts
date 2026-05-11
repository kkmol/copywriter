import { StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView } from '@codemirror/view'
import type { DecorationSet } from '@codemirror/view'
import type { Range } from '@codemirror/state'
import type { Annotation } from '@/types/api'

// ── Generating mark ──────────────────────────────────────────────────────────

export const setGeneratingEffect = StateEffect.define<{ from: number; to: number } | null>()

export const generatingField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decs, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setGeneratingEffect)) {
        if (effect.value === null) return Decoration.none
        const { from, to } = effect.value
        return Decoration.set([
          Decoration.mark({ class: 'cm-generating-mark' }).range(from, to),
        ])
      }
    }
    return decs.map(tr.changes)
  },
  provide: f => EditorView.decorations.from(f),
})

export const generatingTheme = EditorView.baseTheme({
  '.cm-generating-mark': {
    background: 'rgba(15, 100, 121, 0.14)',
    borderRadius: '3px',
    animation: 'cm-gen-pulse 1.4s ease-in-out infinite',
  },
})

interface AnnotationEffectValue {
  annotations: Annotation[]
  activeId: string | null
}

export const setAnnotationEffect = StateEffect.define<AnnotationEffectValue>()

function buildDecorations(
  content: string,
  annotations: Annotation[],
  activeId: string | null,
): DecorationSet {
  const marks: Range<Decoration>[] = []

  for (const ann of annotations) {
    const pos = content.indexOf(ann.anchor_text)
    if (pos === -1) continue

    marks.push(
      Decoration.mark({
        class: [
          'cm-issue-mark',
          `cm-issue-mark--${ann.rule_type}`,
          `cm-issue-mark--${ann.severity}`,
          ann.id === activeId ? 'cm-issue-mark--active' : '',
        ]
          .filter(Boolean)
          .join(' '),
        attributes: { 'data-annotation-id': ann.id },
      }).range(pos, pos + ann.anchor_text.length),
    )
  }

  marks.sort((a, b) => a.from - b.from)
  return marks.length ? Decoration.set(marks) : Decoration.none
}

// Stable extension — defined once at module level, updated via effects
export const annotationField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(field, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setAnnotationEffect)) {
        return buildDecorations(
          tr.state.doc.toString(),
          effect.value.annotations,
          effect.value.activeId,
        )
      }
    }
    // Remap positions when document changes
    return field.map(tr.changes)
  },
  provide: f => EditorView.decorations.from(f),
})

// Global styles injected once for mark classes
export const annotationTheme = EditorView.baseTheme({
  '.cm-issue-mark': {
    borderBottom: '2px solid transparent',
    borderRadius: '2px 2px 0 0',
    cursor: 'pointer',
    paddingBottom: '1px',
    transition: 'background 150ms',
  },
  // FCA
  '.cm-issue-mark--fca.cm-issue-mark--high': {
    background: 'rgba(176, 70, 60, 0.12)',
    borderBottomColor: '#B0463C',
  },
  '.cm-issue-mark--fca.cm-issue-mark--medium': {
    background: 'rgba(194, 138, 61, 0.12)',
    borderBottomColor: '#C28A3D',
  },
  '.cm-issue-mark--fca.cm-issue-mark--low': {
    background: 'rgba(74, 108, 140, 0.10)',
    borderBottomColor: '#4A6C8C',
  },
  // Brand / style
  '.cm-issue-mark--brand.cm-issue-mark--high': {
    background: 'rgba(91, 138, 107, 0.12)',
    borderBottomColor: '#5B8A6B',
  },
  '.cm-issue-mark--brand.cm-issue-mark--medium': {
    background: 'rgba(107, 106, 96, 0.12)',
    borderBottomColor: '#6B6A60',
  },
  '.cm-issue-mark--brand.cm-issue-mark--low': {
    background: 'rgba(184, 180, 164, 0.15)',
    borderBottomColor: '#B8B4A4',
  },
  // Active state — darker background
  '.cm-issue-mark--active': {
    background: 'rgba(176, 70, 60, 0.24) !important',
  },
})
