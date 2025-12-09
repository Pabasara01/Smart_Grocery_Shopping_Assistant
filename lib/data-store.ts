import { GroceryItem, PurchaseHistory } from '@/types';

// In-memory storage (in production, use a database)
let groceryList: GroceryItem[] = [];
let purchaseHistory: PurchaseHistory[] = [];

export const getGroceryList = (): GroceryItem[] => {
  return groceryList;
};

export const addGroceryItem = (item: Omit<GroceryItem, 'id' | 'addedAt'>): GroceryItem => {
  const newItem: GroceryItem = {
    ...item,
    id: Date.now().toString(),
    addedAt: new Date(),
  };
  groceryList.push(newItem);
  return newItem;
};

export const removeGroceryItem = (id: string): boolean => {
  const index = groceryList.findIndex(item => item.id === id);
  if (index !== -1) {
    groceryList.splice(index, 1);
    return true;
  }
  return false;
};

export const markAsPurchased = (id: string): boolean => {
  const item = groceryList.find(item => item.id === id);
  if (item) {
    item.isPurchased = true;
    item.purchasedAt = new Date();
    
    // Update purchase history
    updatePurchaseHistory(item.name);
    return true;
  }
  return false;
};

export const getPurchaseHistory = (): PurchaseHistory[] => {
  return purchaseHistory;
};

const updatePurchaseHistory = (itemName: string): void => {
  const existing = purchaseHistory.find(h => h.itemName.toLowerCase() === itemName.toLowerCase());
  const now = new Date();
  
  if (existing) {
    const daysSinceLastPurchase = Math.floor(
      (now.getTime() - existing.lastPurchased.getTime()) / (1000 * 60 * 60 * 24)
    );
    
    // Update average days between purchases
    const totalDays = existing.averageDaysBetween * (existing.frequency - 1) + daysSinceLastPurchase;
    existing.averageDaysBetween = totalDays / existing.frequency;
    existing.frequency += 1;
    existing.lastPurchased = now;
  } else {
    purchaseHistory.push({
      itemName,
      lastPurchased: now,
      frequency: 1,
      averageDaysBetween: 0,
    });
  }
};

export const clearPurchasedItems = (): void => {
  groceryList = groceryList.filter(item => !item.isPurchased);
};

