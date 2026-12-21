import type { CreativeImage } from "./shreeji-creatives";

export type GrowthMetric = {
  label: string;
  value: number;
  unit: string;
  reportingPeriod: string;
  verified: boolean;
  public: boolean;
  explanation?: string;
};

// Only approved, redacted files belong in the public campaign image directory.
export const approvedCampaignImages: CreativeImage[] = [];
export const shreejiMetrics: GrowthMetric[] = [];
