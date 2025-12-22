import { AssistantResponse } from '@/types';
import { predictMissingItems } from './rule-based-reasoning';
import { suggestHealthierAlternatives, getAllAlternativesForItem } from './healthier-alternatives';
import { getExpirationReminders, getItemExpirationInfo, getExpirationDays, formatExpirationDate } from './expiration-reminders';
import { getGroceryList } from './data-store';

export const processCommand = async (command: string): Promise<AssistantResponse[]> => {
  const responses: AssistantResponse[] = [];
  const lowerCommand = command.toLowerCase().trim();
  
  // Parse commands
  if (lowerCommand.startsWith('add ')) {
    const itemName = command.substring(4).trim();
    if (itemName) {
      // Check for healthier alternative
      const altSuggestion = suggestHealthierAlternatives(itemName);
      if (altSuggestion) {
        responses.push(altSuggestion);
      }
      
      responses.push({
        type: 'info',
        message: `Added "${itemName}" to your grocery list.`,
        data: { itemName },
      });
    }
  } else if (lowerCommand.startsWith('remove ') || lowerCommand.startsWith('delete ')) {
    const itemName = command.substring(lowerCommand.startsWith('remove ') ? 7 : 7).trim();
    responses.push({
      type: 'info',
      message: `Removed "${itemName}" from your grocery list.`,
      data: { itemName },
    });
  } else if (lowerCommand === 'list' || lowerCommand === 'show list') {
    const list = await getGroceryList();
    if (list.length === 0) {
      responses.push({
        type: 'info',
        message: 'Your grocery list is empty.',
      });
    } else {
      const items = list.map(item => {
        let itemText = `- ${item.name}${item.isPurchased ? ' ✓' : ''}`;
        
        // Show expiration info if purchased
        if (item.isPurchased && item.purchasedAt) {
          const expirationDays = item.expiresIn || getExpirationDays(item.name);
          const expirationDate = formatExpirationDate(item.purchasedAt, expirationDays);
          const daysSincePurchase = Math.floor(
            (Date.now() - item.purchasedAt.getTime()) / (1000 * 60 * 60 * 24)
          );
          const daysRemaining = expirationDays - daysSincePurchase;
          
          if (daysRemaining <= 0) {
            itemText += ` (Expired)`;
          } else if (daysRemaining <= 3) {
            itemText += ` (Expires in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''})`;
          } else {
            itemText += ` (Expires: ${expirationDate})`;
          }
        } else if (item.expiresIn) {
          itemText += ` (Shelf life: ${item.expiresIn} days)`;
        }
        
        return itemText;
      }).join('\n');
      
      responses.push({
        type: 'info',
        message: `Your grocery list:\n${items}`,
      });
    }
  } else if (lowerCommand === 'suggest' || lowerCommand === 'suggestions') {
    const suggestions = await predictMissingItems();
    if (suggestions.length === 0) {
      responses.push({
        type: 'info',
        message: 'No suggestions at the moment. Your list looks good!',
      });
    } else {
      responses.push(...suggestions);
    }
  } else if (lowerCommand === 'reminders' || lowerCommand === 'expiring' || lowerCommand === 'expire') {
    const reminders = await getExpirationReminders();
    if (reminders.length === 0) {
      responses.push({
        type: 'info',
        message: 'No expiration reminders. All items are fresh!',
      });
    } else {
      responses.push(...reminders);
    }
  } else if (lowerCommand === 'healthier' || lowerCommand === 'alternative' || lowerCommand.startsWith('healthier ') || lowerCommand.startsWith('alternative ')) {
    const itemName = lowerCommand.startsWith('healthier ') 
      ? command.substring(10).trim() 
      : lowerCommand.startsWith('alternative ')
      ? command.substring(12).trim()
      : '';
    
    if (itemName) {
      const alternatives = getAllAlternativesForItem(itemName);
      if (alternatives.length > 0) {
        alternatives.forEach(alt => {
          responses.push({
            type: 'alternative',
            message: `💚 Healthier Alternative for "${itemName}": Consider "${alt.alternative}". ${alt.reason}`,
            data: {
              original: itemName,
              alternative: alt.alternative,
              reason: alt.reason,
            },
          });
        });
      } else {
        const suggestion = suggestHealthierAlternatives(itemName);
        if (suggestion) {
          responses.push(suggestion);
        } else {
          responses.push({
            type: 'info',
            message: `No specific healthier alternatives found for "${itemName}". It's already a healthy choice!`,
          });
        }
      }
    } else {
      // Check all items in the list for healthier alternatives
      const list = await getGroceryList();
      const unpurchasedItems = list.filter(item => !item.isPurchased);
      
      if (unpurchasedItems.length === 0) {
        responses.push({
          type: 'info',
          message: 'Your grocery list is empty or all items are purchased. Add items to get healthier alternatives!',
        });
      } else {
        responses.push({
          type: 'info',
          message: `Checking healthier alternatives for items in your list...`,
        });
        
        unpurchasedItems.forEach(item => {
          const suggestion = suggestHealthierAlternatives(item.name);
          if (suggestion) {
            responses.push(suggestion);
          }
        });
        
        if (responses.length === 1) {
          responses.push({
            type: 'info',
            message: 'Great! All items in your list are already healthy choices! 🎉',
          });
        }
      }
    }
  } else if (lowerCommand.startsWith('expire ') || lowerCommand.startsWith('expiration ') || lowerCommand.startsWith('expiry ')) {
    const itemName = lowerCommand.startsWith('expire ')
      ? command.substring(7).trim()
      : lowerCommand.startsWith('expiration ')
      ? command.substring(11).trim()
      : command.substring(7).trim();
    
    if (itemName) {
      const expirationInfo = await getItemExpirationInfo(itemName);
      const expirationDays = expirationInfo.expirationDays;
      
      if (expirationInfo.status === 'not_purchased') {
        responses.push({
          type: 'info',
          message: `📅 ${itemName} expiration information:\n\nTypical expiration: ${expirationDays} days\n\nThis item is not currently purchased. When you purchase it, the expiration date will be calculated automatically.`,
          data: {
            itemName,
            expirationDays,
          },
        });
      } else {
        const statusMessages = {
          'expired': '🚨 EXPIRED',
          'expiring_soon': '⚠️ Expiring Soon',
          'fresh': '✅ Fresh',
        };
        
        const statusMessage = statusMessages[expirationInfo.status] || '✅ Fresh';
        const daysText = expirationInfo.daysRemaining !== undefined
          ? expirationInfo.daysRemaining <= 0
            ? ' (Already expired)'
            : ` (${expirationInfo.daysRemaining} day${expirationInfo.daysRemaining !== 1 ? 's' : ''} remaining)`
          : '';
        
        responses.push({
          type: expirationInfo.status === 'expired' ? 'reminder' : expirationInfo.status === 'expiring_soon' ? 'reminder' : 'info',
          message: `📅 ${itemName} Expiration Information:\n\n${statusMessage}${daysText}\nExpiration Date: ${expirationInfo.expirationDate}\nTypical Shelf Life: ${expirationDays} days`,
          data: {
            itemName,
            expirationDate: expirationInfo.expirationDate,
            expirationDays,
            daysRemaining: expirationInfo.daysRemaining,
            status: expirationInfo.status,
          },
        });
      }
    } else {
      responses.push({
        type: 'info',
        message: 'Please specify an item. Example: "expire milk" or "expiration bread"',
      });
    }
  } else if (lowerCommand === 'help') {
    responses.push({
      type: 'info',
      message: `Available commands:
- add [item]: Add an item to your grocery list
- remove [item]: Remove an item from your list
- list: Show your current grocery list
- suggest: Get suggestions for missing items
- reminders: Check for expiring items based on purchase history
- expire [item]: Get expiration date information for an item
- healthier [item]: Get healthier alternatives for a specific item
- healthier: Check healthier alternatives for all items in your list
- help: Show this help message`,
    });
  } else {
    responses.push({
      type: 'info',
      message: 'I didn\'t understand that command. Type "help" to see available commands.',
    });
  }
  
  return responses;
};

export const getAutoSuggestions = async (): Promise<AssistantResponse[]> => {
  const responses: AssistantResponse[] = [];
  
  // Get missing item suggestions
  const suggestions = await predictMissingItems();
  responses.push(...suggestions);
  
  // Get expiration reminders
  const reminders = await getExpirationReminders();
  responses.push(...reminders);
  
  return responses;
};

