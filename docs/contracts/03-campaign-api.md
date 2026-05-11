# Campaign API Contract

## Endpoints

```
POST   /campaigns                     Create a new campaign
GET    /campaigns                     List campaigns
GET    /campaigns/{campaignId}        Get a single campaign
PATCH  /campaigns/{campaignId}        Partial update a campaign
DELETE /campaigns/{campaignId}        Delete a campaign (admin only)
```

### Group permissions

| Endpoint            | admin | editor | viewer |
|---------------------|-------|--------|--------|
| POST /campaigns     | ✓     | ✓      | ✗      |
| GET /campaigns      | ✓     | ✓      | ✓      |
| GET /campaigns/:id  | ✓     | ✓      | ✓      |
| PATCH /campaigns/:id| ✓     | ✓      | ✗      |
| DELETE /campaigns/:id| ✓    | ✗      | ✗      |

---

## Domain types

```typescript
type CampaignStatus = "draft" | "in_review" | "approved" | "sent";

interface Campaign {
  id: string;                   // camp_[a-z0-9]{12}
  name: string;                 // 1–200 chars
  status: CampaignStatus;
  emails: EmailDraft[];         // see shared types
  audiences: Audience[];
  annotations: Annotation[];    // see shared types
  createdBy: string;            // Cognito sub
  createdAt: string;            // ISO 8601 UTC
  updatedAt: string;            // ISO 8601 UTC
  version: number;              // increments on every PATCH, starts at 1
}

interface Audience {
  id: string;
  label: string;
  brazeSegmentId: string;
  estimatedSize: number;
}
```

---

## POST /campaigns

```typescript
// Request
{
  name: string;               // 1–200 chars
  audiences: Array<{
    brazeSegmentId: string;
    label: string;
  }>;
  brief?: string;             // 0–2000 chars, used to pre-populate agent context
}

// Response 201
{
  campaign: Campaign;         // status === "draft", emails: [], annotations: []
  sessionId?: string;         // present if brief provided — agent run starts automatically
}
```

---

## GET /campaigns

```
Query params:
  status?    filter by CampaignStatus
  createdBy? "me" (shorthand for caller's Cognito sub) | <userId>
  limit?     integer 1–50, default 20
  nextToken? opaque cursor from previous response
```

```typescript
// Response 200
{
  items: Campaign[];
  count: number;
  total: number;
  nextToken: string | null;
}
```

---

## GET /campaigns/{campaignId}

```typescript
// Response 200: Campaign

// Response 404 if campaignId not found
```

---

## PATCH /campaigns/{campaignId}

Partial update — only supplied top-level fields are changed. Nested arrays (`emails`,
`audiences`, `annotations`) are replaced in full if supplied.

```typescript
// Request — all fields optional
{
  name?: string;
  status?: CampaignStatus;
  emails?: EmailDraft[];
  audiences?: Audience[];
  annotations?: Annotation[];
  version: number;            // REQUIRED — optimistic concurrency lock
}

// Response 200: Campaign (with incremented version)
// Response 409 if version does not match current DynamoDB version
// Response 409 if current status === "sent"
```

---

## DELETE /campaigns/{campaignId}

```
// Response 204 No Content
// Response 404 if not found
// Response 403 if caller is not admin
// Response 409 if status === "sent" — sent campaigns cannot be deleted
```

---

## Acceptance criteria

### POST /campaigns

#### AC-CAMP-001: Missing name
- **Type**: unit
- **Given**: POST body with no `name` field
- **When**: `POST /campaigns` is called
- **Then**: `400` with `details.name: ["required field missing"]`

#### AC-CAMP-002: Name too long
- **Type**: unit
- **Given**: `name` is 201 characters
- **When**: `POST /campaigns` is called
- **Then**: `400` with `details.name: ["exceeds maximum length of 200"]`

#### AC-CAMP-003: Empty audiences array
- **Type**: unit
- **Given**: `audiences: []`
- **When**: `POST /campaigns` is called
- **Then**: `400` with `details.audiences: ["must contain at least one audience"]`

#### AC-CAMP-004: Campaign created with draft status
- **Type**: unit + integration
- **Given**: a valid POST body
- **When**: `POST /campaigns` is called
- **Then**: response `campaign.status === "draft"` and `campaign.emails === []`

#### AC-CAMP-005: Campaign id format
- **Type**: unit + integration
- **Given**: a valid POST body
- **When**: `POST /campaigns` is called
- **Then**: `campaign.id` matches `camp_[a-z0-9]{12}`

#### AC-CAMP-006: createdBy is the caller's Cognito sub
- **Type**: unit + integration
- **Given**: a valid POST body from user with Cognito sub `abc123`
- **When**: `POST /campaigns` is called
- **Then**: `campaign.createdBy === "abc123"`

#### AC-CAMP-007: Brief triggers agent run
- **Type**: integration
- **Given**: POST body includes `brief: "Write an ISA season campaign"`
- **When**: `POST /campaigns` is called
- **Then**: `201` response includes `sessionId` — agent run has been initiated

#### AC-CAMP-008: Version starts at 1
- **Type**: unit
- **Given**: a valid POST body
- **When**: `POST /campaigns` is called
- **Then**: `campaign.version === 1`

### GET /campaigns

#### AC-CAMP-009: Status filter works
- **Type**: integration
- **Given**: campaigns exist with mixed statuses
- **When**: `GET /campaigns?status=draft` is called
- **Then**: all returned items have `status === "draft"`, items with other statuses excluded

#### AC-CAMP-010: `createdBy=me` returns only caller's campaigns
- **Type**: integration
- **Given**: campaigns from multiple users exist
- **When**: `GET /campaigns?createdBy=me` is called
- **Then**: all returned items have `createdBy` matching the caller's Cognito sub

#### AC-CAMP-011: Limit enforced
- **Type**: unit + integration
- **Given**: 30 campaigns exist
- **When**: `GET /campaigns?limit=10` is called
- **Then**: `count === 10`, `total === 30`, `nextToken` is non-null

#### AC-CAMP-012: Limit out of range
- **Type**: unit
- **Given**: `limit=0` or `limit=51`
- **When**: `GET /campaigns` is called
- **Then**: `400` with `details.limit: ["must be between 1 and 50"]`

#### AC-CAMP-013: viewer can list campaigns
- **Type**: integration
- **Given**: valid viewer token
- **When**: `GET /campaigns` is called
- **Then**: `200` — not `403`

### GET /campaigns/{campaignId}

#### AC-CAMP-014: Not found
- **Type**: unit
- **Given**: `campaignId: "camp_doesnotexist"`
- **When**: `GET /campaigns/camp_doesnotexist` is called
- **Then**: `404` with `code: "NOT_FOUND"`

#### AC-CAMP-015: Returns full Campaign object
- **Type**: integration
- **Given**: a campaign with emails, audiences, and annotations
- **When**: `GET /campaigns/{id}` is called
- **Then**: response includes all nested arrays, not just top-level fields

### PATCH /campaigns/{campaignId}

#### AC-CAMP-016: Missing version field
- **Type**: unit
- **Given**: PATCH body with valid fields but no `version`
- **When**: `PATCH /campaigns/{id}` is called
- **Then**: `400` with `details.version: ["required field missing"]`

#### AC-CAMP-017: Stale version conflict
- **Type**: unit + integration
- **Given**: campaign is at `version: 3` in DynamoDB; PATCH body has `version: 2`
- **When**: `PATCH /campaigns/{id}` is called
- **Then**: `409` with `code: "CONFLICT"` and message indicating version mismatch

#### AC-CAMP-018: Successful PATCH increments version
- **Type**: unit + integration
- **Given**: campaign at `version: 2`; PATCH body has `version: 2`
- **When**: `PATCH /campaigns/{id}` is called with `{ name: "New name", version: 2 }`
- **Then**: response `campaign.version === 3` and `campaign.name === "New name"`

#### AC-CAMP-019: Partial update leaves unspecified fields unchanged
- **Type**: unit + integration
- **Given**: campaign with `name: "ISA Campaign"` and `status: "in_review"`
- **When**: `PATCH /campaigns/{id}` called with only `{ annotations: [], version: 1 }`
- **Then**: response `campaign.name === "ISA Campaign"` and `campaign.status === "in_review"`

#### AC-CAMP-020: Cannot PATCH a sent campaign
- **Type**: unit
- **Given**: campaign with `status: "sent"`
- **When**: any `PATCH /campaigns/{id}` is called
- **Then**: `409` with `code: "CONFLICT"` and `message` containing "sent campaigns cannot be modified"

#### AC-CAMP-021: Invalid status transition
- **Type**: unit
- **Given**: campaign with `status: "draft"`
- **When**: `PATCH /campaigns/{id}` called with `status: "sent"` (skipping `in_review` and `approved`)
- **Then**: `422` with `code: "UNPROCESSABLE"` and message describing valid transitions

#### AC-CAMP-022: Valid status transitions
- **Type**: unit
- **Given/Then**: the following transitions are accepted:
  - `draft` → `in_review` ✓
  - `in_review` → `approved` ✓
  - `in_review` → `draft` ✓ (reject back to draft)
  - `approved` → `sent` ✓
  - `approved` → `in_review` ✓ (recall for changes)
  - any → `sent` if skipping steps ✗

#### AC-CAMP-023: viewer cannot PATCH
- **Type**: unit
- **Given**: valid viewer token
- **When**: `PATCH /campaigns/{id}` is called
- **Then**: `403`

### DELETE /campaigns/{campaignId}

#### AC-CAMP-024: editor cannot DELETE
- **Type**: unit
- **Given**: valid editor token
- **When**: `DELETE /campaigns/{id}` is called
- **Then**: `403`

#### AC-CAMP-025: admin can DELETE draft campaign
- **Type**: integration
- **Given**: valid admin token; campaign with `status: "draft"`
- **When**: `DELETE /campaigns/{id}` is called
- **Then**: `204`; subsequent `GET /campaigns/{id}` returns `404`

#### AC-CAMP-026: Cannot DELETE sent campaign
- **Type**: unit
- **Given**: campaign with `status: "sent"`
- **When**: `DELETE /campaigns/{id}` is called by admin
- **Then**: `409` with message "sent campaigns cannot be deleted"
