import { GroceryItem, ExpirationReminder, AssistantResponse } from '@/types';
import { getGroceryList, getPurchaseHistory } from './data-store';

// Typical expiration times in days for common items
const expirationTimes: Record<string, number> = {
  'milk': 7,
  'eggs': 21,
  'bread': 5,
  'yogurt': 7,
  'cheese': 14,
  'chicken': 2,
  'fish': 2,
  'meat': 3,
  'vegetables': 7,
  'fruits': 5,
  'butter': 30,
  'juice': 7,
  'sauce': 30,
};

export const getExpirationReminders = (): AssistantResponse[] => {
  const responses: AssistantResponse[] = [];
  const currentList = getGroceryList();
  const history = getPurchaseHistory();
  
  // Check items in current list that are purchased
  currentList.forEach(item => {
    if (item.isPurchased && item.purchasedAt) {
      const expirationDays = item.expiresIn || expirationTimes[item.name.toLowerCase()] || 7;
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
    const expirationDays = expirationTimes[historyItem.itemName.toLowerCase()] || 7;
    const daysSincePurchase = Math.floor(
      (Date.now() - historyItem.lastPurchased.getTime()) / (1000 * 60 * 60 * 24)
    );
    const daysRemaining = expirationDays - daysSincePurchase;
    
    // Only remind if item was purchased recently and not in current list
    const isInCurrentList = currentList.some(
      item => item.name.toLowerCase() === historyItem.itemName.toLowerCase()
    );
    
    if (!isInCurrentList && daysSincePurchase < expirationDays + 2) {
      if (daysRemaining <= 2 && daysRemaining > 0) {
        responses.push({
          type: 'reminder',
          message: `⚠️ ${historyItem.itemName} (purchased ${daysSincePurchase} days ago) may expire soon. Check your fridge!`,
          data: {
            itemName: historyItem.itemName,
            daysUntilExpiration: daysRemaining,
          },
        });
      }
    }
  });
  
  return responses;
};

