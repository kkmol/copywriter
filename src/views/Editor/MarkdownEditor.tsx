import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { EditorView } from '@codemirror/view'
import type { ViewUpdate } from '@codemirror/view'
import {
  annotationField, annotationTheme, setAnnotationEffect,
  generatingField, generatingTheme, setGeneratingEffect,
} from './editorDecorations'
import type { SelectionRect } from './SelectionPopover'
import type { Annotation } from '@/types/api'
import styles from './MarkdownEditor.module.css'

export interface SelectionInfo {
  from: number
  to: number
  text: string
  rect: SelectionRect
}

export interface MarkdownEditorHandle {
  replaceRange(from: number, to: number, text: string): void
  applyGeneratingMark(from: number, to: number): void
  clearGeneratingMark(): void
}

interface Props {
  content: string
  onChange: (content: string) => void
  annotations: Annotation[]
  activeAnnotationId: string | null
  onAnnotationClick: (id: string) => void
  onSelectionChange?: (sel: SelectionInfo | null) => void
  readOnly?: boolean
}

export const MarkdownEditor = forwardRef<MarkdownEditorHandle, Props>(
  function MarkdownEditor(
    {
      content,
      onChange,
      annotations,
      activeAnnotationId,
      onAnnotationClick,
      onSelectionChange,
      readOnly = false,
    },
    ref,
  ) {
    const editorRef = useRef<ReactCodeMirrorRef>(null)

    useImperativeHandle(ref, () => ({
      replaceRange(from, to, text) {
        editorRef.current?.view?.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
        })
      },
      applyGeneratingMark(from, to) {
        editorRef.current?.view?.dispatch({
          effects: setGeneratingEffect.of({ from, to }),
        })
      },
      clearGeneratingMark() {
        editorRef.current?.view?.dispatch({
          effects: setGeneratingEffect.of(null),
        })
      },
    }))

    // Keep callbacks current without recreating extensions
    const onClickRef = useRef(onAnnotationClick)
    const onSelectionRef = useRef(onSelectionChange)
    useLayoutEffect(() => {
      onClickRef.current = onAnnotationClick
      onSelectionRef.current = onSelectionChange
    })

    // Debounce timer for selection popover (only fire on mouse-up, not mid-drag)
    const selTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    // Stable click + selection listener
    const clickHandler = useMemo(
      () =>
        EditorView.domEventHandlers({
          click(e) {
            const el = (e.target as HTMLElement).closest(
              '[data-annotation-id]',
            ) as HTMLElement | null
            if (el?.dataset.annotationId) {
              onClickRef.current(el.dataset.annotationId)
              return true
            }
          },
        }),
      [],
    )

    // Push annotation changes into the stable StateField via effect
    useEffect(() => {
      editorRef.current?.view?.dispatch({
        effects: setAnnotationEffect.of({ annotations, activeId: activeAnnotationId }),
      })
    }, [annotations, activeAnnotationId])

    function handleUpdate(update: ViewUpdate) {
      if (!update.selectionSet) return

      if (selTimerRef.current) clearTimeout(selTimerRef.current)

      const sel = update.state.selection.main
      if (sel.empty) {
        onSelectionRef.current?.(null)
        return
      }

      const text = update.state.doc.sliceString(sel.from, sel.to)
      if (text.trim().length < 4) {
        onSelectionRef.current?.(null)
        return
      }

      // Debounce so popover only appears when user stops dragging
      selTimerRef.current = setTimeout(() => {
        const coords = update.view.coordsAtPos(sel.to)
        if (coords) {
          onSelectionRef.current?.({ from: sel.from, to: sel.to, text, rect: coords })
        }
      }, 150)
    }

    const extensions = useMemo(
      () => [markdown(), annotationField, annotationTheme, generatingField, generatingTheme, clickHandler],
      [clickHandler],
    )

    return (
      <div className={styles.pane} data-testid="markdown-editor">
        <div className={styles.header}>
          <span className={styles.label}>source</span>
        </div>
        <div className={styles.editor}>
          <CodeMirror
            ref={editorRef}
            value={content}
            onChange={onChange}
            onUpdate={handleUpdate}
            extensions={extensions}
            readOnly={readOnly}
            basicSetup={{
              lineNumbers: true,
              foldGutter: false,
              highlightActiveLine: true,
              highlightSelectionMatches: false,
            }}
            style={{ height: '100%' }}
          />
        </div>
      </div>
    )
  },
)
