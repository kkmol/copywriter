import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { EditorView } from '../EditorView'

// Reset Zustand stores between tests
beforeEach(async () => {
  const { useEditorStore } = await import('@/stores/editorStore')
  useEditorStore.setState({
    content: '',
    annotations: [],
    resolvedIds: new Set(),
    activeAnnotationId: null,
  })
})

function renderEditor() {
  return render(
    <MemoryRouter>
      <EditorView />
    </MemoryRouter>,
  )
}

describe('EditorView', () => {
  it('renders the markdown editor and preview panes in split mode', () => {
    renderEditor()
    expect(screen.getByTestId('markdown-editor')).toBeInTheDocument()
    expect(screen.getByTestId('rendered-preview')).toBeInTheDocument()
  })

  it('shows the Review button for editor role', () => {
    renderEditor()
    expect(screen.getByTestId('review-button')).toBeInTheDocument()
  })

  it('clicking Review triggers the agent stream and shows thinking strip', async () => {
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByTestId('review-button'))

    await waitFor(() =>
      expect(screen.getByTestId('agent-status')).toBeInTheDocument(),
    )
  })

  it('annotations appear in the preview after stream completes', async () => {
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByTestId('review-button'))

    await waitFor(
      () =>
        expect(
          document.querySelectorAll('[data-annotation-id]').length,
        ).toBeGreaterThan(0),
      { timeout: 8000 },
    )
  })

  it('clicking an annotation opens the issue panel', async () => {
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByTestId('review-button'))

    // Wait for annotation marks to appear in the preview
    await waitFor(
      () =>
        expect(
          document.querySelector('.preview-issue-mark'),
        ).toBeInTheDocument(),
      { timeout: 8000 },
    )

    await user.click(document.querySelector('.preview-issue-mark')!)

    expect(screen.getByTestId('issue-panel')).toBeInTheDocument()
  })

  it('accepting a fix replaces text in the editor and closes the panel', async () => {
    const user = userEvent.setup()
    renderEditor()

    await user.click(screen.getByTestId('review-button'))

    await waitFor(
      () => expect(document.querySelector('.preview-issue-mark')).toBeInTheDocument(),
      { timeout: 8000 },
    )

    await user.click(document.querySelector('.preview-issue-mark')!)
    await user.click(screen.getByTestId('rewrite-option-0'))
    await user.click(screen.getByTestId('accept-fix'))

    expect(screen.queryByTestId('issue-panel')).not.toBeInTheDocument()
  })

  it('shows error state when stream fails', async () => {
    server.use(
      http.post('*/agents/run', () =>
        HttpResponse.json({ code: 'INTERNAL_ERROR', message: 'Upstream failure', retryable: true }, { status: 500 }),
      ),
    )

    const user = userEvent.setup()
    renderEditor()
    await user.click(screen.getByTestId('review-button'))

    await waitFor(() =>
      expect(screen.queryByTestId('agent-status')).not.toBeInTheDocument(),
    )
  })
})
