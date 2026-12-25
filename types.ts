
export type Language = 'en' | 'th';
export type Theme = 'light' | 'dark';

export interface Settings {
    theme: Theme;
    language: Language;
    fontSize: number;
}

export interface TypeBreakdownItem {
    name: string;
    [material: string]: number | string;
}

export interface DeliveryPlanItem {
    date: string;
    vendor: string;
    po: string;
    type: string;
    coil: number;
    weight: number;
    vehicle?: string;
    remark?: string;
}

export interface ImageSet {
    images: (string | null)[];
    labels: string[];
}

export interface ImageCardData {
    eh: ImageSet;
}

export interface StorageDescriptions {
    eh: string;
    e: string;
    h: string;
}

export interface MainStorageCapacities {
    eh: number;
    h?: number;
}

export interface TopCardMetric {
    capacity: number;
    usage: number;
}

export interface TopCardMetrics {
    eh: TopCardMetric;
    e: TopCardMetric;
    h: TopCardMetric;
}

export interface AppState {
    mainStorageCapacities: MainStorageCapacities;
    buildingHUsage?: number;
    hAvailable?: number;
    topCardMetrics?: TopCardMetrics;
    typeBreakdownData: TypeBreakdownItem[];
    deliveryPlanData: DeliveryPlanItem[];
    storageDescriptions: StorageDescriptions;
    imageCardData: ImageCardData;
    deliveryPlanDescription: string;
    stockSAP: number;
    customTitles?: Record<string, string>;
}
