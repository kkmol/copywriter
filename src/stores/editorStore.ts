import { create } from 'zustand'
import type { Annotation } from '@/types/api'

interface EditorStore {
  content: string
  annotations: Annotation[]
  resolvedIds: Set<string>
  activeAnnotationId: string | null
  setContent: (content: string) => void
  setAnnotations: (annotations: Annotation[]) => void
  setActiveAnnotation: (id: string | null) => void
  resolveAnnotation: (id: string) => void
}

export const useEditorStore = create<EditorStore>((set) => ({
  content: '',
  annotations: [],
  resolvedIds: new Set(),
  activeAnnotationId: null,
  setContent: (content) => set({ content }),
  setAnnotations: (annotations) => set({ annotations }),
  setActiveAnnotation: (id) => set({ activeAnnotationId: id }),
  resolveAnnotation: (id) =>
    set((s) => ({ resolvedIds: new Set([...s.resolvedIds, id]) })),
}))
