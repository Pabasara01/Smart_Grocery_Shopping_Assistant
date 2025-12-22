import { NextRequest, NextResponse } from 'next/server';
import { processCommand, getAutoSuggestions } from '@/lib/assistant';
import { addGroceryItem, removeGroceryItem, markAsPurchased, getGroceryList, initializeSampleData } from '@/lib/data-store';
import { suggestHealthierAlternatives } from '@/lib/healthier-alternatives';
import { getExpirationDays } from '@/lib/expiration-reminders';

// Initialize sample data on first API call (async)
initializeSampleData().catch(console.error);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { command, action, item } = body;
    
    if (action === 'command' && command) {
      // Process the command
      const responses = await processCommand(command);
      
      // Execute the action if it's an add/remove command
      if (command.toLowerCase().startsWith('add ')) {
        const itemName = command.substring(4).trim();
        const category = getCategoryFromItem(itemName);
        const expiresIn = getExpirationDays(itemName);
        await addGroceryItem({
          name: itemName,
          category,
          isPurchased: false,
          expiresIn,
        });
      } else if (command.toLowerCase().startsWith('remove ') || command.toLowerCase().startsWith('delete ')) {
        const itemName = command.substring(command.toLowerCase().startsWith('remove ') ? 7 : 7).trim();
        const list = await getGroceryList();
        const itemToRemove = list.find(i => i.name.toLowerCase() === itemName.toLowerCase());
        if (itemToRemove) {
          await removeGroceryItem(itemToRemove.id);
        }
      }
      
      return NextResponse.json({ responses });
    }
    
    if (action === 'add' && item) {
      const category = getCategoryFromItem(item.name);
      const expiresIn = item.expiresIn || getExpirationDays(item.name);
      const newItem = await addGroceryItem({
        name: item.name,
        category,
        isPurchased: false,
        expiresIn,
      });
      
      // Check for healthier alternative
      const altSuggestion = suggestHealthierAlternatives(item.name);
      
      return NextResponse.json({
        item: newItem,
        alternative: altSuggestion,
      });
    }
    
    if (action === 'remove' && item?.id) {
      const success = await removeGroceryItem(item.id);
      return NextResponse.json({ success });
    }
    
    if (action === 'purchase' && item?.id) {
      const success = await markAsPurchased(item.id);
      return NextResponse.json({ success });
    }
    
    if (action === 'suggestions') {
      const suggestions = await getAutoSuggestions();
      return NextResponse.json({ suggestions });
    }
    
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const suggestions = await getAutoSuggestions();
    return NextResponse.json({ suggestions });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function getCategoryFromItem(itemName: string): string {
  const lower = itemName.toLowerCase();
  if (lower.includes('milk') || lower.includes('cheese') || lower.includes('yogurt')) return 'Dairy';
  if (lower.includes('bread') || lower.includes('pasta') || lower.includes('rice')) return 'Grains';
  if (lower.includes('chicken') || lower.includes('meat') || lower.includes('fish')) return 'Protein';
  if (lower.includes('apple') || lower.includes('banana') || lower.includes('fruit')) return 'Fruits';
  if (lower.includes('vegetable') || lower.includes('lettuce') || lower.includes('carrot')) return 'Vegetables';
  return 'Other';
}

