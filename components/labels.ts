import type { TFunction } from '@carmen/backstage-plugin-sdk/i18n';
import type { AiConfigVersion } from '../types';

/**
 * แท็บมาจาก schema: แท็บใหม่ใน micro-ai ขึ้นเองด้วยชื่อดิบ จนกว่าจะเพิ่มชื่อใน i18n
 * Tabs come from the schema: a tab added to micro-ai shows under its raw name until i18n names it.
 */
export const tabLabel = (t: TFunction, tab: string): string => {
  switch (tab) {
    case 'general':
      return t('pages.aiConfig.tabGeneral');
    case 'po_check':
      return t('pages.aiConfig.tabPoCheck');
    case 'invoice_check':
      return t('pages.aiConfig.tabInvoiceCheck');
    default:
      return tab;
  }
};

export const kindLabel = (t: TFunction, { kind, rollback_of }: AiConfigVersion): string => {
  switch (kind) {
    case 'seed':
      return t('pages.aiConfig.kindSeed');
    case 'publish':
      return t('pages.aiConfig.kindPublish');
    case 'rollback':
      return t('pages.aiConfig.kindRollback', { version: rollback_of ?? '?' });
    default:
      return kind;
  }
};
