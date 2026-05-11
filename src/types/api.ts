// Shared domain types — mirrors backend/shared/models.py

export type RuleType = 'fca' | 'brand' | 'readability'
export type Severity = 'high' | 'medium' | 'low'
export type Section = 'subjectLine' | 'preheader' | 'body' | 'cta' | 'legalFooter'
export type UserRole = 'admin' | 'editor' | 'viewer'
export type AgentIntent = 'write' | 'review' | 'campaign' | 'servicing'
export type AgentName = 'orchestrator' | 'copy' | 'review' | 'audience'
export type AgentTool = 'kb_retrieval' | 'web_search' | 'braze_api' | 'submit_draft' | 'submit_review'

export interface CtaBlock {
  label: string
  url: string
}

export interface EmailDraft {
  subject_line: string
  preheader: string
  body: string
  cta: CtaBlock
  legal_footer: string
}

export interface AnnotationSource {
  type: 'rule' | 'web' | 'brand' | 'email'
  label: string
  url?: string
}

export interface Annotation {
  id: string
  rule_id: string
  rule_type: RuleType
  severity: Severity
  section: Section
  anchor_text: string
  title?: string
  explanation: string
  rewrites: string[]
  sources?: AnnotationSource[]
}

export interface ReviewResult {
  passed_fca: boolean
  annotations: Annotation[]
}

export interface PaginatedResponse<T> {
  items: T[]
  count: number
  total: number
  nextToken: string | null
}

export interface ApiError {
  code: string
  message: string
  retryable: boolean
  requestId: string
  details?: Record<string, string[]>
}

// SSE event types
export type SSEEventType =
  | 'session_created'
  | 'agent_thinking'
  | 'tool_start'
  | 'tool_complete'
  | 'draft_ready'
  | 'review_complete'
  | 'iteration'
  | 'user_input_needed'
  | 'complete'
  | 'error'

export interface SSEEnvelope<T = unknown> {
  event: SSEEventType
  sessionId: string
  sequence: number
  payload: T
  ts: string
}

// ── Collection / Campaign / Servicing types ───────────────────────────────

export type CollectionType = 'campaign' | 'servicing' | 'oneoff'
export type EmailStatus = 'sent' | 'draft' | 'planned'
export type TemplateStatus = 'up-to-date' | 'needs-review' | 'fca-flagged' | 'ai-updated'
export type FCAStatus = 'ok' | 'review' | 'flagged'

export interface AudienceSegment {
  id: string
  name: string
  color: string
  count: number
}

export interface EmailVariant {
  audienceId: string
  subject: string
  status: EmailStatus
  openRate?: string
  clickRate?: string
  fcaFlag?: boolean
}

export interface CollectionEmail {
  id: string
  name: string
  sendDate: string
  status: EmailStatus
  variants: EmailVariant[]
}

export interface CollectionBrief {
  goal: string
  audiences?: AudienceSegment[]
  brandGuidelines?: string
  fcaNotes?: string
}

export interface Collection {
  id: string
  type: CollectionType
  name: string
  goal?: string
  emails?: CollectionEmail[]
  brief?: CollectionBrief
}

export interface ServiceTemplate {
  id: string
  name: string
  category: string
  status: TemplateStatus
  fcaStatus: FCAStatus
  channel: string
  lastEdited: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AgentRunRequest {
  intent: AgentIntent
  brief: string
  documentId?: string
  campaignId?: string
  attachments?: Array<{
    s3Key: string
    mimeType: 'application/pdf' | 'text/plain' | 'text/markdown'
  }>
}
