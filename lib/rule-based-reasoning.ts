import { PurchaseHistory, AssistantResponse } from '@/types';
import { getPurchaseHistory, getGroceryList } from './data-store';

// Common item associations (rule-based)
const itemAssociations: Record<string, string[]> = {
  'milk': ['bread', 'cereal', 'eggs'],
  'bread': ['butter', 'jam', 'cheese'],
  'eggs': ['milk', 'bacon', 'cheese'],
  'pasta': ['tomato sauce', 'cheese', 'garlic'],
  'rice': ['chicken', 'vegetables', 'soy sauce'],
  'chicken': ['rice', 'vegetables', 'spices'],
  'coffee': ['sugar', 'milk', 'cream'],
  'tea': ['sugar', 'honey', 'lemon'],
};

export const predictMissingItems = (): AssistantResponse[] => {
  const responses: AssistantResponse[] = [];
  const currentList = getGroceryList();
  const history = getPurchaseHistory();
  const currentItemNames = currentList.map(item => item.name.toLowerCase());
  
  // Rule 1: Check purchase history for frequently bought items
  history.forEach(historyItem => {
    const daysSinceLastPurchase = Math.floor(
      (Date.now() - historyItem.lastPurchased.getTime()) / (1000 * 60 * 60 * 24)
    );
    
    // If item was bought frequently and it's been more than average days, suggest it
    if (historyItem.frequency >= 2 && historyItem.averageDaysBetween > 0) {
      if (daysSinceLastPurchase >= historyItem.averageDaysBetween - 2) {
        const itemName = historyItem.itemName;
        if (!currentItemNames.includes(itemName.toLowerCase())) {
          responses.push({
            type: 'suggestion',
            message: `You bought ${itemName} ${Math.floor(daysSinceLastPurchase)} days ago. Should I add it to your list again?`,
            data: { suggestedItem: itemName },
          });
        }
      }
    }
  });
  
  // Rule 2: Suggest associated items based on current list
  currentList.forEach(item => {
    const associations = itemAssociations[item.name.toLowerCase()];
    if (associations) {
      associations.forEach(associatedItem => {
        if (!currentItemNames.includes(associatedItem.toLowerCase())) {
          responses.push({
            type: 'suggestion',
            message: `Since you're buying ${item.name}, would you like to add ${associatedItem} as well?`,
            data: { suggestedItem: associatedItem },
          });
        }
      });
    }
  });
  
  return responses;
};

