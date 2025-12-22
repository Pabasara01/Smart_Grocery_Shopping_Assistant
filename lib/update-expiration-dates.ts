// Utility script to update existing items in database with expiration dates
import { getGroceryList } from './data-store';
import { getExpirationDays } from './expiration-reminders';
import { getPool } from './mysql-db';

export const updateExistingItemsExpirationDates = async (): Promise<void> => {
  try {
    const pool = getPool();
    const items = await getGroceryList();
    
    let updatedCount = 0;
    
    for (const item of items) {
      // Only update if expiration date is not set
      if (!item.expiresIn) {
        const expirationDays = getExpirationDays(item.name);
        
        await pool.query(
          'UPDATE grocery_items SET expires_in = ? WHERE id = ?',
          [expirationDays, item.id]
        );
        
        updatedCount++;
      }
    }
    
    if (updatedCount > 0) {
      console.log(`Updated ${updatedCount} items with expiration dates.`);
    }
  } catch (error) {
    // Silently fail - not critical for app operation
    console.log('Could not update expiration dates:', error);
  }
};

// Auto-update on import (for development/testing)
if (process.env.NODE_ENV === 'development') {
  // This will run when the module is imported
  // You can also call it manually: updateExistingItemsExpirationDates()
}

