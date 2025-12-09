import { AssistantResponse } from '@/types';
import { predictMissingItems } from './rule-based-reasoning';
import { suggestHealthierAlternatives, getAllAlternativesForItem } from './healthier-alternatives';
import { getExpirationReminders } from './expiration-reminders';
import { getGroceryList } from './data-store';

export const processCommand = (command: string): AssistantResponse[] => {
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
    const list = getGroceryList();
    if (list.length === 0) {
      responses.push({
        type: 'info',
        message: 'Your grocery list is empty.',
      });
    } else {
      const items = list.map(item => `- ${item.name}${item.isPurchased ? ' ✓' : ''}`).join('\n');
      responses.push({
        type: 'info',
        message: `Your grocery list:\n${items}`,
      });
    }
  } else if (lowerCommand === 'suggest' || lowerCommand === 'suggestions') {
    const suggestions = predictMissingItems();
    if (suggestions.length === 0) {
      responses.push({
        type: 'info',
        message: 'No suggestions at the moment. Your list looks good!',
      });
    } else {
      responses.push(...suggestions);
    }
  } else if (lowerCommand === 'reminders' || lowerCommand === 'expiring') {
    const reminders = getExpirationReminders();
    if (reminders.length === 0) {
      responses.push({
        type: 'info',
        message: 'No expiration reminders. All items are fresh!',
      });
    } else {
      responses.push(...reminders);
    }
  } else if (lowerCommand.startsWith('healthier ') || lowerCommand.startsWith('alternative ')) {
    const itemName = lowerCommand.startsWith('healthier ') 
      ? command.substring(10).trim() 
      : command.substring(12).trim();
    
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
      const list = getGroceryList();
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
  } else if (lowerCommand === 'help') {
    responses.push({
      type: 'info',
      message: `Available commands:
- add [item]: Add an item to your grocery list
- remove [item]: Remove an item from your list
- list: Show your current grocery list
- suggest: Get suggestions for missing items
- reminders: Check for expiring items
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

export const getAutoSuggestions = (): AssistantResponse[] => {
  const responses: AssistantResponse[] = [];
  
  // Get missing item suggestions
  const suggestions = predictMissingItems();
  responses.push(...suggestions);
  
  // Get expiration reminders
  const reminders = getExpirationReminders();
  responses.push(...reminders);
  
  return responses;
};

