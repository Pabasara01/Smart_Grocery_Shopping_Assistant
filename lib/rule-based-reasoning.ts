import { PurchaseHistory, AssistantResponse } from '@/types';
import { getPurchaseHistory, getGroceryList } from './data-store';

// Common item associations (rule-based) - Enhanced with more items
const itemAssociations: Record<string, string[]> = {
  'milk': ['bread', 'cereal', 'eggs', 'coffee', 'tea'],
  'bread': ['butter', 'jam', 'cheese', 'eggs'],
  'eggs': ['milk', 'bacon', 'cheese', 'bread', 'butter'],
  'pasta': ['tomato sauce', 'cheese', 'garlic', 'onions', 'olive oil'],
  'rice': ['chicken', 'vegetables', 'soy sauce', 'curry', 'coconut milk'],
  'chicken': ['rice', 'vegetables', 'spices', 'onions', 'garlic'],
  'coffee': ['sugar', 'milk', 'cream', 'biscuits'],
  'tea': ['sugar', 'honey', 'lemon', 'milk', 'biscuits'],
  'butter': ['bread', 'eggs', 'potatoes'],
  'cheese': ['bread', 'pasta', 'crackers'],
  'tomato sauce': ['pasta', 'pizza', 'cheese'],
  'onions': ['garlic', 'tomatoes', 'chicken', 'vegetables'],
  'garlic': ['onions', 'chicken', 'vegetables', 'pasta'],
  'vegetables': ['rice', 'chicken', 'onions', 'garlic'],
  'fish': ['rice', 'vegetables', 'lemon', 'spices'],
  'yogurt': ['fruits', 'honey', 'cereal'],
  'cereal': ['milk', 'fruits', 'yogurt'],
  'bananas': ['cereal', 'yogurt', 'milk'],
  'apples': ['yogurt', 'cereal'],
  'potatoes': ['butter', 'onions', 'chicken'],
  'coconut milk': ['rice', 'curry', 'vegetables'],
  'curry powder': ['chicken', 'rice', 'coconut milk', 'vegetables'],
};

export const predictMissingItems = async (): Promise<AssistantResponse[]> => {
  const responses: AssistantResponse[] = [];
  const currentList = await getGroceryList();
  const history = await getPurchaseHistory();
  const currentItemNames = currentList.map(item => item.name.toLowerCase());
  const suggestedItems = new Set<string>(); // Prevent duplicate suggestions
  
  // Rule 1: Check purchase history for frequently bought items
  history.forEach(historyItem => {
    const daysSinceLastPurchase = Math.floor(
      (Date.now() - historyItem.lastPurchased.getTime()) / (1000 * 60 * 60 * 24)
    );
    
    // If item was bought frequently and it's been more than average days, suggest it
    if (historyItem.frequency >= 2 && historyItem.averageDaysBetween > 0) {
      // Suggest if it's been close to or past the average purchase interval
      const threshold = Math.max(historyItem.averageDaysBetween - 2, 0);
      if (daysSinceLastPurchase >= threshold) {
        const itemName = historyItem.itemName;
        const lowerName = itemName.toLowerCase();
        if (!currentItemNames.includes(lowerName) && !suggestedItems.has(lowerName)) {
          suggestedItems.add(lowerName);
          // Format message to be more natural
          let daysText = '';
          if (daysSinceLastPurchase === 1) {
            daysText = 'yesterday';
          } else if (daysSinceLastPurchase === 7) {
            daysText = 'last week';
          } else if (daysSinceLastPurchase < 7) {
            daysText = `${daysSinceLastPurchase} days ago`;
          } else if (daysSinceLastPurchase < 14) {
            daysText = 'last week';
          } else if (daysSinceLastPurchase < 30) {
            const weeks = Math.floor(daysSinceLastPurchase / 7);
            daysText = `${weeks} week${weeks > 1 ? 's' : ''} ago`;
          } else {
            daysText = `${daysSinceLastPurchase} days ago`;
          }
          
          responses.push({
            type: 'suggestion',
            message: `You bought ${itemName} ${daysText} (usually every ${Math.round(historyItem.averageDaysBetween)} days), should I add it again?`,
            data: { suggestedItem: itemName },
          });
        }
      }
    } else if (historyItem.frequency === 1 && daysSinceLastPurchase >= 7) {
      // For items bought once, suggest after a week if not in list
      const itemName = historyItem.itemName;
      const lowerName = itemName.toLowerCase();
      if (!currentItemNames.includes(lowerName) && !suggestedItems.has(lowerName)) {
        suggestedItems.add(lowerName);
        // Format message to match example: "You bought milk last week, should I add it again?"
        const weekText = daysSinceLastPurchase >= 7 && daysSinceLastPurchase < 14 ? 'last week' : `${daysSinceLastPurchase} days ago`;
        responses.push({
          type: 'suggestion',
          message: `You bought ${itemName} ${weekText}, should I add it again?`,
          data: { suggestedItem: itemName },
        });
      }
    }
  });
  
  // Rule 2: Suggest associated items based on current list
  currentList.forEach(item => {
    if (item.isPurchased) return; // Skip purchased items
    
    const lowerItemName = item.name.toLowerCase();
    const associations = itemAssociations[lowerItemName];
    
    if (associations) {
      associations.forEach(associatedItem => {
        const lowerAssociated = associatedItem.toLowerCase();
        if (!currentItemNames.includes(lowerAssociated) && !suggestedItems.has(lowerAssociated)) {
          suggestedItems.add(lowerAssociated);
          responses.push({
            type: 'suggestion',
            message: `Since you're buying ${item.name}, would you like to add ${associatedItem} as well?`,
            data: { suggestedItem: associatedItem },
          });
        }
      });
    }
  });
  
  // Rule 3: Suggest common essentials if list is small
  if (currentList.length < 3) {
    const commonEssentials = ['milk', 'bread', 'eggs', 'rice', 'vegetables'];
    commonEssentials.forEach(essential => {
      const lowerEssential = essential.toLowerCase();
      if (!currentItemNames.includes(lowerEssential) && !suggestedItems.has(lowerEssential)) {
        // Check if user has bought it before
        const hasHistory = history.some(h => h.itemName.toLowerCase() === lowerEssential);
        if (hasHistory) {
          suggestedItems.add(lowerEssential);
          responses.push({
            type: 'suggestion',
            message: `Your list is short. Would you like to add ${essential}?`,
            data: { suggestedItem: essential },
          });
        }
      }
    });
  }
  
  return responses;
};

