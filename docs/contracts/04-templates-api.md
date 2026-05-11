# Templates API Contract (Servicing)

## Endpoints

```
GET    /templates                           List templates
GET    /templates/{templateId}              Get a single template
PATCH  /templates/{templateId}              Update a template
POST   /templates/bulk-update              Async bulk AI update
GET    /templates/bulk-update/{jobId}      Poll bulk job status
```

### Group permissions

| Endpoint                          | admin | editor | viewer |
|-----------------------------------|-------|--------|--------|
| GET /templates                    | ✓     | ✓      | ✓      |
| GET /templates/:id                | ✓     | ✓      | ✓      |
| PATCH /templates/:id              | ✓     | ✓      | ✗      |
| POST /templates/bulk-update       | ✓     | ✓      | ✗      |
| GET /templates/bulk-update/:jobId | ✓     | ✓      | ✓      |

---

## Domain types

```typescript
type TemplateStatus = "up-to-date" | "needs-review" | "fca-flagged" | "ai-updated";
type FcaStatus = "ok" | "review" | "flagged";
type TemplateCategory =
  | "account"
  | "transactions"
  | "regulatory"
  | "product"
  | "security"
  | "tax"
  | "welcome";

interface Template {
  id: string;                   // tmpl_[a-z0-9]{12}
  name: string;
  category: TemplateCategory;
  status: TemplateStatus;
  fcaStatus: FcaStatus;
  channel: string[];            // e.g. ["Email", "SMS"]
  draft: EmailDraft;            // see shared types
  annotations: Annotation[];    // see shared types
  lastEditedBy: string;         // Cognito sub
  lastEditedAt: string;         // ISO 8601 UTC
  version: number;
}

interface BulkUpdateJob {
  jobId: string;                // job_[a-z0-9]{12}
  status: "queued" | "running" | "complete" | "error";
  templateIds: string[];
  processed: number;
  total: number;
  errors: Array<{
    templateId: string;
    reason: string;
  }>;
  startedAt: string;
  completedAt?: string;
}
```

---

## GET /templates

```
Query params:
  category?   TemplateCategory
  status?     TemplateStatus
  fcaStatus?  FcaStatus
  search?     string, 1–100 chars, matches against template name
  limit?      integer 1–100, default 50
  nextToken?  opaque cursor
```

```typescript
// Response 200
{
  items: Template[];
  count: number;
  total: number;
  nextToken: string | null;
}
```

---

## GET /templates/{templateId}

```typescript
// Response 200: Template
// Response 404 if not found
```

---

## PATCH /templates/{templateId}

```typescript
// Request — all fields optional except version
{
  name?: string;
  status?: TemplateStatus;
  draft?: EmailDraft;
  annotations?: Annotation[];
  version: number;              // required for optimistic concurrency
}

// Response 200: Template (incremented version)
// Response 409 if version mismatch
```

---

## POST /templates/bulk-update

Enqueues an async job to run the AI agent over each selected template. Returns immediately.

```typescript
// Request
{
  templateIds: string[];        // 1–50 template IDs
  updateType: "ai-rewrite" | "fca-review" | "both";
  instructions?: string;        // 0–1000 chars, additional guidance to the agent
}

// Response 202
{
  jobId: string;
  queuePosition: number;        // estimated position in SQS FIFO queue
  estimatedStartMs: number;     // estimated ms until processing starts
}
```

---

## GET /templates/bulk-update/{jobId}

```typescript
// Response 200: BulkUpdateJob
// Response 404 if jobId not found
```

---

## Acceptance criteria

### GET /templates

#### AC-TMPL-001: Category filter
- **Type**: integration
- **Given**: templates across multiple categories
- **When**: `GET /templates?category=regulatory` is called
- **Then**: all returned items have `category === "regulatory"`

#### AC-TMPL-002: Multiple filters compose with AND
- **Type**: integration
- **Given**: templates with mixed category and fcaStatus
- **When**: `GET /templates?category=regulatory&fcaStatus=flagged` is called
- **Then**: only templates matching both conditions are returned

#### AC-TMPL-003: Search is case-insensitive substring match on name
- **Type**: unit + integration
- **Given**: a template named "Annual pension statement"
- **When**: `GET /templates?search=pension` is called
- **Then**: that template is in the results

#### AC-TMPL-004: Search too long
- **Type**: unit
- **Given**: `search` param is 101 characters
- **When**: `GET /templates` is called
- **Then**: `400` with `details.search: ["exceeds maximum length of 100"]`

#### AC-TMPL-005: Limit up to 100
- **Type**: unit
- **Given**: `limit=100`
- **When**: `GET /templates` is called
- **Then**: `200` — `limit=100` is valid

#### AC-TMPL-006: Limit above 100
- **Type**: unit
- **Given**: `limit=101`
- **When**: `GET /templates` is called
- **Then**: `400` with `details.limit: ["must be between 1 and 100"]`

#### AC-TMPL-007: viewer can list templates
- **Type**: integration
- **Given**: valid viewer token
- **When**: `GET /templates` is called
- **Then**: `200` — viewers have read access

### GET /templates/{templateId}

#### AC-TMPL-008: Not found
- **Type**: unit
- **Given**: `templateId: "tmpl_doesnotexist"`
- **When**: `GET /templates/tmpl_doesnotexist` is called
- **Then**: `404` with `code: "NOT_FOUND"`

#### AC-TMPL-009: Returns full draft and annotations
- **Type**: integration
- **Given**: a template with a populated `draft` and `annotations`
- **When**: `GET /templates/{id}` is called
- **Then**: response includes full `EmailDraft` object and `annotations` array — not empty or truncated

### PATCH /templates/{templateId}

#### AC-TMPL-010: Missing version
- **Type**: unit
- **Given**: PATCH body with `status: "up-to-date"` but no `version`
- **When**: `PATCH /templates/{id}` is called
- **Then**: `400` with `details.version: ["required field missing"]`

#### AC-TMPL-011: Stale version
- **Type**: unit + integration
- **Given**: template at `version: 5`; PATCH body has `version: 4`
- **When**: `PATCH /templates/{id}` is called
- **Then**: `409` with `code: "CONFLICT"`

#### AC-TMPL-012: PATCH updates lastEditedBy and lastEditedAt
- **Type**: unit + integration
- **Given**: a valid PATCH from user with Cognito sub `xyz789`
- **When**: `PATCH /templates/{id}` is called
- **Then**: response `template.lastEditedBy === "xyz789"` and `lastEditedAt` is within 5 seconds of now

#### AC-TMPL-013: PATCH with draft updates status to needs-review
- **Type**: unit
- **Given**: template with `status: "up-to-date"`; PATCH body contains `draft`
- **When**: `PATCH /templates/{id}` is called
- **Then**: response `template.status === "needs-review"` — direct draft edits always trigger review

#### AC-TMPL-014: viewer cannot PATCH
- **Type**: unit
- **Given**: valid viewer token
- **When**: `PATCH /templates/{id}` is called
- **Then**: `403`

### POST /templates/bulk-update

#### AC-TMPL-015: Empty templateIds
- **Type**: unit
- **Given**: `templateIds: []`
- **When**: `POST /templates/bulk-update` is called
- **Then**: `400` with `details.templateIds: ["must contain at least one template ID"]`

#### AC-TMPL-016: Too many templateIds
- **Type**: unit
- **Given**: `templateIds` array with 51 entries
- **When**: `POST /templates/bulk-update` is called
- **Then**: `400` with `details.templateIds: ["exceeds maximum of 50 templates per job"]`

#### AC-TMPL-017: Unknown templateId in batch
- **Type**: unit
- **Given**: `templateIds: ["tmpl_known12345", "tmpl_doesnotexist"]`
- **When**: `POST /templates/bulk-update` is called
- **Then**: `400` with message listing unrecognised template IDs — rejects the entire batch upfront

#### AC-TMPL-018: Valid request returns 202 immediately
- **Type**: integration
- **Given**: valid `templateIds` and `updateType`
- **When**: `POST /templates/bulk-update` is called
- **Then**: `202` is returned within 500ms — Lambda does not wait for the job to start

#### AC-TMPL-019: jobId format
- **Type**: unit + integration
- **Given**: a valid bulk-update request
- **When**: `POST /templates/bulk-update` is called
- **Then**: `jobId` matches `job_[a-z0-9]{12}`

#### AC-TMPL-020: viewer cannot trigger bulk update
- **Type**: unit
- **Given**: valid viewer token
- **When**: `POST /templates/bulk-update` is called
- **Then**: `403`

### GET /templates/bulk-update/{jobId}

#### AC-TMPL-021: Job not found
- **Type**: unit
- **Given**: `jobId: "job_doesnotexist"`
- **When**: `GET /templates/bulk-update/job_doesnotexist` is called
- **Then**: `404` with `code: "NOT_FOUND"`

#### AC-TMPL-022: processed never exceeds total
- **Type**: unit
- **Given**: a running or complete job
- **When**: `GET /templates/bulk-update/{jobId}` is called at any point
- **Then**: `job.processed <= job.total`

#### AC-TMPL-023: complete status when all templates processed
- **Type**: integration
- **Given**: a bulk-update job over 3 templates, all processed successfully
- **When**: `GET /templates/bulk-update/{jobId}` is called after completion
- **Then**: `job.status === "complete"` and `job.processed === job.total` and `job.completedAt` is set

#### AC-TMPL-024: error status when agent fails on a template
- **Type**: integration
- **Given**: a bulk-update job where one template fails FCA validation irrecoverably
- **When**: `GET /templates/bulk-update/{jobId}` is called after the failure
- **Then**: `job.errors` contains an entry with the failing `templateId` and a human-readable `reason`
- **And**: job continues processing remaining templates — one failure does not abort the batch

#### AC-TMPL-025: Job completes within 5 minutes
- **Type**: integration
- **Given**: a bulk-update job of 10 templates
- **When**: the job is submitted
- **Then**: `job.status === "complete"` or `"error"` within 300 seconds

#### AC-TMPL-026: viewer can poll job status
- **Type**: integration
- **Given**: valid viewer token and a known jobId
- **When**: `GET /templates/bulk-update/{jobId}` is called
- **Then**: `200` — polling is read-only and accessible to viewers
