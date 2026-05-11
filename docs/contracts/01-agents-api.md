# Agents API Contract

## POST /agents/run

Starts an agent session. Returns a Server-Sent Events stream for the duration of the run.

### Request

```typescript
{
  intent: "write" | "review" | "campaign" | "servicing";
  brief: string;            // 1–2000 chars
  documentId?: string;      // required when intent === "review"
  campaignId?: string;      // required when intent === "campaign" and continuing
  attachments?: Array<{
    s3Key: string;          // must be under the caller's user prefix
    mimeType: "application/pdf" | "text/plain" | "text/markdown";
  }>;
}
```

### Response headers

```
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache
X-Accel-Buffering: no
X-Request-Id: <echoed>
X-Session-Id: <session_id>
```

### SSE event envelope

Every event on the stream is a JSON object:

```typescript
{
  event: SSEEventType;
  sessionId: string;
  sequence: number;      // starts at 1, increments by 1 — never skips
  payload: object;       // typed per event below
  ts: string;            // ISO 8601 UTC
}
```

Written to the stream as:

```
id: <sequence>
event: <event_type>
data: <JSON payload envelope>

```

### SSE event types and payloads

#### `session_created`
```typescript
{ sessionId: string; intent: string; estimatedSteps: number }
```

#### `agent_thinking`
```typescript
{ agent: "orchestrator" | "copy" | "review" | "audience"; thought: string }
```

#### `tool_start`
```typescript
{
  agent: "orchestrator" | "copy" | "review" | "audience";
  tool: "kb_retrieval" | "web_search" | "braze_api" | "submit_draft" | "submit_review";
  label: string;   // human-readable for the thinking overlay UI
}
```

#### `tool_complete`
```typescript
{
  agent: string;
  tool: string;
  durationMs: number;
}
```

#### `draft_ready`
```typescript
{
  emailIndex: number;       // 0-based
  audienceId: string;
  draft: EmailDraft;        // see shared types
}
```

#### `review_complete`
```typescript
{
  emailIndex: number;
  audienceId: string;
  passedFca: boolean;
  annotations: Annotation[];  // see shared types
}
```

#### `iteration`
```typescript
{
  emailIndex: number;
  audienceId: string;
  iteration: number;          // 1-based count of retry attempts
  blockingIssues: string[];   // annotation IDs driving the retry
}
```

#### `user_input_needed`
```typescript
{
  reason: "max_iterations_exceeded" | "unresolvable_fca";
  blockingAnnotations: Annotation[];
}
```
Stream stays open after `user_input_needed` — client may send a follow-up via
`POST /agents/{sessionId}/continue`.

#### `complete`
```typescript
{
  campaignId?: string;
  documentId?: string;
  summaryStats: {
    emailCount: number;
    annotationCount: number;
    fcaPassed: boolean;
    iterationCount: number;
    totalDurationMs: number;
  };
}
```

#### `error`
```typescript
{
  code: string;
  message: string;
  retryable: boolean;
}
```
Stream closes after `error`.

---

## POST /agents/{sessionId}/continue

Resumes a session paused at `user_input_needed`.

```typescript
// Request
{
  userGuidance: string;   // 1–1000 chars, user instruction for how to proceed
}

// Response: 200 text/event-stream — same SSE format, continues from pause point
// 404 if sessionId not found or session not in paused state
// 409 if session already complete or errored
```

---

## GET /agents/{sessionId}/status

Lightweight poll endpoint for clients that cannot maintain SSE connection.

```typescript
// Response 200
{
  sessionId: string;
  status: "running" | "paused" | "complete" | "error";
  currentStep: string;
  progress: number;    // 0–100
  lastEventSequence: number;
}
```

---

## Acceptance criteria

### Request validation

#### AC-AGT-001: Missing intent
- **Type**: unit
- **Given**: POST body has `brief` but no `intent`
- **When**: `POST /agents/run` is called
- **Then**: `400` with `details.intent: ["required field missing"]`

#### AC-AGT-002: Intent value out of enum
- **Type**: unit
- **Given**: `intent: "summarise"` (not in enum)
- **When**: `POST /agents/run` is called
- **Then**: `400` with `details.intent` describing valid values

#### AC-AGT-003: Brief too long
- **Type**: unit
- **Given**: `brief` is 2001 characters
- **When**: `POST /agents/run` is called
- **Then**: `400` with `details.brief: ["exceeds maximum length of 2000"]`

#### AC-AGT-004: Brief empty string
- **Type**: unit
- **Given**: `brief: ""`
- **When**: `POST /agents/run` is called
- **Then**: `400` with `details.brief: ["must be at least 1 character"]`

#### AC-AGT-005: Review intent without documentId
- **Type**: unit
- **Given**: `intent: "review"` with no `documentId`
- **When**: `POST /agents/run` is called
- **Then**: `400` with `details.documentId: ["required when intent is review"]`

#### AC-AGT-006: Attachment s3Key outside caller prefix
- **Type**: unit + integration
- **Given**: `attachments[0].s3Key` references another user's prefix (e.g. `/users/other-user/doc.pdf`)
- **When**: `POST /agents/run` is called
- **Then**: `403` with `code: "FORBIDDEN"` — not a 400

#### AC-AGT-007: Attachment object too large
- **Type**: integration
- **Given**: `attachments[0].s3Key` points to an S3 object > 10MB
- **When**: `POST /agents/run` is called
- **Then**: `413` with `code: "PAYLOAD_TOO_LARGE"`

#### AC-AGT-008: Unsupported attachment mimeType
- **Type**: unit
- **Given**: `attachments[0].mimeType: "image/png"`
- **When**: `POST /agents/run` is called
- **Then**: `400` with `details["attachments[0].mimeType"]` listing valid types

### SSE stream behaviour

#### AC-AGT-009: First event arrives within 2 seconds
- **Type**: integration
- **Given**: a valid request
- **When**: `POST /agents/run` is called
- **Then**: the first SSE event is received within 2000ms of the request being sent

#### AC-AGT-010: session_created is always the first event
- **Type**: integration
- **Given**: a valid request
- **When**: the SSE stream opens
- **Then**: the first event has `event: "session_created"` and `sequence: 1`

#### AC-AGT-011: Sequence is monotonically increasing with no gaps
- **Type**: integration
- **Given**: a complete agent run producing N events
- **When**: all events are collected
- **Then**: sequence values are `[1, 2, 3, ..., N]` with no duplicates or gaps

#### AC-AGT-012: complete or error is always the final event
- **Type**: integration
- **Given**: any agent run that finishes
- **When**: the stream closes
- **Then**: the last event before stream close is either `complete` or `error`

#### AC-AGT-013: draft_ready payload validates against EmailDraft schema
- **Type**: integration
- **Given**: a `write` or `campaign` run completes successfully
- **When**: a `draft_ready` event is received
- **Then**: the `payload.draft` object passes Zod `EmailDraftSchema.parse()` without throwing

#### AC-AGT-014: review_complete payload validates against ReviewResult schema
- **Type**: integration
- **Given**: a `review` run completes
- **When**: a `review_complete` event is received
- **Then**: `payload` passes Zod `ReviewResultSchema.parse()` without throwing

#### AC-AGT-015: passed_fca false when high-severity FCA annotation present
- **Type**: unit + integration
- **Given**: the Review Agent produces a `high` severity `fca` annotation
- **When**: `review_complete` is emitted
- **Then**: `payload.passedFca === false`

#### AC-AGT-016: anchor_text is a verbatim substring of the referenced draft section
- **Type**: unit
- **Given**: a `review_complete` event with annotations
- **When**: each annotation is checked against the corresponding `draft_ready` draft
- **Then**: `annotation.anchorText` is a verbatim substring of `draft[annotation.section]`
- **Note**: case-sensitive exact match

#### AC-AGT-017: Reconnect with Last-Event-Id resumes from correct position
- **Type**: integration
- **Given**: a client disconnects mid-stream after receiving sequence 5
- **When**: the client reconnects with header `Last-Event-Id: 5`
- **Then**: the stream resumes from sequence 6 — events 1–5 are not re-sent

#### AC-AGT-018: iteration count never exceeds maxIterations
- **Type**: unit
- **Given**: the Review Agent blocks on every iteration
- **When**: the Orchestrator runs the copy→review loop
- **Then**: at most 3 `iteration` events are emitted before `user_input_needed` is sent

#### AC-AGT-019: user_input_needed blockingAnnotations is non-empty
- **Type**: unit
- **Given**: max iterations is exceeded
- **When**: `user_input_needed` is emitted
- **Then**: `payload.blockingAnnotations` has at least one entry with `severity: "high"`

#### AC-AGT-020: error event closes the stream
- **Type**: integration
- **Given**: the Orchestrator encounters an unrecoverable error
- **When**: `error` is emitted
- **Then**: the SSE stream closes within 500ms of the error event

### Continue endpoint

#### AC-AGT-021: Continue on non-paused session returns 409
- **Type**: unit
- **Given**: a session with `status: "complete"`
- **When**: `POST /agents/{sessionId}/continue` is called
- **Then**: `409` with `code: "CONFLICT"` and message indicating the session is not in a pausable state

#### AC-AGT-022: Continue on unknown sessionId returns 404
- **Type**: unit
- **Given**: a sessionId that does not exist in DynamoDB
- **When**: `POST /agents/{sessionId}/continue` is called
- **Then**: `404` with `code: "NOT_FOUND"`

#### AC-AGT-023: Continue resumes from the paused email index
- **Type**: integration
- **Given**: a session paused at `emailIndex: 2` due to `max_iterations_exceeded`
- **When**: `POST /agents/{sessionId}/continue` is called with valid `userGuidance`
- **Then**: the resumed stream emits events for `emailIndex: 2` onward — not from 0

### Auth

#### AC-AGT-024: viewer group cannot start agent runs
- **Type**: unit + integration
- **Given**: a valid token for a `viewer` group user
- **When**: `POST /agents/run` is called
- **Then**: `403`

#### AC-AGT-025: editor group can start agent runs
- **Type**: integration
- **Given**: a valid token for an `editor` group user
- **When**: `POST /agents/run` is called with a valid body
- **Then**: `200` and an SSE stream opens
