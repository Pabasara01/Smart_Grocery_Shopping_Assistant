import { GroceryItem, ExpirationReminder, AssistantResponse } from '@/types';
import { getGroceryList, getPurchaseHistory } from './data-store';

// Typical expiration times in days for common items - Enhanced with comprehensive list
export const expirationTimes: Record<string, number> = {
  // Dairy
  'milk': 7,
  'full cream milk': 7,
  'whole milk': 7,
  'skimmed milk': 7,
  'low-fat milk': 7,
  'yogurt': 7,
  'curd': 7,
  'cheese': 14,
  'fresh cheese': 14,
  'paneer': 14,
  'butter': 30,
  'ghee': 90,
  'cream': 7,
  'condensed milk': 365,
  
  // Meat & Protein
  'chicken': 2,
  'fish': 2,
  'meat': 3,
  'beef': 3,
  'pork': 3,
  'lamb': 3,
  'eggs': 21,
  'sausages': 3,
  'processed meat': 5,
  'canned fish': 365,
  'fresh fish': 2,
  'balaya': 2,
  'thalapath': 2,
  
  // Grains & Bread
  'bread': 5,
  'white bread': 5,
  'brown bread': 5,
  'whole wheat bread': 5,
  'pasta': 365,
  'rice': 365,
  'white rice': 365,
  'brown rice': 365,
  'samba rice': 365,
  'red rice': 365,
  'cereal': 180,
  'oats': 365,
  'flour': 180,
  'maida': 180,
  'refined flour': 180,
  'whole wheat flour': 180,
  
  // Fruits
  'fruits': 5,
  'bananas': 5,
  'apples': 30,
  'oranges': 14,
  'mangoes': 5,
  'papaya': 3,
  'pineapple': 5,
  'watermelon': 7,
  'grapes': 5,
  'strawberries': 3,
  
  // Vegetables
  'vegetables': 7,
  'tomatoes': 7,
  'lettuce': 5,
  'onions': 30,
  'garlic': 60,
  'potatoes': 30,
  'carrots': 14,
  'cabbage': 7,
  'cauliflower': 7,
  'broccoli': 5,
  'spinach': 3,
  'beans': 5,
  'peppers': 7,
  'cucumber': 7,
  
  // Beverages
  'juice': 7,
  'fresh juice': 2,
  'packaged juice': 30,
  'soda': 365,
  'soft drinks': 365,
  'energy drinks': 365,
  'coconut water': 2,
  'king coconut': 2,
  'thambili': 2,
  
  // Condiments & Sauces
  'sauce': 30,
  'tomato sauce': 30,
  'soy sauce': 730,
  'mayonnaise': 60,
  'ketchup': 365,
  'mustard': 365,
  'vinegar': 730,
  
  // Spices & Seasonings
  'spices': 365,
  'curry': 180,
  'curry powder': 180,
  'chili powder': 365,
  'turmeric': 365,
  'cinnamon': 365,
  'pepper': 365,
  'salt': 9999, // Salt doesn't expire
  
  // Oils
  'coconut oil': 365,
  'virgin coconut oil': 365,
  'refined coconut oil': 365,
  'vegetable oil': 365,
  'sesame oil': 365,
  'olive oil': 730,
  
  // Other
  'coffee': 180,
  'tea': 730,
  'sugar': 9999, // Sugar doesn't expire
  'jaggery': 365,
  'kithul jaggery': 365,
  'coconut jaggery': 365,
  'honey': 9999, // Honey doesn't expire
  'coconut milk': 5,
  'canned coconut milk': 365,
};

// Helper function to get expiration days for an item
export const getExpirationDays = (itemName: string): number => {
  const lowerName = itemName.toLowerCase().trim();
  
  // Direct match
  if (expirationTimes[lowerName]) {
    return expirationTimes[lowerName];
  }
  
  // Partial match - check if item name contains any key
  for (const [key, days] of Object.entries(expirationTimes)) {
    if (lowerName.includes(key) || key.includes(lowerName)) {
      return days;
    }
  }
  
  // Default expiration for unknown items
  return 7;
};

// Helper function to format expiration date
export const formatExpirationDate = (purchaseDate: Date, expirationDays: number): string => {
  const expirationDate = new Date(purchaseDate);
  expirationDate.setDate(expirationDate.getDate() + expirationDays);
  
  return expirationDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

// Function to get expiration date information for an item
export const getItemExpirationInfo = async (itemName: string): Promise<{
  expirationDays: number;
  expirationDate?: string;
  daysRemaining?: number;
  status: 'not_purchased' | 'expired' | 'expiring_soon' | 'fresh';
}> => {
  const expirationDays = getExpirationDays(itemName);
  
  // Check if item is in current list and purchased
  const { getGroceryList } = await import('./data-store');
  const list = await getGroceryList();
  const item = list.find(i => i.name.toLowerCase() === itemName.toLowerCase() && i.isPurchased);
  
  if (!item || !item.purchasedAt) {
    return {
      expirationDays,
      status: 'not_purchased',
    };
  }
  
  const expirationDate = formatExpirationDate(item.purchasedAt, expirationDays);
  const daysSincePurchase = Math.floor(
    (Date.now() - item.purchasedAt.getTime()) / (1000 * 60 * 60 * 24)
  );
  const daysRemaining = expirationDays - daysSincePurchase;
  
  let status: 'expired' | 'expiring_soon' | 'fresh' = 'fresh';
  if (daysRemaining <= 0) {
    status = 'expired';
  } else if (daysRemaining <= 3) {
    status = 'expiring_soon';
  }
  
  return {
    expirationDays,
    expirationDate,
    daysRemaining,
    status,
  };
};

export const getExpirationReminders = async (): Promise<AssistantResponse[]> => {
  const responses: AssistantResponse[] = [];
  const currentList = await getGroceryList();
  const history = await getPurchaseHistory();
  
  // Check items in current list that are purchased
  currentList.forEach(item => {
    if (item.isPurchased && item.purchasedAt) {
      const expirationDays = item.expiresIn || getExpirationDays(item.name);
      const daysSincePurchase = Math.floor(
        (Date.now() - item.purchasedAt.getTime()) / (1000 * 60 * 60 * 24)
      );
      const daysRemaining = expirationDays - daysSincePurchase;
      
      if (daysRemaining <= 3 && daysRemaining > 0) {
        responses.push({
          type: 'reminder',
          message: `⚠️ ${item.name} will expire in ${daysRemaining} day(s). Consider using it soon!`,
          data: {
            itemName: item.name,
            daysUntilExpiration: daysRemaining,
          },
        });
      } else if (daysRemaining <= 0) {
        responses.push({
          type: 'reminder',
          message: `🚨 ${item.name} may have expired! Please check and discard if necessary.`,
          data: {
            itemName: item.name,
            daysUntilExpiration: 0,
          },
        });
      }
    }
  });
  
  // Check purchase history for items that might be expiring
  history.forEach(historyItem => {
    const expirationDays = getExpirationDays(historyItem.itemName);
    
    const daysSincePurchase = Math.floor(
      (Date.now() - historyItem.lastPurchased.getTime()) / (1000 * 60 * 60 * 24)
    );
    const daysRemaining = expirationDays - daysSincePurchase;
    
    // Only remind if item was purchased recently and not in current list
    const lowerItemName = historyItem.itemName.toLowerCase();
    const isInCurrentList = currentList.some(
      item => item.name.toLowerCase() === lowerItemName && !item.isPurchased
    );
    
    // Remind if item is close to expiring (within 2 days) or has expired
    if (!isInCurrentList && daysSincePurchase < expirationDays + 2) {
      if (daysRemaining <= 2 && daysRemaining > 0) {
        responses.push({
          type: 'reminder',
          message: `⚠️ ${historyItem.itemName} (purchased ${daysSincePurchase} day${daysSincePurchase !== 1 ? 's' : ''} ago) may expire in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}.`,
          data: {
            itemName: historyItem.itemName,
            daysUntilExpiration: daysRemaining,
          },
        });
      } else if (daysRemaining <= 0) {
        responses.push({
          type: 'reminder',
          message: `🚨 ${historyItem.itemName} (purchased ${daysSincePurchase} days ago) may have expired! Please check and discard if necessary.`,
          data: {
            itemName: historyItem.itemName,
            daysUntilExpiration: 0,
          },
        });
      }
    }
  });
  
  return responses;
};

