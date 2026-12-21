import { en } from '../i18n/en';

type FeatureKey = keyof typeof en.pages.aiFeature;

const isKnownFeature = (feature: string): feature is FeatureKey => feature in en.pages.aiFeature;

/**
 * ชื่อที่อ่านได้ของ `enum_ai_credit_feature` · a readable name for an AI credit feature.
 * A feature the backend added after this plugin shipped shows its raw key until the plugin learns it.
 */
export function featureLabel(t: (key: `pages.aiFeature.${FeatureKey}`) => string, feature: string): string {
  return isKnownFeature(feature) ? t(`pages.aiFeature.${feature}`) : feature;
}
