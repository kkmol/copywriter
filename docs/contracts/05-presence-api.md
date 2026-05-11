# Presence API Contract (AppSync GraphQL)

AppSync uses Cognito User Pool authorisation — same ID token as REST API.

## Schema

```graphql
type PresenceEvent {
  documentId: ID!
  userId: ID!
  displayName: String!
  avatarInitials: String!   # max 2 chars
  action: PresenceAction!
  cursor: CursorPosition
  ts: AWSDateTime!
}

enum PresenceAction {
  JOINED
  LEFT
  EDITING
  VIEWING
}

type CursorPosition {
  line: Int!
  col: Int!
}

type PresenceAck {
  userId: ID!
}

type Query {
  # Returns all currently active presence records for a document.
  documentPresence(documentId: ID!): [PresenceEvent!]!
}

type Mutation {
  # Upserts the caller's presence for a document and fans out to subscribers.
  updatePresence(
    documentId: ID!
    action: PresenceAction!
    cursor: CursorInput
  ): PresenceAck!
}

type Subscription {
  # Delivers presence events for a specific document in real time.
  onDocumentPresence(documentId: ID!): PresenceEvent
    @aws_subscribe(mutations: ["updatePresence"])
}

input CursorInput {
  line: Int!
  col: Int!
}
```

---

## Heartbeat protocol

Clients **must** call `updatePresence` with `action: VIEWING` or `action: EDITING` every **30 seconds**
to maintain presence. The AppSync resolver sets a DynamoDB TTL of 60 seconds on each upsert.

Records not refreshed within 60 seconds are automatically expired. When a record expires, a
DynamoDB Streams → Lambda → AppSync mutation fires `action: LEFT` to all subscribers.

---

## Acceptance criteria

### Query — documentPresence

#### AC-PRES-001: Returns empty array when no active users
- **Type**: unit + integration
- **Given**: no `updatePresence` mutations for `documentId` in the last 60 seconds
- **When**: `documentPresence(documentId: "doc_abc")` query is made
- **Then**: response is `[]` — not null, not an error

#### AC-PRES-002: Returns only active presence records
- **Type**: integration
- **Given**: user A called `updatePresence` 90 seconds ago (TTL expired); user B called it 10 seconds ago
- **When**: `documentPresence(documentId: ...)` is queried
- **Then**: result contains user B only — user A's expired record is excluded

#### AC-PRES-003: Returns latest action per user, not all historical events
- **Type**: unit
- **Given**: user A called `updatePresence` with VIEWING then EDITING for the same document
- **When**: `documentPresence(documentId: ...)` is queried
- **Then**: result contains one entry for user A with `action: EDITING`

#### AC-PRES-004: Requires authentication
- **Type**: integration
- **Given**: no Cognito token provided to AppSync
- **When**: `documentPresence` query is made
- **Then**: GraphQL error with `code: "UnauthorizedException"` — not an empty array

### Mutation — updatePresence

#### AC-PRES-005: Valid mutation returns caller's userId
- **Type**: unit + integration
- **Given**: a valid token and a valid `documentId`
- **When**: `updatePresence(documentId: "doc_abc", action: EDITING)` is called
- **Then**: response is `{ userId: "<caller's Cognito sub>" }`

#### AC-PRES-006: cursor is optional for VIEWING
- **Type**: unit
- **Given**: `action: VIEWING` with no `cursor` argument
- **When**: `updatePresence` is called
- **Then**: mutation succeeds — `cursor` is nullable for VIEWING

#### AC-PRES-007: cursor is optional for EDITING too
- **Type**: unit
- **Given**: `action: EDITING` with no `cursor` argument
- **When**: `updatePresence` is called
- **Then**: mutation succeeds — cursor is a hint for the UI, not required

#### AC-PRES-008: TTL is reset on every updatePresence call
- **Type**: integration
- **Given**: user calls `updatePresence` at T=0 and again at T=50s
- **When**: the DynamoDB item is inspected at T=55s
- **Then**: TTL is set to T+60s relative to the T=50s call — i.e. the record is alive until T=110s

#### AC-PRES-009: LEFT action removes record immediately
- **Type**: integration
- **Given**: an active presence record for user A
- **When**: `updatePresence(action: LEFT)` is called by user A
- **Then**: subsequent `documentPresence` query does not include user A

#### AC-PRES-010: User cannot set presence for another user's documentId they lack access to
- **Type**: integration
- **Given**: a document owned by another team with no shared access
- **When**: `updatePresence(documentId: "doc_private", action: EDITING)` is called
- **Then**: GraphQL error — not a silent success
- **Note**: Access control enforcement depends on document ownership DynamoDB lookup in the resolver

### Subscription — onDocumentPresence

#### AC-PRES-011: Subscription delivers events within 500ms
- **Type**: integration
- **Given**: client A is subscribed to `onDocumentPresence(documentId: "doc_abc")`
- **When**: client B calls `updatePresence(documentId: "doc_abc", action: EDITING)`
- **Then**: client A receives the presence event within 500ms

#### AC-PRES-012: Subscription is scoped to documentId
- **Type**: integration
- **Given**: client A is subscribed to `onDocumentPresence(documentId: "doc_abc")`
- **When**: client B calls `updatePresence(documentId: "doc_xyz", action: EDITING)`
- **Then**: client A receives no event — different document

#### AC-PRES-013: Subscriber receives TTL expiry as LEFT event
- **Type**: integration
- **Given**: client A is subscribed; user B has an active presence record
- **When**: user B's record TTL expires (no heartbeat for 60 seconds)
- **Then**: client A receives a `PresenceEvent` with `userId: <user B>` and `action: LEFT` within 5 seconds of expiry

#### AC-PRES-014: Caller does not receive their own events
- **Type**: integration
- **Given**: client A is subscribed to `onDocumentPresence` for a document
- **When**: client A calls `updatePresence` for the same document
- **Then**: client A's subscription does not fire for its own mutation
- **Note**: implemented via AppSync subscription filter on `userId != caller`

#### AC-PRES-015: avatarInitials max 2 characters
- **Type**: unit
- **Given**: a user whose display name produces initials longer than 2 characters
- **When**: `updatePresence` is called and the resolver computes `avatarInitials`
- **Then**: `avatarInitials` is truncated to 2 characters — never exceeds this

### Heartbeat protocol

#### AC-PRES-016: Record expires after 60 seconds without heartbeat
- **Type**: integration
- **Given**: user calls `updatePresence` then stops sending heartbeats
- **When**: 61 seconds have elapsed
- **Then**: the presence record is no longer returned by `documentPresence` query

#### AC-PRES-017: Heartbeat every 30 seconds keeps record alive indefinitely
- **Type**: integration
- **Given**: user calls `updatePresence` every 30 seconds for 3 minutes
- **When**: `documentPresence` is queried at T=180s
- **Then**: user's presence record is still present and not expired
