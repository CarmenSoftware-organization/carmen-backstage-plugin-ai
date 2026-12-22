import { api } from '@carmen/backstage-plugin-sdk/api';
import type { AiConfig, AiConfigField } from '../types';

const BASE = '/api-system/ai/config';

const aiConfigService = {
  getFields: async (): Promise<AiConfigField[]> => (await api.get(`${BASE}/schema`)).data.data.fields,
  getConfig: async (): Promise<AiConfig> => (await api.get(BASE)).data.data,
};

export default aiConfigService;
