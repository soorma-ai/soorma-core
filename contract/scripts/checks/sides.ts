// SPDX-License-Identifier: Apache-2.0
//
// Which definitions are request-side and which are received-side. Kept in one
// file, for review (NFR-WC-07; BR-ID-11).
//
// Request side: what the platform accepts. Strict: every string has a maxLength,
// every array a maxItems, identifiers carry their kind's pattern.
// Received side: what a client receives. Tolerant: identifiers are plain strings
// with no pattern or maximum length, and enumerations are open.
//
// Every definition in the contract must be listed in exactly one of the two, so a
// new definition cannot skip the checks unclassified.

export const requestSide: readonly string[] = [
  'envelope.schema.json#/$defs/Draft',
  'envelope.schema.json#/$defs/DraftTraceContext',
  'envelope.schema.json#/$defs/Inbound',
  'envelope.schema.json#/$defs/ContractVersion',
  'conventions/components.openapi.yaml#/components/schemas/ConfiguredIdentifier',
  'conventions/components.openapi.yaml#/components/schemas/LogicalAgentIdentifier',
  'conventions/components.openapi.yaml#/components/schemas/PlatformReference',
  'conventions/components.openapi.yaml#/components/schemas/InstanceIdentifier',
  'conventions/components.openapi.yaml#/components/schemas/HumanPrincipalIdentifier',
  'conventions/components.openapi.yaml#/components/schemas/PermissionIdentifier',
  'conventions/components.openapi.yaml#/components/schemas/HumanPrincipalReferenceInput',
  'conventions/components.openapi.yaml#/components/schemas/DomainName',
  'conventions/components.openapi.yaml#/components/schemas/TraceIdentifier',
  'conventions/components.openapi.yaml#/components/schemas/SpanIdentifier',
  'conventions/components.openapi.yaml#/components/schemas/SpanReferenceInput',
  'conventions/components.openapi.yaml#/components/schemas/Cursor',
  'conventions/components.openapi.yaml#/components/schemas/EnrollmentMaterial',
  // M2 U4 (DO-7): request side, as U5's settings record takes it; S5's Settings references it.
  'conventions/components.openapi.yaml#/components/schemas/SamplingThreshold',
  'plane-gateway.openapi.yaml#/components/schemas/TraceReadRequest',
  'plane-gateway.openapi.yaml#/components/schemas/TraceItemKind',
  'org-gateway.openapi.yaml#/components/schemas/FirstAuthenticateRequest',
  'org-gateway.openapi.yaml#/components/schemas/AuthenticateRequest',
  'org-gateway.openapi.yaml#/components/schemas/ChangeMaterialRequest',
  'org-gateway.openapi.yaml#/components/schemas/CurrentMaterial',
  'org-gateway.openapi.yaml#/components/schemas/MaterialChange',
  'org-gateway.openapi.yaml#/components/schemas/ReplaceSecretChange',
  'org-gateway.openapi.yaml#/components/schemas/BeginSecondFactorChange',
  'org-gateway.openapi.yaml#/components/schemas/ConfirmSecondFactorChange',
  'org-gateway.openapi.yaml#/components/schemas/SecondFactorProof',
  'org-gateway.openapi.yaml#/components/schemas/AuthenticatorTypeInput',
  'org-gateway.openapi.yaml#/components/schemas/Secret',
  // M2 U3 (CG-IC-A6 A): now a $ref to the components definition, still request side.
  'org-gateway.openapi.yaml#/components/schemas/EnrollmentMaterial',
  'control-gateway.openapi.yaml#/components/schemas/GrantRequest',
  'control-gateway.openapi.yaml#/components/schemas/RegistrationRequest',
  'control-gateway.openapi.yaml#/components/schemas/RegistrationSecretRequest',
  'control-gateway.openapi.yaml#/components/schemas/RegisterHumanRequest',
  // M2 U5 (S-2): the trace settings change and the human's trace read.
  'control-gateway.openapi.yaml#/components/schemas/SetTraceSettingsRequest',
  'control-gateway.openapi.yaml#/components/schemas/HumanTraceReadRequest',
  // M2 U6 (S-2): the three bodies, the candidacy identifier and the list limit.
  'control-gateway.openapi.yaml#/components/schemas/RegisterDomainRequest',
  'control-gateway.openapi.yaml#/components/schemas/ApproveCandidateRequest',
  'control-gateway.openapi.yaml#/components/schemas/RejectCandidateRequest',
  'control-gateway.openapi.yaml#/components/schemas/CandidacyIdentifier',
  'control-gateway.openapi.yaml#/components/schemas/ListLimit',
  'data-gateway.openapi.yaml#/components/schemas/BootstrapRequest',
  'data-gateway.openapi.yaml#/components/schemas/BootstrapMaterial',
  'event-ingest.openapi.yaml#/components/schemas/PublishRequest',
  'event-ingest.openapi.yaml#/components/schemas/SubscribeRequest',
  'span-contract/v1/span-item.schema.json#/$defs/ExportTraceServiceRequest',
  'span-contract/v1/span-item.schema.json#/$defs/ResourceSpans',
  'span-contract/v1/span-item.schema.json#/$defs/Resource',
  'span-contract/v1/span-item.schema.json#/$defs/ScopeSpans',
  'span-contract/v1/span-item.schema.json#/$defs/InstrumentationScope',
  'span-contract/v1/span-item.schema.json#/$defs/Span',
  'span-contract/v1/span-item.schema.json#/$defs/SpanEvent',
  'span-contract/v1/span-item.schema.json#/$defs/SpanLink',
  'span-contract/v1/span-item.schema.json#/$defs/SpanStatus',
  'span-contract/v1/span-item.schema.json#/$defs/KeyValue',
  'span-contract/v1/span-item.schema.json#/$defs/AnyValue',
  'span-contract/v1/span-item.schema.json#/$defs/ArrayValue',
  'span-contract/v1/span-item.schema.json#/$defs/KeyValueList',
  'span-contract/v1/span-item.schema.json#/$defs/Fixed64',
  'span-contract/v1/span-item.schema.json#/$defs/Int64',
  'span-contract/v1/span-item.schema.json#/$defs/Fixed32',
  'span-contract/v1/span-item.schema.json#/$defs/Uint32',
  'span-contract/v1/span-item.schema.json#/$defs/Int32',
  'span-contract/v1/span-item.schema.json#/$defs/Double',
  'span-contract/v1/span-item.schema.json#/$defs/ContentKeyValueArray',
  'span-contract/v1/span-item.schema.json#/$defs/ContentKeyValueKvlist',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue1Array',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue1Kvlist',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue2',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue3',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue4',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue5',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue6',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue7',
  'span-contract/v1/span-item.schema.json#/$defs/ContentAnyValue8',
  'span-contract/v1/span-item.schema.json#/$defs/ContentLeafValue',
];

export const receivedSide: readonly string[] = [
  'envelope.schema.json#/$defs/Envelope',
  'envelope.schema.json#/$defs/Scope',
  'envelope.schema.json#/$defs/ActorReference',
  'envelope.schema.json#/$defs/ReBroadeningRecord',
  'envelope.schema.json#/$defs/DelegatingPrincipalReference',
  'envelope.schema.json#/$defs/OriginMode',
  'envelope.schema.json#/$defs/ReceivedIdentifier',
  'envelope.schema.json#/$defs/EnvelopeTraceContext',
  'delivery.schema.json#/$defs/Delivery',
  'conventions/components.openapi.yaml#/components/schemas/Problem',
  'conventions/components.openapi.yaml#/components/schemas/ProblemCode',
  'conventions/components.openapi.yaml#/components/schemas/ProblemFieldError',
  'conventions/components.openapi.yaml#/components/schemas/SecretRejectedReason',
  'conventions/components.openapi.yaml#/components/schemas/HumanPrincipalReference',
  'conventions/components.openapi.yaml#/components/schemas/UnmetCondition',
  'conventions/components.openapi.yaml#/components/schemas/SpanReference',
  'conventions/components.openapi.yaml#/components/schemas/NextCursor',
  'org-gateway.openapi.yaml#/components/schemas/SignIn',
  'org-gateway.openapi.yaml#/components/schemas/SignInResponse',
  'org-gateway.openapi.yaml#/components/schemas/FirstAuthenticateResponse',
  'org-gateway.openapi.yaml#/components/schemas/ChangeMaterialResponse',
  'org-gateway.openapi.yaml#/components/schemas/SecondFactorEnrollment',
  'org-gateway.openapi.yaml#/components/schemas/SecondFactorSetup',
  'org-gateway.openapi.yaml#/components/schemas/MaterialClass',
  'org-gateway.openapi.yaml#/components/schemas/PrincipalState',
  'org-gateway.openapi.yaml#/components/schemas/MaterialChangeType',
  'org-gateway.openapi.yaml#/components/schemas/AuthenticatorType',
  'control-gateway.openapi.yaml#/components/schemas/EnvironmentCredentialResponse',
  'control-gateway.openapi.yaml#/components/schemas/Grant',
  'control-gateway.openapi.yaml#/components/schemas/EnvironmentReference',
  'control-gateway.openapi.yaml#/components/schemas/Registration',
  'control-gateway.openapi.yaml#/components/schemas/RegistrationSecret',
  'control-gateway.openapi.yaml#/components/schemas/RegisteredHuman',
  // M2 U5 (S-2): the settings view.
  'control-gateway.openapi.yaml#/components/schemas/TraceSettingsView',
  // M2 U6 (S-2): the domains, the candidates, the review and the approval records.
  'control-gateway.openapi.yaml#/components/schemas/KnowledgeDomain',
  'control-gateway.openapi.yaml#/components/schemas/KnowledgeDomainPage',
  'control-gateway.openapi.yaml#/components/schemas/MemoryTier',
  'control-gateway.openapi.yaml#/components/schemas/MemoryWriter',
  'control-gateway.openapi.yaml#/components/schemas/CandidateSummary',
  'control-gateway.openapi.yaml#/components/schemas/CandidatePage',
  'control-gateway.openapi.yaml#/components/schemas/CandidateReview',
  'control-gateway.openapi.yaml#/components/schemas/GrantProvenanceEntry',
  'control-gateway.openapi.yaml#/components/schemas/ApprovalRecord',
  'control-gateway.openapi.yaml#/components/schemas/ApprovalHistoryEntry',
  'control-gateway.openapi.yaml#/components/schemas/ApprovalHistoryPage',
  'data-gateway.openapi.yaml#/components/schemas/AgentCredential',
  'data-gateway.openapi.yaml#/components/schemas/EnvironmentReference',
  'event-ingest.openapi.yaml#/components/schemas/StreamEnd',
  'event-ingest.openapi.yaml#/components/schemas/StreamEndCode',
  // M2 U4 trace-data.
  'conventions/components.openapi.yaml#/components/schemas/CaptureValue',
  'conventions/components.openapi.yaml#/components/schemas/Settings',
  'plane-gateway.openapi.yaml#/components/schemas/SubmissionResult',
  'plane-gateway.openapi.yaml#/components/schemas/RejectedItem',
  'plane-gateway.openapi.yaml#/components/schemas/SpanRejectionReason',
  'plane-gateway.openapi.yaml#/components/schemas/TracePage',
  'plane-gateway.openapi.yaml#/components/schemas/TraceItem',
  'plane-gateway.openapi.yaml#/components/schemas/ItemClass',
  'plane-gateway.openapi.yaml#/components/schemas/ContentState',
];

/**
 * Definitions that are pure `$ref`s to another document's definition: classified
 * where they are defined, not here.
 */
export const aliases: readonly string[] = [
  'conventions/components.openapi.yaml#/components/schemas/Envelope',
  'conventions/components.openapi.yaml#/components/schemas/Draft',
  'conventions/components.openapi.yaml#/components/schemas/Inbound',
  'conventions/components.openapi.yaml#/components/schemas/Delivery',
  'conventions/components.openapi.yaml#/components/schemas/ContractVersion',
];

/**
 * A request-side definition may reference a received-side one only here: the
 * forwarded envelope is carried as received, open, and bounded in code by the
 * 16 KiB envelope bound (BR-DR-08, 09).
 */
export const requestToReceivedRefs: readonly string[] = [
  'envelope.schema.json#/$defs/Inbound/properties/envelope',
];
