import { GroceryItem, PurchaseHistory } from '@/types';
import {
  initializeDatabase,
  getGroceryListFromDB,
  addGroceryItemToDB,
  removeGroceryItemFromDB,
  markAsPurchasedInDB,
  getPurchaseHistoryFromDB,
  clearPurchasedItemsFromDB,
} from './mysql-db';

// Initialize database on first import
let dbInitialized = false;
let dbInitializing = false;
const initDB = async () => {
  if (dbInitialized || dbInitializing) {
    return;
  }
  dbInitializing = true;
  try {
    await initializeDatabase();
    dbInitialized = true;
  } catch (error) {
    console.error('Failed to initialize database:', error);
  } finally {
    dbInitializing = false;
  }
};

// Initialize database (non-blocking)
initDB();

// Get grocery list from MySQL database
export const getGroceryList = async (): Promise<GroceryItem[]> => {
  try {
    await initDB();
    return await getGroceryListFromDB();
  } catch (error) {
    console.error('Error getting grocery list:', error);
    return [];
  }
};

// Add grocery item to MySQL database
export const addGroceryItem = async (item: Omit<GroceryItem, 'id' | 'addedAt'>): Promise<GroceryItem> => {
  try {
    await initDB();
    return await addGroceryItemToDB(item);
  } catch (error) {
    console.error('Error adding grocery item:', error);
    throw error;
  }
};

// Remove grocery item from MySQL database
export const removeGroceryItem = async (id: string): Promise<boolean> => {
  try {
    await initDB();
    return await removeGroceryItemFromDB(id);
  } catch (error) {
    console.error('Error removing grocery item:', error);
    return false;
  }
};

// Mark item as purchased in MySQL database
export const markAsPurchased = async (id: string): Promise<boolean> => {
  try {
    await initDB();
    return await markAsPurchasedInDB(id);
  } catch (error) {
    console.error('Error marking as purchased:', error);
    return false;
  }
};

// Get purchase history from MySQL database
export const getPurchaseHistory = async (): Promise<PurchaseHistory[]> => {
  try {
    await initDB();
    return await getPurchaseHistoryFromDB();
  } catch (error) {
    console.error('Error getting purchase history:', error);
    return [];
  }
};

// Purchase history is now updated automatically in markAsPurchasedInDB

// Initialize with some sample purchase history for demonstration
export const initializeSampleData = async (): Promise<void> => {
  // Database is initialized automatically via initializeDatabase()
  await initDB();
  
  // Update existing items with expiration dates if they don't have them
  try {
    const { updateExistingItemsExpirationDates } = await import('./update-expiration-dates');
    await updateExistingItemsExpirationDates();
  } catch (error) {
    // Silently fail - not critical
    console.log('Could not update expiration dates:', error);
  }
};

export const clearPurchasedItems = async (): Promise<void> => {
  try {
    await initDB();
    await clearPurchasedItemsFromDB();
  } catch (error) {
    console.error('Error clearing purchased items:', error);
  }
};

