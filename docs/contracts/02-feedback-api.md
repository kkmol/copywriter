# Feedback API Contract

## POST /feedback

Fire-and-forget feedback ingestion. Always returns 202 — the client never waits for persistence.

### Request

Discriminated union on `type`:

```typescript
type FeedbackEvent =
  | ImplicitFeedback
  | SessionFeedback
  | ExplicitFeedback;

interface ImplicitFeedback {
  type: "implicit";
  sessionId: string;
  annotationId: string;           // ann_[a-z0-9]{8}
  action: "accepted" | "rejected" | "edited" | "ignored";
  rewriteIndex?: number;          // 0-2, required when action === "accepted"
  finalText?: string;             // required when action === "edited", max 5000 chars
  msToDecision: number;           // ms from annotation display to action, min 0
}

interface SessionFeedback {
  type: "session";
  sessionId: string;
  stars: number;                  // integer 1–5
  note?: string;                  // max 1000 chars
}

interface ExplicitFeedback {
  type: "explicit";
  sessionId: string;
  trigger: "all_rejected" | "significant_edit" | "low_rating";
  annotationId?: string;          // present when trigger is all_rejected or significant_edit
  verdict: "false_positive" | "bad_rewrites" | "has_better_version";
  userVersion?: string;           // required when verdict === "has_better_version", max 5000 chars
}
```

### Response

```
HTTP/1.1 202 Accepted
Content-Type: application/json

{ "received": true }
```

---

## Acceptance criteria

### Request validation

#### AC-FEED-001: Missing type field
- **Type**: unit
- **Given**: POST body with no `type` field
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.type: ["required field missing"]`

#### AC-FEED-002: Unknown type value
- **Type**: unit
- **Given**: `type: "thumbs_up"` (not in union)
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.type` listing valid values: `["implicit", "session", "explicit"]`

#### AC-FEED-003: Implicit — accepted without rewriteIndex
- **Type**: unit
- **Given**: `type: "implicit"`, `action: "accepted"`, no `rewriteIndex`
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.rewriteIndex: ["required when action is accepted"]`

#### AC-FEED-004: Implicit — rewriteIndex out of range
- **Type**: unit
- **Given**: `type: "implicit"`, `action: "accepted"`, `rewriteIndex: 3`
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.rewriteIndex: ["must be 0, 1, or 2"]`

#### AC-FEED-005: Implicit — edited without finalText
- **Type**: unit
- **Given**: `type: "implicit"`, `action: "edited"`, no `finalText`
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.finalText: ["required when action is edited"]`

#### AC-FEED-006: Implicit — negative msToDecision
- **Type**: unit
- **Given**: `msToDecision: -1`
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.msToDecision: ["must be >= 0"]`

#### AC-FEED-007: Session — stars out of range
- **Type**: unit
- **Given**: `type: "session"`, `stars: 6`
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.stars: ["must be between 1 and 5"]`

#### AC-FEED-008: Session — stars non-integer
- **Type**: unit
- **Given**: `type: "session"`, `stars: 3.5`
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.stars: ["must be an integer"]`

#### AC-FEED-009: Explicit — has_better_version without userVersion
- **Type**: unit
- **Given**: `type: "explicit"`, `verdict: "has_better_version"`, no `userVersion`
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.userVersion: ["required when verdict is has_better_version"]`

#### AC-FEED-010: Explicit — all_rejected without annotationId
- **Type**: unit
- **Given**: `type: "explicit"`, `trigger: "all_rejected"`, no `annotationId`
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.annotationId: ["required when trigger is all_rejected"]`

#### AC-FEED-011: annotationId wrong format
- **Type**: unit
- **Given**: `annotationId: "annotation-123"` (does not match `ann_[a-z0-9]{8}`)
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.annotationId: ["must match pattern ann_[a-z0-9]{8}"]`

#### AC-FEED-012: note over limit
- **Type**: unit
- **Given**: `type: "session"`, `note` is 1001 characters
- **When**: `POST /feedback` is called
- **Then**: `400` with `details.note: ["exceeds maximum length of 1000"]`

### Response behaviour

#### AC-FEED-013: Valid implicit feedback always returns 202
- **Type**: unit + integration
- **Given**: a valid implicit feedback payload
- **When**: `POST /feedback` is called
- **Then**: `202` with `{ "received": true }` — regardless of downstream persistence status

#### AC-FEED-014: Response time under 200ms
- **Type**: integration
- **Given**: any valid feedback payload
- **When**: `POST /feedback` is called
- **Then**: response is received within 200ms (p99) — Lambda should not await DynamoDB write

#### AC-FEED-015: 500 from EventBridge does not surface as 500 to client
- **Type**: unit
- **Given**: EventBridge `put_events` throws an exception inside the Lambda
- **When**: `POST /feedback` is called
- **Then**: `202` is still returned — EventBridge failure is logged and dead-lettered, not propagated

### Auth

#### AC-FEED-016: viewer can submit feedback
- **Type**: unit + integration
- **Given**: a valid token for a `viewer` group user
- **When**: `POST /feedback` is called with valid payload
- **Then**: `202` — viewers can submit feedback

#### AC-FEED-017: No unauthenticated feedback
- **Type**: integration
- **Given**: no `Authorization` header
- **When**: `POST /feedback` is called
- **Then**: `401` — feedback cannot be submitted anonymously

### Data integrity

#### AC-FEED-018: sessionId referential check (soft)
- **Type**: unit
- **Given**: a `sessionId` that does not exist in DynamoDB
- **When**: `POST /feedback` is called with valid structure
- **Then**: `202` is returned — feedback is stored with an orphan flag, not rejected
- **Note**: hard referential check would introduce latency and a failure mode; orphan records
  are cleaned up in a nightly job

#### AC-FEED-019: Duplicate implicit feedback for same annotationId is accepted
- **Type**: unit
- **Given**: two identical implicit feedback events for the same `annotationId`
- **When**: both are submitted
- **Then**: both return `202`; both are stored (deduplication is an analytics concern, not an API concern)
