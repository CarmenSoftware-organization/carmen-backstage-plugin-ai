// Shapes of `api-system/ai/*` (carmen-turborepo-backend, gateway backstage_ai). micro-ai sends no
// key the gateway does not list, so these are the whole reply.

export interface AiUsageRow {
  day: string;
  bu_code: string;
  endpoint: string;
  model: string;
  requests: number;
  succeeded: number;
  rejected: number;
  failed: number;
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: number;
  avg_latency_ms: number;
  p95_latency_ms: number;
}

export interface AiUsage {
  from: string;
  to: string;
  rows: AiUsageRow[];
}

export type AiOutcome = 'success' | 'rejected' | 'failed';

export interface AiRequestRow {
  request_id: string;
  created_at: string;
  bu_code: string;
  endpoint: string;
  http_status: number;
  error_code: string;
  outcome: string;
  latency_ms: number;
  document_no: string;
  llm_attempts: number;
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: number;
  model: string;
  files_count: number;
}

export interface AiRequestList {
  from: string;
  to: string;
  limit: number;
  offset: number;
  rows: AiRequestRow[];
}

export interface AiRequestCall {
  seq: number;
  step: string;
  attempt: number;
  started_at: string;
  latency_ms: number;
  outcome: string;
  http_status: number;
  model: string;
  provider: string;
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: number;
}

export interface AiRequestFile {
  index: number;
  mime_type: string;
  bytes: number;
  sha256: string;
}

export interface AiRequestDetail extends AiRequestRow {
  error_message: string;
  service_version: string;
  prompt_version: string;
  trace_id: string;
  summary: unknown;
  calls: AiRequestCall[];
  files: AiRequestFile[];
}

export interface AiStatus {
  service: string;
  version: string;
  model: string;
  /** `up` when micro-ai can read its request log; anything else means usage and requests will fail. */
  log: string;
}

/** Credits charged per page, keyed by `enum_ai_credit_feature`. The server sends every feature. */
export interface AiCreditRates {
  rates: Record<string, number>;
  enforce: boolean;
}

export interface AiCreditRatesPatch {
  rates?: Record<string, number>;
  enforce?: boolean;
}

export interface AiUsageQuery {
  from?: string;
  to?: string;
  bu_code?: string;
  endpoint?: string;
}

export interface AiRequestQuery extends AiUsageQuery {
  outcome?: AiOutcome;
  limit?: number;
  offset?: number;
}
