# Shared Types and Auth Contract

## Auth

Every request to API Gateway must include:

```
Authorization: Bearer <Cognito ID token>
X-Request-Id: <uuid v4>
Content-Type: application/json
```

`X-Request-Id` is client-generated and echoed back in all responses as `X-Request-Id`. Used to
correlate logs end-to-end.

### Cognito groups

| Group     | Permissions                                      |
|-----------|--------------------------------------------------|
| `admin`   | Full read/write + DELETE + user management       |
| `editor`  | Read/write on campaigns, templates, feedback     |
| `viewer`  | Read-only on campaigns and templates             |

### Auth acceptance criteria

#### AC-AUTH-001: Missing token
- **Type**: unit + integration
- **Given**: a request with no `Authorization` header
- **When**: any protected endpoint is called
- **Then**: `401 Unauthorized` with body `{ "code": "UNAUTHORIZED", "message": "Missing or invalid token", "retryable": false }`

#### AC-AUTH-002: Expired token
- **Type**: integration
- **Given**: a request with an expired Cognito ID token (exp in the past)
- **When**: any protected endpoint is called
- **Then**: `401 Unauthorized` same body as AC-AUTH-001

#### AC-AUTH-003: Valid token, insufficient group
- **Type**: unit + integration
- **Given**: a valid token for a `viewer` group user
- **When**: `POST /campaigns` is called
- **Then**: `403 Forbidden` with body `{ "code": "FORBIDDEN", "message": "Insufficient permissions", "retryable": false }`

#### AC-AUTH-004: Valid token, correct group
- **Type**: unit + integration
- **Given**: a valid token for an `editor` group user
- **When**: `POST /campaigns` is called with a valid body
- **Then**: `201 Created` — not a 401 or 403

#### AC-AUTH-005: Token from wrong user pool
- **Type**: integration
- **Given**: a JWT signed by a different Cognito User Pool
- **When**: any endpoint is called
- **Then**: `401 Unauthorized`

---

## Error response format

All error responses conform to:

```typescript
{
  code: string;        // machine-readable, SCREAMING_SNAKE_CASE
  message: string;     // human-readable, never exposes internal detail
  retryable: boolean;  // true only for 429 and 5xx
  requestId: string;   // echoes X-Request-Id
  details?: Record<string, string[]>;  // field-level validation errors, 400 only
}
```

### Error codes by status

| HTTP | code                  | retryable |
|------|-----------------------|-----------|
| 400  | `VALIDATION_ERROR`    | false     |
| 401  | `UNAUTHORIZED`        | false     |
| 403  | `FORBIDDEN`           | false     |
| 404  | `NOT_FOUND`           | false     |
| 409  | `CONFLICT`            | false     |
| 413  | `PAYLOAD_TOO_LARGE`   | false     |
| 422  | `UNPROCESSABLE`       | false     |
| 429  | `RATE_LIMITED`        | true      |
| 500  | `INTERNAL_ERROR`      | true      |
| 503  | `SERVICE_UNAVAILABLE` | true      |

### AC-ERR-001: Validation error shape
- **Type**: unit
- **Given**: a POST body with missing required fields
- **When**: any endpoint is called
- **Then**: `400` response includes `details` object where keys are field paths and values are arrays of error strings
- **Example**: `{ "details": { "intent": ["required field missing"], "brief": ["required field missing"] } }`

### AC-ERR-002: Unknown fields
- **Type**: unit
- **Given**: a POST body with valid required fields plus unknown extra fields
- **When**: any endpoint is called
- **Then**: `400` with `code: "VALIDATION_ERROR"` and `details` listing the unknown fields

### AC-ERR-003: Internal error never leaks stack trace
- **Type**: unit
- **Given**: a Lambda handler throws an unhandled exception
- **When**: any endpoint is called
- **Then**: `500` response body contains only `{ code, message, retryable, requestId }` — no stack trace, no Lambda ARN, no internal path

---

## Shared domain types

These types appear in multiple API contracts. The canonical source is the Pydantic definitions in
`backend/shared/models.py`; the Zod equivalents in `frontend/src/schemas.ts` must match.

### EmailDraft

```python
class CtaBlock(BaseModel):
    label: str = Field(max_length=30)
    url: str = Field(pattern=r'^https://')

class EmailDraft(BaseModel):
    subject_line: str = Field(max_length=60)
    preheader: str = Field(max_length=100)
    body: str = Field(description="Markdown, max 5000 chars", max_length=5000)
    cta: CtaBlock
    legal_footer: str = Field(max_length=500)
```

### Annotation

```python
class Annotation(BaseModel):
    id: str = Field(pattern=r'^ann_[a-z0-9]{8}$')
    rule_id: str
    rule_type: Literal["fca", "brand", "readability"]
    severity: Literal["high", "medium", "low"]
    section: Literal["subjectLine", "preheader", "body", "cta", "legalFooter"]
    anchor_text: str = Field(
        min_length=3,
        description="Verbatim substring of the draft field it references"
    )
    explanation: str = Field(max_length=500)
    rewrites: list[str] = Field(min_length=1, max_length=3)
```

### ReviewResult

```python
class ReviewResult(BaseModel):
    passed_fca: bool
    annotations: list[Annotation]

    @model_validator(mode='after')
    def check_blocking_consistency(self):
        has_high = any(a.severity == 'high' and a.rule_type == 'fca' for a in self.annotations)
        if has_high and self.passed_fca:
            raise ValueError('passed_fca cannot be true when high-severity FCA annotations exist')
        return self
```

### Pagination envelope

All list endpoints return:

```typescript
{
  items: T[];
  count: number;           // items in this page
  total: number;           // total matching records
  nextToken: string | null;
}
```

`nextToken` is an opaque base64-encoded cursor. Clients must not parse or construct it.

#### AC-PAGE-001: nextToken is opaque
- **Type**: unit
- **Given**: a list endpoint returns a `nextToken`
- **When**: that token is passed as `?nextToken=<value>` on the next request
- **Then**: the next page is returned with no overlap with the previous page

#### AC-PAGE-002: End of results
- **Type**: unit
- **Given**: the last page of results is returned
- **When**: the response is received
- **Then**: `nextToken` is `null`, not an empty string or missing field

#### AC-PAGE-003: Invalid nextToken
- **Type**: unit
- **Given**: a tampered or malformed `nextToken` query param
- **When**: a list endpoint is called
- **Then**: `400` with `code: "VALIDATION_ERROR"` and message indicating invalid cursor
