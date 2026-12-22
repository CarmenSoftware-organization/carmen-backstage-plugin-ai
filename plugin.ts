import { lazy } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { BackstagePlugin } from '@carmen/backstage-plugin-sdk';

/**
 * AI Operations — จัดการค่าของบริการ AI (micro-ai): โมเดล, prompt, ขีดจำกัด และกฎ
 * Manage the settings of the AI service (micro-ai): models, prompts, limits and rules.
 * Uninstall or turn off: /backstage/plugins.
 * One set of values serves every BU, so the permission is needed at backstage-wide scope.
 */
const plugin: BackstagePlugin = {
  id: 'ai',
  name: 'AI Operations',
  version: '0.2.0',
  routes: [
    {
      path: '/ai-config',
      component: lazy(() => import('./pages/AiConfig')),
      requiredPermission: 'ai_config.read',
      widePermission: true,
    },
  ],
  nav: [
    { path: '/ai-config', labelKey: 'nav.aiConfig', icon: SlidersHorizontal, permission: 'ai_config.read', widePermission: true, groupKey: 'navGroup.ai', order: 20 },
  ],
};

export default plugin;
