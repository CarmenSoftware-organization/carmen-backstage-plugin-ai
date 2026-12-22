import { lazy } from 'react';
import { BarChart3, ScrollText } from 'lucide-react';
import type { BackstagePlugin } from '@carmen/backstage-plugin-sdk';

/**
 * AI Operations — ดูแล AI ทั้งระบบ: การใช้และต้นทุนราย BU, อัตรา AI credit และ request log ของ micro-ai
 * Run AI across Carmen: usage and cost per business unit, AI credit rates, and the micro-ai request log.
 * Uninstall or turn off: /backstage/plugins.
 * Every route reads `api-system/ai/*`, so it needs the permission at backstage-wide scope.
 */
const plugin: BackstagePlugin = {
  id: 'ai',
  name: 'AI Operations',
  version: '0.1.2',
  routes: [
    {
      path: '/ai-usage',
      component: lazy(() => import('./pages/AiUsage')),
      requiredPermission: 'ai_usage.read',
      widePermission: true,
    },
    {
      path: '/ai-requests',
      component: lazy(() => import('./pages/AiRequests')),
      requiredPermission: 'ai_request_log.read',
      widePermission: true,
    },
  ],
  nav: [
    { path: '/ai-usage', labelKey: 'nav.aiUsage', icon: BarChart3, permission: 'ai_usage.read', widePermission: true, groupKey: 'navGroup.ai', order: 20 },
    { path: '/ai-requests', labelKey: 'nav.aiRequests', icon: ScrollText, permission: 'ai_request_log.read', widePermission: true, groupKey: 'navGroup.ai', order: 30 },
  ],
};

export default plugin;
