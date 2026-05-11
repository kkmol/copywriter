# System Architecture Diagram

## Overview

```mermaid
graph TB
    subgraph Client["Browser Client"]
        UI["React App\n(S3 + CloudFront)"]
        ZOD["Zod validators\n(boundary parsing)"]
        SSE["SSE client\n(event stream)"]
    end

    subgraph Edge["Edge / CDN"]
        CF["CloudFront\n(OAC, cache policies)"]
        WAF["WAF\n(rate limit, geo, managed rules)"]
    end

    subgraph Auth["Auth"]
        COGNITO["Cognito User Pool\nadmin / editor / viewer groups"]
        IDP["Cognito Identity Pool\nscoped S3 presigned URLs"]
    end

    subgraph API["API Layer"]
        APIGW["API Gateway REST\nCognito JWT authoriser\n1000 req/s throttle"]
        APPSYNC["AppSync GraphQL\nCognito auth\nPresence subscriptions"]
    end

    subgraph Compute["Lambda Functions"]
        L_AGENT["agent-dispatcher\n3008MB · 15min · streaming"]
        L_CAMP["campaign-handler\n512MB · 30s"]
        L_TMPL["template-handler\n512MB · 30s"]
        L_FEED["feedback-handler\n256MB · 10s"]
        L_BRAZE["braze-proxy\n512MB · 30s"]
        L_BULK["bulk-update-worker\n1024MB · 5min\nSQS FIFO consumer"]
        L_PRES["presence-ttl-expiry\nDynamoDB Streams consumer"]
    end

    subgraph Agents["AgentCore — Multi-agent"]
        ORCH["Orchestrator Agent\nsupervisor mode"]
        COPY["Copy Agent\ncollaborator\ntools: KB brand, submit_draft"]
        REVIEW["Review Agent\ncollaborator\ntools: KB fca, KB brand, web_search, submit_review"]
        AUD["Audience Agent\ncollaborator\ntools: braze-proxy, KB campaigns"]
    end

    subgraph Knowledge["Bedrock"]
        KB_FCA["Knowledge Base\nFCA rulebook\n(S3 data source)"]
        KB_BRAND["Knowledge Base\nBrand guidelines\n+ campaign history"]
        GUARD["Guardrails\ncontent filter + PII"]
        MODEL["Claude Sonnet 4.6"]
    end

    subgraph Storage["Storage"]
        DDB["DynamoDB\nsingle-table design\nPITR enabled\nStreams → presence expiry"]
        S3_DOCS["S3\ndocuments + attachments\nversioned · Glacier at 90d"]
        S3_FRONT["S3\nfrontend assets\n(no public access, OAC)"]
    end

    subgraph Async["Async / Events"]
        EB["EventBridge\ncustom bus\n'copywriter-events'"]
        SQS_FCA["SQS FIFO\nfca-scan-queue\n+ DLQ"]
        SQS_BULK["SQS FIFO\nbulk-update-queue\n+ DLQ"]
    end

    subgraph Observability["Observability"]
        CW["CloudWatch Logs\nstructured JSON\nLog Insights queries"]
        XRAY["X-Ray\nend-to-end tracing\nservice map"]
        CW_ALARMS["CloudWatch Alarms\nDLQ depth · Lambda errors\n4xx/5xx rates"]
    end

    subgraph Config["Config / Secrets"]
        SM["Secrets Manager\nBraze API key\nFigma token"]
        SSM["SSM Parameter Store\nnon-secret config\n(KB IDs, agent IDs)"]
    end

    %% Edge
    WAF --> CF
    CF --> S3_FRONT
    CF --> APIGW

    %% Client
    UI --> WAF
    UI --> COGNITO
    UI --> APPSYNC
    UI --> SSE
    SSE --> CF
    ZOD -.->|validates| UI

    %% Auth
    COGNITO --> IDP
    IDP --> S3_DOCS

    %% API → Compute
    APIGW --> L_AGENT
    APIGW --> L_CAMP
    APIGW --> L_TMPL
    APIGW --> L_FEED

    %% Compute → Agents
    L_AGENT -->|invokes| ORCH
    ORCH -->|handoff| COPY
    ORCH -->|handoff| REVIEW
    ORCH -->|handoff| AUD

    %% Agents → Bedrock
    COPY --> KB_BRAND
    COPY --> GUARD
    COPY --> MODEL
    REVIEW --> KB_FCA
    REVIEW --> KB_BRAND
    REVIEW --> MODEL
    AUD --> MODEL
    ORCH --> MODEL

    %% Agents → external
    AUD --> L_BRAZE
    L_BRAZE --> SM

    %% Compute → Storage
    L_AGENT --> DDB
    L_CAMP --> DDB
    L_TMPL --> DDB
    L_FEED --> EB
    L_AGENT --> EB

    %% Async
    EB --> SQS_FCA
    EB --> SQS_BULK
    SQS_BULK --> L_BULK
    L_BULK --> L_BRAZE
    L_BULK --> DDB

    %% Presence
    APPSYNC --> DDB
    DDB -->|Streams| L_PRES
    L_PRES --> APPSYNC

    %% Observability
    L_AGENT --> CW
    L_AGENT --> XRAY
    DDB --> CW_ALARMS
    SQS_FCA --> CW_ALARMS
    SQS_BULK --> CW_ALARMS

    %% Config
    L_AGENT --> SSM
    L_BULK --> SM
```

---

## Data flow — write/review agent run

```
1. Browser POST /agents/run
        │
2. CloudFront → API Gateway → agent-dispatcher Lambda
        │  opens SSE stream back to client
        │
3. agent-dispatcher creates AgentCore session
        │  initial state: { intent, brief, userId, campaignId? }
        │
4. Orchestrator Agent (supervisor)
        │
        ├─ 5. → Audience Agent
        │         reads Braze segments via braze-proxy Lambda
        │         enriches session: audiences[].segmentDef, priorMetrics
        │         returns to Orchestrator
        │
        ├─ 6. → Copy Agent (per email × audience)
        │         retrieves from Knowledge Base: brand guidelines, prior campaigns
        │         calls submit_draft tool → structured EmailDraft
        │         returns draft to Orchestrator
        │
        ├─ 7. → Review Agent
        │         retrieves: FCA rulebook, style guide
        │         optionally calls web_search for recent FCA guidance
        │         calls submit_review → structured ReviewResult
        │         if blockingIssues: returns to Orchestrator for retry
        │
8. Orchestrator persists approved drafts to DynamoDB
        │
9. agent-dispatcher emits `complete` SSE event
        │
10. EventBridge fires campaign.approved
        │
11. Slack notification Lambda (subscriber)
```

---

## Data flow — bulk template update

```
1. Browser POST /templates/bulk-update
        │
2. template-handler Lambda validates request, writes job record to DynamoDB
        │  returns 202 + jobId immediately
        │
3. template-handler enqueues message to SQS FIFO bulk-update-queue
        │
4. bulk-update-worker Lambda (SQS consumer, batch size 1)
        │  for each templateId:
        │    a. fetch template from DynamoDB
        │    b. invoke AgentCore (Orchestrator → Copy → Review) per template
        │    c. write updated template + annotations to DynamoDB
        │    d. increment job.processed counter in DynamoDB
        │
5. Browser polls GET /templates/bulk-update/{jobId}
        │  template-handler reads job record from DynamoDB
        │
6. On job completion: EventBridge fires batch.complete
```

---

## Key design decisions

| Decision | Rationale |
|---|---|
| SSE not WebSocket for agent streaming | SSE is unidirectional, simpler to proxy through CloudFront, and Lambda response streaming supports it natively. WebSocket would require API Gateway WebSocket API + connection management. |
| AppSync only for presence | AppSync subscriptions are well-suited to fan-out presence events. Using it for the main agent stream would require polling or complex resolvers. Two protocols is preferable to shoehorning SSE into AppSync. |
| SQS FIFO for bulk jobs | Ensures exactly-once processing per templateId within a job. DLQ captures permanently failed items without blocking the queue. |
| No Step Functions | Campaign orchestration logic lives in the Orchestrator Agent's reasoning layer. Step Functions would make the pipeline rigid and non-agentic. Agent handoffs via AgentCore `INVOKE_AGENT` keep orchestration dynamic. |
| DynamoDB single-table | All entities (campaigns, templates, jobs, feedback, presence) in one table. GSIs cover list access patterns. Avoids JOIN complexity and scales uniformly. |
| braze-proxy Lambda | Braze API key never reaches the browser. Lambda reads key from Secrets Manager, validates caller permissions, then calls Braze. Isolates third-party API changes to one function. |
| Guardrails on Copy Agent only | Review Agent reads content to detect issues — blocking it with Guardrails would prevent legitimate FCA violation detection. Guardrails applied to generation, not review. |
