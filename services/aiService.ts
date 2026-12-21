import { api } from '@carmen/backstage-plugin-sdk/api';
import type {
  AiCreditRates,
  AiCreditRatesPatch,
  AiRequestDetail,
  AiRequestList,
  AiRequestQuery,
  AiStatus,
  AiUsage,
  AiUsageQuery,
} from '../types';

const BASE = '/api-system/ai';

// gateway ห่อ envelope { data } · the gateway wraps replies in { data }
const unwrap = <T>(res: { data: unknown }): T => {
  const body = res.data as { data?: T } | T;
  return ((body as { data?: T })?.data ?? body) as T;
};

// ช่องว่างไม่ส่งไป gateway ตอบ 422 กับ bu_code ว่าง · drop empty filters: the gateway rejects an empty bu_code
const params = (query: object): Record<string, string | number> =>
  Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== '')) as Record<
    string,
    string | number
  >;

const aiService = {
  getStatus: async (): Promise<AiStatus> => unwrap(await api.get(`${BASE}/status`)),
  getUsage: async (query: AiUsageQuery): Promise<AiUsage> =>
    unwrap(await api.get(`${BASE}/usage`, { params: params(query) })),
  listRequests: async (query: AiRequestQuery): Promise<AiRequestList> =>
    unwrap(await api.get(`${BASE}/requests`, { params: params(query) })),
  getRequest: async (requestId: string): Promise<AiRequestDetail> =>
    unwrap(await api.get(`${BASE}/requests/${encodeURIComponent(requestId)}`)),
  getCreditRates: async (): Promise<AiCreditRates> => unwrap(await api.get(`${BASE}/credit-rates`)),
  // PATCH: ส่งเฉพาะที่เปลี่ยน อัตราที่ไม่ได้ส่งคงค่าเดิม · send only what changed; unsent rates keep their value
  patchCreditRates: async (patch: AiCreditRatesPatch): Promise<AiCreditRates> =>
    unwrap(await api.patch(`${BASE}/credit-rates`, patch)),
};

export default aiService;
