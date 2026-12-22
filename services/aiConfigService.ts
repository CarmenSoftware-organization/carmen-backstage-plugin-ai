import { api } from '@carmen/backstage-plugin-sdk/api';
import type {
  AiConfig,
  AiConfigDoc,
  AiConfigDraft,
  AiConfigField,
  AiConfigVersion,
  AiConfigVersionPage,
  AiConfigVersionWithDoc,
} from '../types';

const BASE = '/api-system/ai/config';

/**
 * ทุกการแก้ส่งสิ่งที่ผู้ใช้เห็นล่าสุดกลับไป (`base_version`, `draft_updated_at`) ไม่ตรงได้ 409
 * Every change sends back what the user last saw. A mismatch answers 409 and writes nothing.
 */
const aiConfigService = {
  getFields: async (): Promise<AiConfigField[]> => (await api.get(`${BASE}/schema`)).data.data.fields,
  getConfig: async (): Promise<AiConfig> => (await api.get(BASE)).data.data,

  /** `seen` is the config the doc was edited from */
  saveDraft: async (doc: AiConfigDoc, seen: AiConfig): Promise<AiConfigDraft> =>
    (
      await api.put(`${BASE}/draft`, {
        doc,
        base_version: seen.active.version,
        draft_updated_at: seen.draft?.updated_at ?? null,
      })
    ).data.data,
  discardDraft: async (draft: AiConfigDraft): Promise<void> => {
    await api.delete(`${BASE}/draft`, { params: { draft_updated_at: draft.updated_at } });
  },
  /** Answers the new version without its `doc`: load the config again */
  publish: async (draft: AiConfigDraft, note: string): Promise<AiConfigVersion> =>
    (await api.post(`${BASE}/publish`, { draft_updated_at: draft.updated_at, note })).data.data,

  getVersions: async (offset: number): Promise<AiConfigVersionPage> =>
    (await api.get(`${BASE}/versions`, { params: { limit: 20, offset } })).data.data,
  getVersion: async (version: number): Promise<AiConfigVersionWithDoc> =>
    (await api.get(`${BASE}/versions/${version}`)).data.data,
  /** Answers the new version without its `doc`: load the config again */
  rollback: async (version: number, seen: AiConfig, note: string): Promise<AiConfigVersion> =>
    (await api.post(`${BASE}/rollback`, { version, base_version: seen.active.version, note })).data.data,
};

export default aiConfigService;
