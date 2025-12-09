export interface GroceryItem {
  id: string;
  name: string;
  category: string;
  addedAt: Date;
  purchasedAt?: Date;
  expiresIn?: number; // days until expiration
  isPurchased: boolean;
}

export interface PurchaseHistory {
  itemName: string;
  lastPurchased: Date;
  frequency: number; // times purchased per month
  averageDaysBetween: number;
}

export interface HealthierAlternative {
  original: string;
  alternative: string;
  reason: string;
}

export interface ExpirationReminder {
  itemName: string;
  daysUntilExpiration: number;
  message: string;
}

export interface AssistantResponse {
  type: 'suggestion' | 'reminder' | 'alternative' | 'info';
  message: string;
  data?: any;
}

