-- CreateTable
CREATE TABLE "Endpoint" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "eventCount" INTEGER NOT NULL DEFAULT 0,
    "secretEncrypted" TEXT,
    "publicUrl" TEXT,
    "responseStatus" INTEGER NOT NULL DEFAULT 200,
    "responseHeaders" TEXT NOT NULL DEFAULT '{}',
    "responseContentType" TEXT NOT NULL DEFAULT 'application/json',
    "responseBody" TEXT NOT NULL DEFAULT '{"received":true}',
    "responseDelayMs" INTEGER NOT NULL DEFAULT 0,
    "responseMode" TEXT NOT NULL DEFAULT 'fixed',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "WebhookEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "endpointId" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "query" TEXT NOT NULL DEFAULT '{}',
    "headers" TEXT NOT NULL DEFAULT '{}',
    "bodyRaw" TEXT NOT NULL,
    "bodyParsed" TEXT,
    "bodyEncoding" TEXT NOT NULL DEFAULT 'utf8',
    "contentType" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "payloadSize" INTEGER NOT NULL,
    "processingMs" INTEGER NOT NULL,
    "returnedStatus" INTEGER NOT NULL,
    "eventType" TEXT,
    "summary" TEXT,
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "tags" TEXT NOT NULL DEFAULT '[]',
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WebhookEvent_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "Endpoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "ResponsePreset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "status" INTEGER NOT NULL,
    "headers" TEXT NOT NULL DEFAULT '{}',
    "contentType" TEXT NOT NULL DEFAULT 'application/json',
    "body" TEXT NOT NULL,
    "delayMs" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "ReplayAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "targetUrl" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "requestHeaders" TEXT NOT NULL DEFAULT '{}',
    "requestBody" TEXT,
    "responseStatus" INTEGER,
    "responseHeaders" TEXT,
    "responseBody" TEXT,
    "durationMs" INTEGER NOT NULL,
    "error" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReplayAttempt_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "WebhookEvent" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "PayloadTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "method" TEXT NOT NULL DEFAULT 'POST',
    "headers" TEXT NOT NULL DEFAULT '{"content-type":"application/json"}',
    "body" TEXT NOT NULL,
    "builtIn" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "SignatureConfiguration" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "endpointId" TEXT NOT NULL,
    "algorithm" TEXT NOT NULL DEFAULT 'hmac-sha256',
    "secretEncrypted" TEXT NOT NULL,
    "signatureSource" TEXT NOT NULL DEFAULT 'header',
    "signatureKey" TEXT NOT NULL DEFAULT 'x-signature',
    "prefix" TEXT,
    "encoding" TEXT NOT NULL DEFAULT 'hex',
    "includeTimestamp" BOOLEAN NOT NULL DEFAULT false,
    "timestampKey" TEXT,
    "toleranceSeconds" INTEGER NOT NULL DEFAULT 300,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SignatureConfiguration_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "Endpoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "UserSetting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "Endpoint_slug_key" ON "Endpoint"("slug");
CREATE INDEX "Endpoint_createdAt_idx" ON "Endpoint"("createdAt");
CREATE INDEX "WebhookEvent_endpointId_receivedAt_idx" ON "WebhookEvent"("endpointId", "receivedAt");
CREATE INDEX "WebhookEvent_method_idx" ON "WebhookEvent"("method");
CREATE INDEX "WebhookEvent_returnedStatus_idx" ON "WebhookEvent"("returnedStatus");
CREATE UNIQUE INDEX "ResponsePreset_name_key" ON "ResponsePreset"("name");
CREATE INDEX "ReplayAttempt_eventId_createdAt_idx" ON "ReplayAttempt"("eventId", "createdAt");
CREATE UNIQUE INDEX "PayloadTemplate_name_key" ON "PayloadTemplate"("name");
CREATE UNIQUE INDEX "SignatureConfiguration_endpointId_key" ON "SignatureConfiguration"("endpointId");
CREATE UNIQUE INDEX "UserSetting_key_key" ON "UserSetting"("key");
