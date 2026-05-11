# CDK Stack Architecture

## Repository structure

```
infra/
  bin/
    app.ts                      # CDK App entry point
  lib/
    foundation-stack.ts         # Cognito, WAF, Secrets, SSM baseline
    storage-stack.ts            # DynamoDB, S3, EventBridge, SQS, Bedrock KBs
    compute-stack.ts            # Lambda, API Gateway, AppSync, AgentCore agents
    frontend-stack.ts           # CloudFront, S3 frontend bucket, OAC, DNS
  constructs/
    bedrock-agent.ts            # Reusable L3 construct for AgentCore agent
    lambda-function.ts          # Standardised Lambda with X-Ray, DLQ, alarms
    sqs-fifo-queue.ts           # SQS FIFO + DLQ + alarm on DLQ depth
  test/
    foundation.test.ts
    storage.test.ts
    compute.test.ts
    frontend.test.ts
  config/
    environments.ts             # dev / staging / prod environment configs
```

---

## Deployment order

Stacks have hard dependencies — deploy in this sequence:

```
1. FoundationStack
2. StorageStack        (imports: FoundationStack)
3. ComputeStack        (imports: FoundationStack, StorageStack)
4. FrontendStack       (imports: FoundationStack)
```

After initial deploy, each stack can be updated independently via
`cdk deploy <StackName>`. Cross-stack references use SSM Parameter Store
(not CloudFormation exports) to avoid update ordering issues.

---

## FoundationStack

**Exports to SSM**: Cognito User Pool ID, User Pool Client ID, Identity Pool ID,
WAF WebACL ARN, Secrets Manager ARN placeholders.

```typescript
// lib/foundation-stack.ts

export class FoundationStack extends Stack {
  readonly userPool: UserPool;
  readonly userPoolClient: UserPoolClient;
  readonly identityPool: CfnIdentityPool;
  readonly webAcl: CfnWebACL;

  constructor(scope: Construct, id: string, props: FoundationProps) {
    // ── Cognito User Pool ─────────────────────────────────────────────────
    this.userPool = new UserPool(this, 'UserPool', {
      selfSignUpEnabled: false,          // invite-only
      signInAliases: { email: true },
      mfa: Mfa.REQUIRED,
      mfaSecondFactor: { sms: false, otp: true },
      passwordPolicy: {
        minLength: 12,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
      },
      accountRecovery: AccountRecovery.EMAIL_ONLY,
      removalPolicy: RemovalPolicy.RETAIN,  // never destroy on cdk destroy
    });

    // Groups: admin / editor / viewer
    ['admin', 'editor', 'viewer'].forEach(name =>
      new CfnUserPoolGroup(this, `Group${name}`, {
        userPoolId: this.userPool.userPoolId,
        groupName: name,
      })
    );

    this.userPoolClient = this.userPool.addClient('AppClient', {
      oAuth: {
        flows: { authorizationCodeGrant: true },  // PKCE
        scopes: [OAuthScope.OPENID, OAuthScope.EMAIL, OAuthScope.PROFILE],
      },
      authFlows: { userSrp: true },
      generateSecret: false,
      accessTokenValidity: Duration.hours(1),
      idTokenValidity: Duration.hours(1),
      refreshTokenValidity: Duration.days(30),
    });

    // ── Cognito Identity Pool ─────────────────────────────────────────────
    this.identityPool = new CfnIdentityPool(this, 'IdentityPool', {
      allowUnauthenticatedIdentities: false,
      cognitoIdentityProviders: [{
        clientId: this.userPoolClient.userPoolClientId,
        providerName: this.userPool.userPoolProviderName,
      }],
    });
    // Authenticated role scoped to user's S3 prefix only (policy in StorageStack)

    // ── WAF WebACL ────────────────────────────────────────────────────────
    this.webAcl = new CfnWebACL(this, 'WebAcl', {
      scope: 'CLOUDFRONT',        // must be us-east-1
      defaultAction: { allow: {} },
      rules: [
        {
          name: 'AWSManagedRulesCommonRuleSet',
          priority: 1,
          overrideAction: { none: {} },
          statement: {
            managedRuleGroupStatement: {
              vendorName: 'AWS',
              name: 'AWSManagedRulesCommonRuleSet',
            },
          },
          visibilityConfig: { /* ... */ },
        },
        {
          name: 'RateLimitRule',
          priority: 2,
          action: { block: {} },
          statement: {
            rateBasedStatement: {
              limit: 2000,       // per 5 min per IP
              aggregateKeyType: 'IP',
            },
          },
          visibilityConfig: { /* ... */ },
        },
      ],
      visibilityConfig: { /* ... */ },
    });

    // ── Secrets Manager ───────────────────────────────────────────────────
    new Secret(this, 'BrazeApiKey', {
      secretName: `/${props.env}/copywriter/braze-api-key`,
      description: 'Braze REST API key for audience segment reads and sends',
    });

    new Secret(this, 'FigmaToken', {
      secretName: `/${props.env}/copywriter/figma-token`,
      description: 'Figma personal access token for asset imports',
    });

    // ── SSM exports ───────────────────────────────────────────────────────
    new StringParameter(this, 'UserPoolIdParam', {
      parameterName: `/${props.env}/copywriter/cognito/user-pool-id`,
      stringValue: this.userPool.userPoolId,
    });
    // ... (client ID, identity pool ID, WAF ARN)
  }
}
```

---

## StorageStack

**Exports to SSM**: DynamoDB table name, S3 bucket names, EventBridge bus name,
SQS queue URLs/ARNs, Bedrock KB IDs.

```typescript
// lib/storage-stack.ts

export class StorageStack extends Stack {
  readonly table: Table;
  readonly docsBucket: Bucket;
  readonly eventBus: EventBus;
  readonly fcaScanQueue: Queue;
  readonly bulkUpdateQueue: Queue;

  constructor(scope: Construct, id: string, props: StorageProps) {
    // ── DynamoDB — single-table ───────────────────────────────────────────
    this.table = new Table(this, 'Table', {
      tableName: `copywriter-${props.env}`,
      partitionKey: { name: 'PK', type: AttributeType.STRING },
      sortKey:      { name: 'SK', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      pointInTimeRecovery: true,
      stream: StreamViewType.NEW_AND_OLD_IMAGES,  // for presence TTL expiry
      removalPolicy: RemovalPolicy.RETAIN,
      timeToLiveAttribute: 'ttl',
    });

    // GSI-1: entity type + status (list queries)
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: { name: 'GSI1PK', type: AttributeType.STRING },
      sortKey:      { name: 'GSI1SK', type: AttributeType.STRING },
    });

    // GSI-2: userId + updatedAt (my work queries)
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI2',
      partitionKey: { name: 'GSI2PK', type: AttributeType.STRING },
      sortKey:      { name: 'GSI2SK', type: AttributeType.STRING },
    });

    // ── S3 — documents ────────────────────────────────────────────────────
    this.docsBucket = new Bucket(this, 'DocsBucket', {
      bucketName: `copywriter-docs-${props.env}-${props.account}`,
      versioned: true,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      lifecycleRules: [{
        transitions: [{ storageClass: StorageClass.GLACIER, transitionAfter: Duration.days(90) }],
      }],
      removalPolicy: RemovalPolicy.RETAIN,
    });

    // ── EventBridge ───────────────────────────────────────────────────────
    this.eventBus = new EventBus(this, 'EventBus', {
      eventBusName: `copywriter-events-${props.env}`,
    });

    // ── SQS FIFO queues ───────────────────────────────────────────────────
    const fcaScanDlq = new Queue(this, 'FcaScanDlq', {
      queueName: `copywriter-fca-scan-dlq-${props.env}.fifo`,
      fifo: true,
    });
    this.fcaScanQueue = new Queue(this, 'FcaScanQueue', {
      queueName: `copywriter-fca-scan-${props.env}.fifo`,
      fifo: true,
      contentBasedDeduplication: true,
      deadLetterQueue: { queue: fcaScanDlq, maxReceiveCount: 3 },
      visibilityTimeout: Duration.minutes(6),  // > Lambda timeout
    });

    const bulkUpdateDlq = new Queue(this, 'BulkUpdateDlq', {
      queueName: `copywriter-bulk-update-dlq-${props.env}.fifo`,
      fifo: true,
    });
    this.bulkUpdateQueue = new Queue(this, 'BulkUpdateQueue', {
      queueName: `copywriter-bulk-update-${props.env}.fifo`,
      fifo: true,
      contentBasedDeduplication: true,
      deadLetterQueue: { queue: bulkUpdateDlq, maxReceiveCount: 3 },
      visibilityTimeout: Duration.minutes(6),
    });

    // CloudWatch alarm on DLQ depth
    [fcaScanDlq, bulkUpdateDlq].forEach(dlq => {
      new Alarm(this, `${dlq.node.id}DepthAlarm`, {
        metric: dlq.metricApproximateNumberOfMessagesVisible(),
        threshold: 1,
        evaluationPeriods: 1,
        alarmDescription: `${dlq.queueName} has messages — check DLQ`,
      });
    });

    // ── Bedrock Knowledge Bases ───────────────────────────────────────────
    // Defined via CfnKnowledgeBase (L1) until L2 constructs are stable
    // Data sources: S3 prefixes in docsBucket
    //   /kb/fca-rulebook/     → FCA Knowledge Base
    //   /kb/brand-guidelines/ → Brand Knowledge Base
    //   /kb/campaign-history/ → Brand Knowledge Base (same KB, separate source)
  }
}
```

---

## ComputeStack

```typescript
// lib/compute-stack.ts

export class ComputeStack extends Stack {
  constructor(scope: Construct, id: string, props: ComputeProps) {
    const { table, docsBucket, eventBus, bulkUpdateQueue } = props.storageStack;

    // ── Shared Lambda defaults ────────────────────────────────────────────
    const lambdaDefaults = {
      runtime: Runtime.PYTHON_3_12,
      tracing: Tracing.ACTIVE,
      logRetention: RetentionDays.THREE_MONTHS,
      environment: {
        TABLE_NAME: table.tableName,
        EVENT_BUS_NAME: eventBus.eventBusName,
        ENV: props.env,
        POWERTOOLS_SERVICE_NAME: 'copywriter',
        LOG_LEVEL: props.env === 'prod' ? 'INFO' : 'DEBUG',
      },
    };

    // ── Lambda functions ──────────────────────────────────────────────────

    const agentDispatcher = new Function(this, 'AgentDispatcher', {
      ...lambdaDefaults,
      functionName: `copywriter-agent-dispatcher-${props.env}`,
      handler: 'agent_dispatcher.handler',
      memorySize: 3008,
      timeout: Duration.minutes(15),
    });
    // Enable response streaming
    const agentUrl = agentDispatcher.addFunctionUrl({
      authType: FunctionUrlAuthType.AWS_IAM,
      invokeMode: InvokeMode.RESPONSE_STREAM,
    });

    const campaignHandler = new Function(this, 'CampaignHandler', {
      ...lambdaDefaults,
      functionName: `copywriter-campaign-handler-${props.env}`,
      handler: 'campaign_handler.handler',
      memorySize: 512,
      timeout: Duration.seconds(30),
    });

    const templateHandler = new Function(this, 'TemplateHandler', {
      ...lambdaDefaults,
      functionName: `copywriter-template-handler-${props.env}`,
      handler: 'template_handler.handler',
      memorySize: 512,
      timeout: Duration.seconds(30),
    });

    const feedbackHandler = new Function(this, 'FeedbackHandler', {
      ...lambdaDefaults,
      functionName: `copywriter-feedback-handler-${props.env}`,
      handler: 'feedback_handler.handler',
      memorySize: 256,
      timeout: Duration.seconds(10),
    });

    const brazeProxy = new Function(this, 'BrazeProxy', {
      ...lambdaDefaults,
      functionName: `copywriter-braze-proxy-${props.env}`,
      handler: 'braze_proxy.handler',
      memorySize: 512,
      timeout: Duration.seconds(30),
    });

    const bulkUpdateWorker = new Function(this, 'BulkUpdateWorker', {
      ...lambdaDefaults,
      functionName: `copywriter-bulk-update-worker-${props.env}`,
      handler: 'bulk_update_worker.handler',
      memorySize: 1024,
      timeout: Duration.minutes(5),
    });
    bulkUpdateWorker.addEventSource(
      new SqsEventSource(bulkUpdateQueue, { batchSize: 1 })
    );

    const presenceTtlExpiry = new Function(this, 'PresenceTtlExpiry', {
      ...lambdaDefaults,
      functionName: `copywriter-presence-ttl-expiry-${props.env}`,
      handler: 'presence_ttl_expiry.handler',
      memorySize: 256,
      timeout: Duration.seconds(30),
    });
    // Triggered by DynamoDB Streams on presence record TTL expiry

    // ── IAM grants ────────────────────────────────────────────────────────
    table.grantReadWriteData(agentDispatcher);
    table.grantReadWriteData(campaignHandler);
    table.grantReadWriteData(templateHandler);
    table.grantWriteData(feedbackHandler);
    table.grantReadWriteData(bulkUpdateWorker);
    eventBus.grantPutEventsTo(feedbackHandler);
    eventBus.grantPutEventsTo(agentDispatcher);
    docsBucket.grantRead(agentDispatcher);

    // Secrets Manager read for braze-proxy and bulk-update-worker
    const brazeSecret = Secret.fromSecretNameV2(this, 'BrazeSecret',
      `/${props.env}/copywriter/braze-api-key`);
    brazeSecret.grantRead(brazeProxy);
    brazeSecret.grantRead(bulkUpdateWorker);

    // ── API Gateway REST ──────────────────────────────────────────────────
    const api = new RestApi(this, 'Api', {
      restApiName: `copywriter-api-${props.env}`,
      defaultCorsPreflightOptions: {
        allowOrigins: Cors.ALL_ORIGINS,   // tighten to CloudFront domain in prod
        allowMethods: Cors.ALL_METHODS,
        allowHeaders: ['Authorization', 'Content-Type', 'X-Request-Id'],
      },
      deployOptions: {
        throttlingRateLimit: 1000,
        throttlingBurstLimit: 500,
        tracingEnabled: true,
        dataTraceEnabled: props.env !== 'prod',
        loggingLevel: MethodLoggingLevel.INFO,
      },
    });

    const cognitoAuthorizer = new CognitoUserPoolsAuthorizer(this, 'Authorizer', {
      cognitoUserPools: [props.foundationStack.userPool],
    });

    const authOpts = {
      authorizer: cognitoAuthorizer,
      authorizationType: AuthorizationType.COGNITO,
    };

    // Routes
    const agents = api.root.addResource('agents');
    const agentRun = agents.addResource('run');
    agentRun.addMethod('POST', new LambdaIntegration(agentDispatcher), authOpts);

    const agentSession = agents.addResource('{sessionId}');
    agentSession.addResource('continue')
      .addMethod('POST', new LambdaIntegration(agentDispatcher), authOpts);
    agentSession.addResource('status')
      .addMethod('GET', new LambdaIntegration(agentDispatcher), authOpts);

    const feedback = api.root.addResource('feedback');
    feedback.addMethod('POST', new LambdaIntegration(feedbackHandler), authOpts);

    const campaigns = api.root.addResource('campaigns');
    campaigns.addMethod('GET',  new LambdaIntegration(campaignHandler), authOpts);
    campaigns.addMethod('POST', new LambdaIntegration(campaignHandler), authOpts);
    const campaign = campaigns.addResource('{campaignId}');
    campaign.addMethod('GET',    new LambdaIntegration(campaignHandler), authOpts);
    campaign.addMethod('PATCH',  new LambdaIntegration(campaignHandler), authOpts);
    campaign.addMethod('DELETE', new LambdaIntegration(campaignHandler), authOpts);

    const templates = api.root.addResource('templates');
    templates.addMethod('GET', new LambdaIntegration(templateHandler), authOpts);
    const bulkUpdate = templates.addResource('bulk-update');
    bulkUpdate.addMethod('POST', new LambdaIntegration(templateHandler), authOpts);
    const bulkJob = bulkUpdate.addResource('{jobId}');
    bulkJob.addMethod('GET', new LambdaIntegration(templateHandler), authOpts);
    const template = templates.addResource('{templateId}');
    template.addMethod('GET',   new LambdaIntegration(templateHandler), authOpts);
    template.addMethod('PATCH', new LambdaIntegration(templateHandler), authOpts);

    // ── AppSync — Presence ────────────────────────────────────────────────
    const presenceApi = new GraphqlApi(this, 'PresenceApi', {
      name: `copywriter-presence-${props.env}`,
      schema: SchemaFile.fromAsset('schema/presence.graphql'),
      authorizationConfig: {
        defaultAuthorization: {
          authorizationType: AuthorizationType.USER_POOL,
          userPoolConfig: { userPool: props.foundationStack.userPool },
        },
      },
      xrayEnabled: true,
      logConfig: { fieldLogLevel: FieldLogLevel.ERROR },
    });

    const presenceDs = presenceApi.addDynamoDbDataSource('PresenceDs', table);
    // Resolvers for Query.documentPresence, Mutation.updatePresence
    // Subscription.onDocumentPresence uses enhanced subscription filtering

    // ── AgentCore Agents ──────────────────────────────────────────────────
    // Using CfnAgent (L1) until Bedrock L2 constructs stabilise
    // Orchestrator: supervisor mode, invokes collaborators via INVOKE_AGENT
    // Copy Agent: collaborator, action groups: kb_retrieval (brand), submit_draft
    // Review Agent: collaborator, action groups: kb_retrieval (fca+brand), web_search, submit_review
    // Audience Agent: collaborator, action groups: braze_proxy (Lambda), kb_retrieval (campaigns)
  }
}
```

---

## FrontendStack

```typescript
// lib/frontend-stack.ts

export class FrontendStack extends Stack {
  constructor(scope: Construct, id: string, props: FrontendProps) {
    // ── S3 origin bucket ──────────────────────────────────────────────────
    const frontendBucket = new Bucket(this, 'FrontendBucket', {
      bucketName: `copywriter-frontend-${props.env}-${props.account}`,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      removalPolicy: props.env === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
      autoDeleteObjects: props.env !== 'prod',
    });

    // ── OAC ───────────────────────────────────────────────────────────────
    const oac = new CfnOriginAccessControl(this, 'OAC', {
      originAccessControlConfig: {
        name: `copywriter-oac-${props.env}`,
        originAccessControlOriginType: 's3',
        signingBehavior: 'always',
        signingProtocol: 'sigv4',
      },
    });

    // ── CloudFront ────────────────────────────────────────────────────────
    const distribution = new Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: new S3Origin(frontendBucket),
        viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: CachePolicy.CACHING_DISABLED,    // index.html never cached
        allowedMethods: AllowedMethods.ALLOW_GET_HEAD,
      },
      additionalBehaviors: {
        '/assets/*': {
          origin: new S3Origin(frontendBucket),
          cachePolicy: new CachePolicy(this, 'AssetsCache', {
            defaultTtl: Duration.days(365),     // assets are content-hashed
            maxTtl: Duration.days(365),
          }),
          viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        },
      },
      webAclId: props.foundationStack.webAcl.attrArn,
      defaultRootObject: 'index.html',
      errorResponses: [
        { httpStatus: 403, responseHttpStatus: 200, responsePagePath: '/index.html' },
        { httpStatus: 404, responseHttpStatus: 200, responsePagePath: '/index.html' },
      ],
      // certificate and domainNames added for prod via props
    });

    // ── Deployment ────────────────────────────────────────────────────────
    new BucketDeployment(this, 'Deploy', {
      sources: [Source.asset('../')],   // frontend build output
      destinationBucket: frontendBucket,
      distribution,
      distributionPaths: ['/*'],        // invalidate on every deploy
    });
  }
}
```

---

## Environment config

```typescript
// config/environments.ts

export const ENVIRONMENTS = {
  dev: {
    account: process.env.CDK_DEFAULT_ACCOUNT!,
    region: 'eu-west-2',
    env: 'dev',
    domainName: undefined,
  },
  staging: {
    account: process.env.CDK_DEFAULT_ACCOUNT!,
    region: 'eu-west-2',
    env: 'staging',
    domainName: 'staging.copywriter.internal',
  },
  prod: {
    account: process.env.CDK_DEFAULT_ACCOUNT!,
    region: 'eu-west-2',
    env: 'prod',
    domainName: 'copywriter.hargreaveslansdown.com',
  },
};
```

```typescript
// bin/app.ts

const app = new App();
const envName = app.node.tryGetContext('env') ?? 'dev';
const envConfig = ENVIRONMENTS[envName];

const foundation = new FoundationStack(app, `CopywriterFoundation-${envName}`, envConfig);
const storage    = new StorageStack(app,    `CopywriterStorage-${envName}`,    { ...envConfig, foundationStack: foundation });
const compute    = new ComputeStack(app,    `CopywriterCompute-${envName}`,    { ...envConfig, foundationStack: foundation, storageStack: storage });
const frontend   = new FrontendStack(app,   `CopywriterFrontend-${envName}`,   { ...envConfig, foundationStack: foundation });
```

Deploy a specific environment:

```bash
cdk deploy --all --context env=staging
cdk deploy CopywriterCompute-prod --context env=prod   # single stack
```
