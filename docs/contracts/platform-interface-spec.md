# HL Copywriter Platform — Interface Specification

Version: 1.0.0  
Status: Draft  
Last updated: 2026-05-11

---

## Contents

1. [Cross-Cutting Standards](#1-cross-cutting-standards)
2. [SPEC-001 Static Site & CDN](#spec-001-static-site--cdn)
3. [SPEC-002 Authentication](#spec-002-authentication)
4. [SPEC-003 Review Agent (SSE)](#spec-003-review-agent)
5. [SPEC-004 Selection Rewrite](#spec-004-selection-rewrite)
6. [SPEC-005 Collection Chat](#spec-005-collection-chat)
7. [SPEC-006 Documents](#spec-006-documents)
8. [SPEC-007 Collections](#spec-007-collections)
9. [SPEC-008 Emails & Variants](#spec-008-emails--variants)
10. [SPEC-009 Annotations](#spec-009-annotations)
11. [SPEC-010 Templates](#spec-010-templates)
12. [SPEC-011 Knowledge Base Management](#spec-011-knowledge-base-management)

---

## 1. Cross-Cutting Standards

### 1.1 Base URL

```
Production:  https://api.copywriter.hl.co.uk/v1
Staging:     https://api.staging.copywriter.hl.co.uk/v1
```

All routes in this document are relative to this base.

### 1.2 Authentication

Every request (except `/auth/*`) must carry a Cognito-issued JWT:

```
Authorization: Bearer <id_token>
```

API Gateway validates the JWT against the Cognito User Pool before the Lambda is invoked. A missing or expired token returns `401` before any Lambda cold start occurs.

### 1.3 Request & Response Headers

**Required on every request:**

| Header | Value |
|---|---|
| `Authorization` | `Bearer <jwt>` |
| `Content-Type` | `application/json` |
| `X-Request-Id` | Client-generated UUID v4 |

**Present on every response:**

| Header | Value |
|---|---|
| `X-Request-Id` | Echo of request header, or generated if absent |
| `X-Response-Time` | Milliseconds, integer string |
| `Content-Type` | `application/json` or `text/event-stream` |

### 1.4 Standard Error Envelope

All non-2xx responses return:

```json
{
  "code": "SNAKE_CASE_CODE",
  "message": "Human-readable description",
  "requestId": "uuid",
  "details": {}
}
```

**Standard error codes:**

| HTTP | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Request body or params failed schema validation |
| 401 | `UNAUTHORIZED` | Missing, expired, or malformed JWT |
| 403 | `FORBIDDEN` | Valid JWT but insufficient role for this action |
| 404 | `NOT_FOUND` | Resource does not exist |
| 409 | `CONFLICT` | Duplicate resource or state conflict |
| 422 | `BUSINESS_RULE_VIOLATION` | Structurally valid request rejected by business logic |
| 429 | `RATE_LIMITED` | Exceeds per-user or per-org rate limit |
| 500 | `INTERNAL_ERROR` | Unhandled server error |
| 503 | `SERVICE_UNAVAILABLE` | Downstream dependency unavailable (Bedrock, DynamoDB) |

### 1.5 Pagination

List endpoints returning potentially large collections use cursor-based pagination:

```
GET /collections?limit=25&cursor=<opaque_string>

Response:
{
  "items": [...],
  "nextCursor": "<opaque_string> | null",
  "total": 142
}
```

Default `limit`: 25. Maximum `limit`: 100.

### 1.6 Structured Logging

Every Lambda must emit one structured JSON log line per request:

```json
{
  "level": "INFO|WARN|ERROR",
  "requestId": "uuid",
  "userId": "user#u1",
  "orgId": "hl",
  "path": "/v1/collections",
  "method": "GET",
  "statusCode": 200,
  "durationMs": 47,
  "service": "get-collections",
  "timestamp": "2025-03-10T09:14:00.000Z"
}
```

Additional fields are permitted. No PII (email body content, user names) in logs at INFO level. PII permitted at DEBUG level only, which must be disabled in production by default.

### 1.7 Monitoring Requirements

All Lambda functions must publish the following custom CloudWatch metrics under namespace `HLCopywriter`:

| Metric | Unit | Alarm threshold |
|---|---|---|
| `Errors` | Count | >5 in 5 min |
| `Latency` | Milliseconds (P99) | >3000ms |
| `Throttles` | Count | >10 in 5 min |

API Gateway must have access logging enabled and the following alarms:

| Alarm | Condition |
|---|---|
| `API5xxRate` | >1% of requests return 5xx over 5 min |
| `API4xxRate` | >10% of requests return 4xx over 5 min |

### 1.8 Rate Limits

Applied per `userId` at API Gateway level using a usage plan:

| Tier | Requests/sec | Burst |
|---|---|---|
| Default (all users) | 10 | 50 |
| Review agent | 2 | 5 |

### 1.9 CORS

Allowed origins: `https://copywriter.hl.co.uk`, `https://staging.copywriter.hl.co.uk`  
Allowed methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`  
Allowed headers: `Authorization, Content-Type, X-Request-Id`  
Max age: 86400

### 1.10 Roles

| Role | Identifier | Capabilities |
|---|---|---|
| Admin | `admin` | Full access including KB management for all tiers |
| Compliance | `compliance` | Manage Regulatory KB, read all |
| Brand Manager | `brand-manager` | Manage Brand ToV KB, read all |
| Team Lead | `team-lead` | Manage Team Style KB, edit campaigns |
| Writer | `writer` | Edit own documents, manage Writer Style KB (own only) |
| Viewer | `viewer` | Read-only across all resources |

Role is stored in the Cognito JWT as a custom claim `custom:role`.

---

## SPEC-001: Static Site & CDN

### Purpose

Serve the compiled React SPA to end users via CloudFront. All API traffic is routed through CloudFront to the same custom domain, eliminating CORS complexity.

### Infrastructure Contract

**S3 Bucket:**
- Block all public access: enabled
- Versioning: enabled
- Server-side encryption: `AES-256`
- Object ownership: `BucketOwnerEnforced`
- Lifecycle rule: expire non-current versions after 30 days

**CloudFront Distribution:**

| Setting | Value |
|---|---|
| Origin | S3 via Origin Access Control (OAC) |
| Price class | PriceClass_100 (US, EU) |
| Viewer protocol | Redirect HTTP to HTTPS |
| TLS | ACM certificate, TLSv1.2_2021 minimum |
| Compress | Enabled |
| Default root object | `index.html` |
| Custom error responses | 403 → `/index.html` 200; 404 → `/index.html` 200 |

**Cache behaviours:**

| Path pattern | Cache TTL | Headers forwarded |
|---|---|---|
| `/api/*` | No cache (origin request) | `Authorization`, `Content-Type`, `X-Request-Id` |
| `/assets/*` | 1 year (immutable, content-hashed) | None |
| `*` (default) | No cache | None |

**Security headers (CloudFront response headers policy):**

| Header | Value |
|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; connect-src 'self' https://cognito-idp.eu-west-2.amazonaws.com` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |

### Frontend Acceptance Criteria

- [ ] App loads over HTTPS with valid certificate at production domain
- [ ] Direct navigation to any route (e.g. `/editor/e1`) returns the app, not a 404
- [ ] HTTP requests are redirected to HTTPS (not shown as error)
- [ ] Static assets (`/assets/*`) are served with `Cache-Control: max-age=31536000, immutable`
- [ ] `index.html` is served with `Cache-Control: no-cache, no-store`
- [ ] All security headers are present in responses
- [ ] Deploying a new build invalidates `index.html` and serves updated app within 60 seconds

### Backend / Infrastructure Acceptance Criteria

- [ ] S3 bucket has no public access policy; direct S3 URL returns 403
- [ ] OAC is the only way to read objects from the bucket
- [ ] CloudFront invalidation for `/index.html` and `/api/*` runs on every deployment
- [ ] CloudWatch alarm fires if origin error rate exceeds 1% over 5 minutes
- [ ] Versioning is enabled; previous build artifacts are recoverable for 30 days

---

## SPEC-002: Authentication

### Purpose

Authenticate users via Cognito. Issue JWTs used by all subsequent API calls. Manage user roles.

### Infrastructure Contract

**Cognito User Pool:**
- MFA: optional (TOTP)
- Password policy: minimum 12 characters, requires uppercase, number, symbol
- Token validity: ID token 1 hour, refresh token 30 days
- User pool attributes: `email` (required, verified), `custom:role`, `custom:orgId`
- Triggers: post-confirmation Lambda sets `custom:orgId = 'hl'` and `custom:role = 'writer'` as defaults

**Cognito App Client:**
- Auth flows: `ALLOW_USER_SRP_AUTH`, `ALLOW_REFRESH_TOKEN_AUTH`
- No client secret (public SPA client)
- Callback URLs: `https://copywriter.hl.co.uk/auth/callback`, `https://staging.copywriter.hl.co.uk/auth/callback`

### Interface Contract

Authentication is handled by the AWS Amplify Auth library on the frontend. The following flows are required:

**Sign in:**
```
amplify Auth.signIn(email, password)
→ CognitoUserSession { idToken, accessToken, refreshToken }
```

**Token refresh (automatic):**
```
amplify Auth.currentSession()
→ refreshes silently if id token is within 5 minutes of expiry
```

**Sign out:**
```
amplify Auth.signOut()
→ clears local session, redirects to /
```

**Get current user role:**
```
const session = await Auth.currentSession()
const role = session.getIdToken().payload['custom:role']
```

### Frontend Acceptance Criteria

- [ ] Unauthenticated users are redirected to `/login` from any protected route
- [ ] Login form shows field-level validation errors (invalid email format, password too short)
- [ ] On successful login, user is redirected to the route they originally requested
- [ ] JWT is stored in memory (not localStorage) and refreshed automatically before expiry
- [ ] On 401 response from any API call, session is cleared and user is redirected to `/login`
- [ ] `custom:role` from the JWT controls which UI elements are visible (edit buttons, KB management, etc.)
- [ ] Sign out clears all local state and redirects to `/login`

### Backend Acceptance Criteria

- [ ] API Gateway JWT authorizer rejects tokens signed by any issuer other than the provisioned User Pool
- [ ] Expired tokens return `401 UNAUTHORIZED` before Lambda invocation
- [ ] Post-confirmation trigger sets default role and orgId on every new user
- [ ] Admin role can be assigned via Cognito console or a restricted `PATCH /users/:id/role` endpoint
- [ ] CloudWatch alarm fires on >10 failed authentication attempts per user per 5 minutes (brute force signal)

---

## SPEC-003: Review Agent

### Purpose

Run a multi-tier compliance and style review of an email document. Returns a stream of server-sent events including thinking steps, tool calls, and individual annotations as they are generated.

### Interface Contract

```
POST /agents/run
Content-Type: application/json
Authorization: Bearer <jwt>

Invocation mode: Lambda response streaming
```

**Request body:**

```typescript
{
  documentId: string           // "email#e1"
  content: string              // full markdown document
  rulesets: RulesetTier[]      // ["regulatory", "brand-tov", "team-style", "writer-style"]
  brief?: string               // optional context for the agent
  sessionId?: string           // client-generated UUID, echoed in all SSE events
}

type RulesetTier = 'regulatory' | 'brand-tov' | 'team-style' | 'writer-style'
```

**Response: `text/event-stream`**

Each event is a JSON-encoded `SSEEnvelope`:

```typescript
interface SSEEnvelope {
  event:     'thinking' | 'tool_start' | 'tool_end' | 'annotation' | 'done' | 'error'
  sessionId: string
  sequence:  number       // monotonically increasing per session
  ts:        string       // ISO timestamp
  payload:   object       // shape varies by event type — see below
}
```

**Event payloads:**

```typescript
// thinking — agent reasoning step
{ label: string }

// tool_start — knowledge base retrieval or other tool
{ agent: string, tool: string, label: string }

// tool_end
{ agent: string, tool: string, durationMs: number }

// annotation — one review finding
{
  annotation: Annotation   // full Annotation object (see SPEC-009)
}

// done — review complete
{
  sessionId: string
  annotationCount: number
  durationMs: number
  passedRegulatory: boolean
}

// error — unrecoverable failure
{
  code: string
  message: string
  retryable: boolean
}
```

**SSE wire format:**

```
data: {"event":"thinking","sessionId":"...","sequence":1,"ts":"...","payload":{"label":"Retrieving regulatory rules…"}}\n\n
data: {"event":"annotation","sessionId":"...","sequence":2,...}\n\n
data: {"event":"done","sessionId":"...","sequence":5,...}\n\n
```

### Error Handling

If the Lambda cannot establish a stream, it returns a standard JSON error (non-streaming):

```
HTTP 503
{ "code": "SERVICE_UNAVAILABLE", "message": "Bedrock AgentCore unavailable", ... }
```

If the stream is established but fails mid-review, an `error` event is emitted before the stream closes:

```json
{ "event": "error", "payload": { "code": "AGENT_TIMEOUT", "message": "...", "retryable": true } }
```

### Frontend Acceptance Criteria

- [ ] While streaming, a "Reviewing…" indicator is shown and the Review button is disabled
- [ ] Each `thinking` event updates the thinking strip text in the toolbar
- [ ] Each `annotation` event adds a highlight in both the editor and preview panes immediately (not batched)
- [ ] `done` event clears the thinking strip and re-enables the Review button
- [ ] An `error` event with `retryable: true` shows a retry prompt; `retryable: false` shows a persistent error
- [ ] If the connection drops (network error), the client shows a reconnect prompt — it does not reconnect automatically
- [ ] Content changes trigger an automatic re-review after a 2.5-second debounce, only if no review is currently running
- [ ] The `rulesets` sent are derived from the collection's configured tiers, not hardcoded

### Backend Acceptance Criteria

- [ ] Lambda is configured with `InvokeMode: RESPONSE_STREAM`
- [ ] `sequence` integers are monotonically increasing within a session; gaps are not permitted
- [ ] Every `annotation` event is also written to DynamoDB under the review record before the event is emitted
- [ ] The stream closes cleanly (no hanging connections) after `done` or `error`
- [ ] Maximum stream duration: 60 seconds; if the agent has not completed, emit `error` with `code: AGENT_TIMEOUT` and close
- [ ] Only knowledge base indexes for the requested `rulesets` are queried — no cross-tier leakage
- [ ] Review result (`passedRegulatory`, `annotationCount`, `durationMs`) written to DynamoDB review record on `done`
- [ ] Lambda timeout set to 65 seconds (5 second buffer above max stream duration)
- [ ] Dead letter queue configured; failed invocations not silently dropped

---

## SPEC-004: Selection Rewrite

### Purpose

Generate three labelled rewrite options for a user-selected span of text, with an optional instruction. Used by the Selection Popover in the editor.

### Interface Contract

```
POST /selections/rewrite
```

**Request body:**

```typescript
{
  documentId: string
  text: string           // the selected text, max 2000 characters
  instruction: string    // user instruction, max 500 characters
  ruleContext?: string   // optional: which tier the selection relates to
}
```

**Response `200`:**

```typescript
{
  type: 'rewrites'
  items: RewriteOption[]
}

interface RewriteOption {
  label: string        // "Creative" | "Precise" | "Concise" (or tier-appropriate labels)
  text: string         // the rewrite
  rationale?: string   // brief explanation of the approach
}
```

**Response `200` (variant generation):**

When the instruction implies a new variant rather than a rewrite (e.g. "write a version for dormant customers"):

```typescript
{
  type: 'variant'
  subject: string
  preheader: string
  body: string
  variantLabel: string
}
```

**Error codes specific to this endpoint:**

| Code | Condition |
|---|---|
| `TEXT_TOO_LONG` | `text` exceeds 2000 characters |
| `INSTRUCTION_TOO_LONG` | `instruction` exceeds 500 characters |
| `EMPTY_TEXT` | `text` is blank or whitespace only |

### Frontend Acceptance Criteria

- [ ] Selection popover appears when the user selects text in the editor with selection mode active
- [ ] Instruction field accepts free text; submitting empty instruction is not permitted (button disabled)
- [ ] A loading state is shown from submission until the response arrives
- [ ] Three rewrite options are displayed with their labels; selecting one highlights it
- [ ] Accepting a rewrite replaces the selected text in the editor at the exact selection range
- [ ] If `type: 'variant'` is returned, the variant modal is shown instead of the rewrite list
- [ ] Network errors dismiss the popover and show a toast notification

### Backend Acceptance Criteria

- [ ] Exactly three `RewriteOption` items are returned in the `rewrites` array
- [ ] Labels match the tier-appropriate set: regulatory → `['Safe', 'Direct', 'Minimal change']`; brand → `['Creative', 'Precise', 'Concise']`; default → `['Creative', 'Precise', 'Concise']`
- [ ] Each rewrite option is substantively different from the others
- [ ] Timeout: 15 seconds; return `503` if Bedrock does not respond in time
- [ ] Input text is sanitised before passing to the model (strip HTML, control characters)
- [ ] Lambda reserved concurrency: 10 (prevent unbounded scaling)

---

## SPEC-005: Collection Chat

### Purpose

Conversational AI assistant scoped to a specific collection. Provides analysis, recommendations, and content suggestions based on collection state.

### Interface Contract

```
POST /collections/{collectionId}/chat
```

**Request body:**

```typescript
{
  message: string            // user message, max 1000 characters
  collectionType: CollectionType
  history?: ChatTurn[]       // last N turns for context (max 10)
}

interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

type CollectionType = 'campaign' | 'servicing' | 'oneoff'
```

**Response `200`:**

```typescript
{
  reply: string
  suggestedFollowUps?: string[]   // optional: 2-3 follow-up prompts
}
```

**Error codes specific to this endpoint:**

| Code | Condition |
|---|---|
| `MESSAGE_TOO_LONG` | `message` exceeds 1000 characters |
| `COLLECTION_NOT_FOUND` | `collectionId` does not exist |
| `HISTORY_TOO_LONG` | `history` exceeds 10 turns |

### Frontend Acceptance Criteria

- [ ] Chat panel persists thread state in localStorage keyed by collection ID across sessions
- [ ] History of up to 10 turns is sent with each request
- [ ] A typing indicator is shown from submission until response arrives
- [ ] `suggestedFollowUps` are rendered as tappable chips below the response
- [ ] The input field is cleared after submission; focus returns to input after response
- [ ] If `collectionId` is invalid (404), an inline error replaces the panel content

### Backend Acceptance Criteria

- [ ] Lambda validates that `collectionId` exists and belongs to the requesting user's `orgId`
- [ ] Collection metadata (type, goal, email count, status summary) is injected into the system prompt; the full email content is not sent
- [ ] Timeout: 20 seconds
- [ ] Response is not streamed (non-streaming invoke); typing indicator is sufficient UX
- [ ] `suggestedFollowUps` must be contextually relevant to the reply, not generic

---

## SPEC-006: Documents

### Purpose

Read and persist the markdown content of an email document being edited.

### Interface Contract

```
GET  /documents/{documentId}
PUT  /documents/{documentId}
```

**`GET` response `200`:**

```typescript
{
  id: string
  content: string           // raw markdown
  version: number           // monotonically increasing integer
  updatedAt: string         // ISO
  updatedBy: string         // userId
}
```

**`PUT` request body:**

```typescript
{
  content: string           // raw markdown, max 50,000 characters
  expectedVersion: number   // optimistic concurrency — must match current version
}
```

**`PUT` response `200`:**

```typescript
{
  id: string
  version: number           // incremented
  updatedAt: string
}
```

**Error codes specific to these endpoints:**

| Code | Condition |
|---|---|
| `VERSION_CONFLICT` | `expectedVersion` does not match current version (409) |
| `CONTENT_TOO_LONG` | `content` exceeds 50,000 characters |
| `DOCUMENT_NOT_FOUND` | Document ID does not exist (404) |
| `FORBIDDEN` | User's role is `viewer` (403) |

### Frontend Acceptance Criteria

- [ ] Document content is loaded on editor mount and populates the editor
- [ ] Content is auto-saved with a 1-second debounce after every change
- [ ] The current `version` is stored locally and sent as `expectedVersion` on every save
- [ ] A `VERSION_CONFLICT` (409) response triggers a conflict resolution prompt showing the remote version
- [ ] A "Saving…" / "Saved" indicator reflects the auto-save state
- [ ] Viewer role users see the document content but cannot edit; the save path is never called

### Backend Acceptance Criteria

- [ ] `PUT` is idempotent for the same `content` and `expectedVersion`
- [ ] `version` is incremented atomically using a DynamoDB conditional write; no two writes produce the same version
- [ ] Document content is stored in DynamoDB (not S3) given the 50KB max size
- [ ] Last 10 versions are retained for audit; older versions are purged by a scheduled Lambda
- [ ] Timeout: 3 seconds

---

## SPEC-007: Collections

### Purpose

CRUD operations for campaign, servicing, and one-off email collections.

### Interface Contract

```
GET    /collections
POST   /collections
GET    /collections/{collectionId}
PATCH  /collections/{collectionId}
DELETE /collections/{collectionId}
```

**`GET /collections` query parameters:**

| Parameter | Type | Default |
|---|---|---|
| `type` | `campaign \| servicing \| oneoff` | all |
| `status` | `active \| draft \| archived` | `active,draft` |
| `limit` | integer 1–100 | 25 |
| `cursor` | string | — |

**Collection object:**

```typescript
interface Collection {
  id: string
  orgId: string
  type: CollectionType
  name: string
  goal: string
  channel: string
  status: 'active' | 'draft' | 'archived'
  rulesets: RulesetTier[]      // tiers active for this collection's reviews
  emailCount: number
  createdAt: string
  createdBy: string
  updatedAt: string
}
```

**`POST` request:**

```typescript
{
  type: CollectionType
  name: string              // max 120 characters
  goal: string              // max 500 characters
  channel: string
  rulesets: RulesetTier[]   // at minimum ['regulatory'] must be included
}
```

**`PATCH` request:** partial `Collection` fields; `type`, `orgId`, `createdAt`, `createdBy` are immutable.

**`DELETE` response:** `204 No Content`. Soft delete only — sets `status: 'archived'`, does not destroy data.

**Error codes:**

| Code | Condition |
|---|---|
| `REGULATORY_TIER_REQUIRED` | `rulesets` does not include `'regulatory'` (422) |
| `NAME_TAKEN` | A collection with the same name exists for the org (409) |

### Frontend Acceptance Criteria

- [ ] Collections list respects `type` and `status` filter parameters
- [ ] Creating a collection without `regulatory` in the rulesets is blocked in the UI and by the API
- [ ] Archiving a collection removes it from the active list but does not delete data
- [ ] Collection name is validated for max length client-side before submission
- [ ] Pagination loads additional items on scroll (infinite scroll, not page numbers)

### Backend Acceptance Criteria

- [ ] `regulatory` tier is enforced server-side regardless of what the client sends
- [ ] `orgId` is taken from the JWT claim, never from the request body
- [ ] List query uses a GSI on `orgId + createdAt`; table scan is not permitted
- [ ] Timeout: 3 seconds

---

## SPEC-008: Emails & Variants

### Purpose

Manage emails within a collection and their audience-targeted variants.

### Interface Contract

```
GET    /collections/{collectionId}/emails
POST   /collections/{collectionId}/emails
GET    /emails/{emailId}
PATCH  /emails/{emailId}
GET    /emails/{emailId}/variants
POST   /emails/{emailId}/variants
PATCH  /emails/{emailId}/variants/{variantId}
```

**Email object:**

```typescript
interface CollectionEmail {
  id: string
  collectionId: string
  name: string
  status: 'planned' | 'draft' | 'in-review' | 'approved' | 'sent'
  scheduledAt?: string
  sentAt?: string
  channel: string
  variants: EmailVariant[]
}

interface EmailVariant {
  id: string
  emailId: string
  audienceId: string
  subject: string
  preheader: string
  content: string
  regulatoryFlag: boolean      // true if any unresolved regulatory annotation
  openRate?: number
  clickRate?: number
}
```

**`POST /collections/{collectionId}/emails` request:**

```typescript
{
  name: string
  scheduledAt?: string
  channel: string
}
```

**`POST /emails/{emailId}/variants` request:**

```typescript
{
  audienceId: string
  subject: string
  preheader: string
  content: string
}
```

**Error codes:**

| Code | Condition |
|---|---|
| `DUPLICATE_AUDIENCE` | A variant for this `audienceId` already exists on the email (409) |
| `COLLECTION_MISMATCH` | `emailId` does not belong to `collectionId` (403) |
| `REGULATORY_FLAG_BLOCK` | Attempting to set `status: 'approved'` while `regulatoryFlag: true` (422) |

### Frontend Acceptance Criteria

- [ ] An email cannot be moved to `approved` status if any variant has `regulatoryFlag: true`; the UI shows a blocking message
- [ ] Variant open/click rates are displayed as read-only (populated from Braze integration, not editable)
- [ ] Email status transitions follow the defined order: `planned → draft → in-review → approved → sent`; backwards transitions are blocked in the UI

### Backend Acceptance Criteria

- [ ] `regulatoryFlag` on a variant is computed from the presence of any unresolved `regulatory`-tier annotation on that variant's latest review; it is not a client-supplied field
- [ ] Attempting to approve an email with `regulatoryFlag: true` on any variant returns `422 REGULATORY_FLAG_BLOCK`
- [ ] Timeout: 3 seconds

---

## SPEC-009: Annotations

### Purpose

Store, retrieve, and resolve review annotations generated by the Review Agent.

### Interface Contract

```
GET    /reviews/{reviewId}/annotations
PATCH  /annotations/{annotationId}/resolve
PATCH  /annotations/{annotationId}/accept
```

**Annotation object:**

```typescript
interface Annotation {
  id: string
  reviewId: string
  ruleId: string
  ruleType: 'fca' | 'brand' | 'team' | 'writer'
  severity: 'high' | 'medium' | 'low' | 'conversion' | 'optional'
  section: 'subject' | 'preheader' | 'body'
  anchorText: string
  title: string
  explanation: string
  rewrites: string[]            // exactly 3 items
  sources: AnnotationSource[]
  resolvedAt?: string
  resolvedBy?: string
  acceptedRewrite?: string
}

interface AnnotationSource {
  type: 'rule' | 'web' | 'brand' | 'email'
  label: string
  url?: string
}
```

**`PATCH /annotations/{id}/resolve` request:**

```typescript
{ reason?: string }   // optional dismissal reason
```

**`PATCH /annotations/{id}/accept` request:**

```typescript
{ rewrite: string }   // the accepted rewrite text
```

Both `resolve` and `accept` set `resolvedAt` and `resolvedBy` from the JWT. Once resolved, an annotation cannot be re-opened via the API.

**Error codes:**

| Code | Condition |
|---|---|
| `ALREADY_RESOLVED` | Annotation has already been resolved (409) |
| `REWRITE_NOT_IN_SET` | `rewrite` value is not one of the annotation's `rewrites` (422) |

### Frontend Acceptance Criteria

- [ ] Resolved annotations are filtered from the review sidebar immediately on accept/dismiss (optimistic update)
- [ ] If the accept/resolve API call fails, the annotation is restored to the sidebar and an error toast is shown
- [ ] The `ruleId` and `ruleType` are displayed in the annotation badge using human-readable labels (Regulatory, Brand ToV, etc.)
- [ ] `sources` are displayed in the sidebar as reference cards with icons by source type
- [ ] Annotations are sorted in the sidebar: `high` severity first, then `medium`, then `low`; within the same severity, `fca` type before `brand`

### Backend Acceptance Criteria

- [ ] `rewrites` array always contains exactly 3 items; the agent prompt enforces this
- [ ] `REWRITE_NOT_IN_SET` validation compares the submitted `rewrite` against the stored `rewrites` array
- [ ] `resolvedBy` is set from `userId` in the JWT, never from the request body
- [ ] Resolving or accepting an annotation updates `regulatoryFlag` on the parent variant if applicable
- [ ] Timeout: 3 seconds

---

## SPEC-010: Templates

### Purpose

Manage servicing email templates. Support browsing by category, status-based filtering, and bulk operations.

### Interface Contract

```
GET    /templates
GET    /templates/{templateId}
PATCH  /templates/{templateId}
POST   /templates/bulk-review
POST   /templates/bulk-update
```

**`GET /templates` query parameters:**

| Parameter | Type |
|---|---|
| `category` | string |
| `status` | `up-to-date \| needs-review \| reg-flagged \| ai-updated` |
| `regStatus` | `ok \| review \| flagged` |
| `search` | string (name search) |
| `limit` | integer 1–100 |
| `cursor` | string |

**Template object:**

```typescript
interface ServiceTemplate {
  id: string
  orgId: string
  name: string
  category: string
  status: 'up-to-date' | 'needs-review' | 'reg-flagged' | 'ai-updated'
  regStatus: 'ok' | 'review' | 'flagged'
  channel: string
  content?: string          // only returned on GET /templates/{id}
  lastEdited: string
  lastEditedBy: string
  lastReviewedAt?: string
}
```

**`POST /templates/bulk-review` request:**

```typescript
{
  ids: string[]             // max 20 template IDs
  rulesets: RulesetTier[]
}
```

**`POST /templates/bulk-review` response `202 Accepted`:**

```typescript
{
  jobId: string
  queued: number
  estimatedDurationSeconds: number
}
```

Bulk review is asynchronous. Status is polled at `GET /jobs/{jobId}`.

**`GET /jobs/{jobId}` response:**

```typescript
{
  jobId: string
  status: 'queued' | 'running' | 'completed' | 'failed'
  processed: number
  total: number
  errors: { templateId: string, message: string }[]
}
```

**Error codes:**

| Code | Condition |
|---|---|
| `BULK_LIMIT_EXCEEDED` | More than 20 IDs in bulk request (400) |
| `JOB_NOT_FOUND` | `jobId` does not exist (404) |

### Frontend Acceptance Criteria

- [ ] Template list supports client-side search within the current page; server-side search used for full-text across all templates
- [ ] Bulk review triggers polling of `GET /jobs/{jobId}` every 3 seconds until `status: 'completed'` or `'failed'`
- [ ] `reg-flagged` status templates are visually distinguished (red indicator) and sorted to the top of their category
- [ ] Bulk operations show a confirmation dialog with the count of affected templates before proceeding

### Backend Acceptance Criteria

- [ ] Bulk review enqueues one SQS message per template; a worker Lambda processes them with concurrency limit of 5
- [ ] Job status is updated atomically in DynamoDB; `processed` count increments per completed template
- [ ] If any template in a bulk job fails, the job continues processing remaining items; `errors` array accumulates failures
- [ ] `GET /templates` uses GSI on `category + status`; no full table scan
- [ ] Timeout for single template operations: 3 seconds; bulk review job Lambda timeout: 5 minutes

---

## SPEC-011: Knowledge Base Management

### Purpose

Allow authorised users to upload, manage, and monitor documents in the four review tier knowledge bases. Documents are chunked, embedded, and stored in S3 Vectors for retrieval during reviews.

### Infrastructure

| Resource | Description |
|---|---|
| S3 bucket `hl-copywriter-kb-docs` | Raw uploaded documents, private |
| S3 Vectors `hl-copywriter-vectors` | Four named indexes: `regulatory`, `brand-tov`, `team-style`, `writer-style` |
| Lambda `ingest-document` | Triggered by S3 event on `kb-docs` upload |
| Lambda `delete-document` | Deletes document + its vectors from S3 Vectors |

### Interface Contract

```
GET    /kb/{tier}
GET    /kb/{tier}/documents/{documentId}
POST   /kb/{tier}/upload-url
POST   /kb/{tier}/documents/{documentId}/ingest
DELETE /kb/{tier}/documents/{documentId}
POST   /kb/{tier}/search
```

Where `{tier}` is one of: `regulatory` | `brand-tov` | `team-style` | `writer-style`

---

**`GET /kb/{tier}` — list documents**

Response `200`:
```typescript
{
  tier: KBTier
  documentCount: number
  lastUpdatedAt: string
  documents: KBDocument[]
}
```

---

**`POST /kb/{tier}/upload-url` — request a presigned upload URL**

Request:
```typescript
{
  filename: string         // original filename, max 255 characters
  contentType: string      // "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document" | "text/plain"
  sizeBytes: number        // client-reported size, max 20MB
}
```

Response `200`:
```typescript
{
  documentId: string       // pre-generated UUID, used for subsequent calls
  uploadUrl: string        // presigned S3 PUT URL, valid for 15 minutes
  expiresAt: string        // ISO
}
```

The client PUTs the file binary directly to `uploadUrl`. On completion, the client calls the `ingest` endpoint.

---

**`POST /kb/{tier}/documents/{documentId}/ingest` — trigger ingestion**

No request body.

Response `202`:
```typescript
{
  documentId: string
  status: 'processing'
}
```

This triggers the `ingest-document` Lambda asynchronously. Status is polled via `GET /kb/{tier}/documents/{documentId}`.

---

**`GET /kb/{tier}/documents/{documentId}` — get document status**

Response `200`:
```typescript
interface KBDocument {
  id: string
  tier: KBTier
  filename: string
  contentType: string
  sizeBytes: number
  status: 'uploading' | 'processing' | 'indexed' | 'failed'
  chunkCount: number
  uploadedAt: string
  uploadedBy: string         // userId
  lastIndexedAt?: string
  errorMessage?: string
}
```

---

**`DELETE /kb/{tier}/documents/{documentId}` — delete document**

Response `204`. Deletes the source file from S3, all associated vectors from S3 Vectors, and the DynamoDB record.

---

**`POST /kb/{tier}/search` — test retrieval (admin only)**

Request:
```typescript
{
  query: string
  topK?: number    // default 5, max 20
}
```

Response `200`:
```typescript
{
  results: {
    text: string
    score: number
    documentId: string
    filename: string
    chunkIndex: number
  }[]
}
```

---

**Document ingestion pipeline (internal, not client-facing):**

```
S3 upload complete
    │
    ▼
ingest-document Lambda
    ├── 1. Download document from S3
    ├── 2. Extract text
    │       PDF  → pdf-parse (Lambda layer)
    │       DOCX → mammoth (Lambda layer)
    │       TXT  → direct read
    ├── 3. Chunk: 500-token windows, 50-token overlap
    ├── 4. Embed: Bedrock amazon.titan-embed-text-v2 (batch, max 100 chunks/request)
    ├── 5. Write vectors to S3 Vectors index for tier
    │       Vector metadata: { documentId, chunkIndex, text, filename }
    ├── 6. Update DynamoDB: status = 'indexed', chunkCount, lastIndexedAt
    └── On failure: Update DynamoDB: status = 'failed', errorMessage
         → publish to DLQ for retry or manual inspection
```

**Error codes:**

| Code | Condition |
|---|---|
| `UNSUPPORTED_FILE_TYPE` | `contentType` not in allowed set (400) |
| `FILE_TOO_LARGE` | `sizeBytes` > 20MB (400) |
| `TIER_FORBIDDEN` | Role does not have permission to manage this tier (403) |
| `DOCUMENT_NOT_FOUND` | `documentId` does not exist in this tier (404) |
| `INGEST_FAILED` | Ingestion Lambda failed; see `errorMessage` on document (422) |

**Role permissions per tier:**

| Tier | Permitted roles |
|---|---|
| `regulatory` | `admin`, `compliance` |
| `brand-tov` | `admin`, `brand-manager` |
| `team-style` | `admin`, `team-lead` |
| `writer-style` | `admin`, own documents only (`writer` role, scoped by userId) |

### Frontend Acceptance Criteria

- [ ] Each tier section is only visible and accessible to users with the appropriate role
- [ ] Upload accepts PDF, DOCX, and TXT files only; other file types are rejected client-side before the presigned URL is requested
- [ ] Files larger than 20MB are rejected client-side
- [ ] After upload, the ingest endpoint is called automatically; the document card shows `Processing…` status
- [ ] While any document has `status: 'processing'`, the page polls `GET /kb/{tier}/documents/{id}` every 3 seconds
- [ ] A failed document (`status: 'failed'`) shows the `errorMessage` and a retry button (which calls ingest again)
- [ ] Deleting a document shows a confirmation dialog stating the document and its vectors will be permanently removed
- [ ] The test search (`POST /kb/{tier}/search`) UI is visible to `admin` role only

### Backend Acceptance Criteria

- [ ] Presigned URL is scoped to the exact S3 key for the `documentId`; it cannot be used to overwrite another document
- [ ] Presigned URL expires after 15 minutes; the ingest endpoint rejects requests where the S3 object does not exist
- [ ] Ingestion Lambda is idempotent: re-running ingest for the same `documentId` deletes existing vectors before writing new ones
- [ ] Ingestion Lambda has a DLQ configured; failed messages are retained for 7 days
- [ ] Chunk size and overlap are configurable via SSM Parameter Store without Lambda redeployment
- [ ] S3 Vectors write operations are batched (max 100 vectors per request)
- [ ] `DELETE` is atomic: vectors are deleted from S3 Vectors before the DynamoDB record is removed; partial deletes are retried
- [ ] `writer-style` tier enforces userId scoping at the Lambda level; the JWT `userId` claim is used, not a client-supplied parameter
- [ ] Timeout for upload-url and status endpoints: 3 seconds. Timeout for ingest Lambda: 5 minutes.
- [ ] CloudWatch alarm on ingest DLQ depth > 0

---

## Appendix A — DynamoDB Table Summary

Table: `hl-copywriter` (single table, on-demand)

| PK | SK | Entity |
|---|---|---|
| `ORG#{orgId}` | `COLLECTION#{type}#{id}` | Collection ref |
| `COLLECTION#{id}` | `META` | Collection |
| `COLLECTION#{id}` | `EMAIL#{id}` | Email |
| `COLLECTION#{id}` | `CHAT#{iso8601}#{msgId}` | Chat message |
| `EMAIL#{id}` | `VARIANT#{id}` | Email variant |
| `REVIEW#{id}` | `ANNOTATION#{id}` | Annotation |
| `EMAIL#{id}` | `REVIEW#{id}` | Review run |
| `TEMPLATE#{id}` | `META` | Service template |
| `USER#{id}` | `PROFILE` | User profile |
| `KB#{tier}` | `DOCUMENT#{id}` | KB document metadata |
| `KB#writer-style#{userId}` | `DOCUMENT#{id}` | Writer-scoped KB doc |
| `JOB#{id}` | `META` | Async job status |

**GSIs:**

| GSI | PK | SK | Use |
|---|---|---|---|
| `byOrg` | `orgId` | `createdAt` | List collections for org |
| `byCategory` | `category` | `status` | Filter templates |
| `byTierStatus` | `tier` | `status#{uploadedAt}` | Poll processing KB docs |

---

## Appendix B — Lambda Inventory

| Function | Trigger | Timeout | Memory |
|---|---|---|---|
| `review-agent` | API GW (streaming) | 65s | 512MB |
| `rewrite-selection` | API GW | 15s | 256MB |
| `collection-chat` | API GW | 20s | 256MB |
| `get-document` | API GW | 3s | 128MB |
| `put-document` | API GW | 3s | 128MB |
| `list-collections` | API GW | 3s | 128MB |
| `mutate-collection` | API GW | 3s | 128MB |
| `list-templates` | API GW | 3s | 128MB |
| `bulk-review-enqueue` | API GW | 5s | 128MB |
| `bulk-review-worker` | SQS | 5min | 256MB |
| `get-kb-documents` | API GW | 3s | 128MB |
| `upload-url` | API GW | 3s | 128MB |
| `ingest-document` | S3 event | 5min | 512MB |
| `delete-document` | API GW | 10s | 128MB |
| `kb-search` | API GW | 5s | 128MB |
| `cognito-post-confirm` | Cognito trigger | 5s | 128MB |
| `purge-doc-versions` | EventBridge (daily) | 5min | 128MB |

All functions: runtime `nodejs22.x`, architecture `arm64`, X-Ray tracing enabled.
