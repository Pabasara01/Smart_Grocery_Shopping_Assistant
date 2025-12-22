import mysql from 'mysql2/promise';
import { GroceryItem, PurchaseHistory } from '@/types';

// Database connection configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'grocery_assistant',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

// Create connection pool
let pool: mysql.Pool | null = null;

export const getPool = (): mysql.Pool => {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
};

// Check if a column exists in a table
const columnExists = async (connection: mysql.Connection, tableName: string, columnName: string): Promise<boolean> => {
  try {
    const [rows] = await connection.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [dbConfig.database, tableName, columnName]
    );
    return ((rows as any[])[0]?.count || 0) > 0;
  } catch (error) {
    console.error(`Error checking column ${columnName} in ${tableName}:`, error);
    return false;
  }
};

// Update database schema - add missing columns
const updateDatabaseSchema = async (): Promise<void> => {
  try {
    const dbConnection = await mysql.createConnection(dbConfig);

    // Check and add missing columns to grocery_items table
    const groceryItemsColumns = [
      { name: 'id', definition: 'VARCHAR(255) PRIMARY KEY' },
      { name: 'name', definition: 'VARCHAR(255) NOT NULL' },
      { name: 'category', definition: 'VARCHAR(100)' },
      { name: 'added_at', definition: 'DATETIME NOT NULL' },
      { name: 'purchased_at', definition: 'DATETIME NULL' },
      { name: 'expires_in', definition: 'INT NULL' },
      { name: 'is_purchased', definition: 'BOOLEAN DEFAULT FALSE' },
      { name: 'created_at', definition: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
      { name: 'updated_at', definition: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
    ];

    for (const column of groceryItemsColumns) {
      const exists = await columnExists(dbConnection, 'grocery_items', column.name);
      if (!exists) {
        // For primary key, we need to handle it differently
        if (column.name === 'id') {
          // Check if table exists first
          const [tables] = await dbConnection.query(
            `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'grocery_items'`,
            [dbConfig.database]
          );
          if ((tables as any[])[0]?.count === 0) {
            // Table doesn't exist, will be created by CREATE TABLE IF NOT EXISTS
            continue;
          }
        } else {
          // Add column (skip PRIMARY KEY constraint for existing tables)
          const columnDef = column.definition.replace('PRIMARY KEY', '').trim();
          await dbConnection.query(
            `ALTER TABLE grocery_items ADD COLUMN ${column.name} ${columnDef}`
          );
          console.log(`Added column ${column.name} to grocery_items table`);
        }
      }
    }

    // Check and add missing columns to purchase_history table
    const purchaseHistoryColumns = [
      { name: 'id', definition: 'INT AUTO_INCREMENT PRIMARY KEY' },
      { name: 'item_name', definition: 'VARCHAR(255) NOT NULL' },
      { name: 'last_purchased', definition: 'DATETIME NOT NULL' },
      { name: 'frequency', definition: 'INT DEFAULT 1' },
      { name: 'average_days_between', definition: 'DECIMAL(10, 2) DEFAULT 0' },
      { name: 'created_at', definition: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
      { name: 'updated_at', definition: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
    ];

    for (const column of purchaseHistoryColumns) {
      const exists = await columnExists(dbConnection, 'purchase_history', column.name);
      if (!exists) {
        if (column.name === 'id') {
          // Check if table exists first
          const [tables] = await dbConnection.query(
            `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES 
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'purchase_history'`,
            [dbConfig.database]
          );
          if ((tables as any[])[0]?.count === 0) {
            continue;
          }
        } else {
          // Add column (skip PRIMARY KEY and AUTO_INCREMENT for existing tables)
          const columnDef = column.definition.replace('AUTO_INCREMENT', '').replace('PRIMARY KEY', '').trim();
          await dbConnection.query(
            `ALTER TABLE purchase_history ADD COLUMN ${column.name} ${columnDef}`
          );
          console.log(`Added column ${column.name} to purchase_history table`);
        }
      }
    }

    // Check and add unique constraint if it doesn't exist
    const [indexes] = await dbConnection.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.STATISTICS 
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'purchase_history' AND INDEX_NAME = 'unique_item'`,
      [dbConfig.database]
    );
    if ((indexes as any[])[0]?.count === 0) {
      try {
        await dbConnection.query(
          `ALTER TABLE purchase_history ADD UNIQUE KEY unique_item (item_name)`
        );
        console.log('Added unique constraint to purchase_history.item_name');
      } catch (error: any) {
        // Ignore if constraint already exists or can't be added
        if (error.code !== 'ER_DUP_KEYNAME' && error.code !== 'ER_DUP_ENTRY') {
          console.warn('Could not add unique constraint:', error.message);
        }
      }
    }

    await dbConnection.end();
  } catch (error) {
    console.error('Error updating database schema:', error);
    // Don't throw - allow initialization to continue
  }
};

// Initialize database and create tables
export const initializeDatabase = async (): Promise<void> => {
  try {
    const connection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
    });

    // Create database if it doesn't exist
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
    await connection.end();

    // Connect to the database
    const dbConnection = await mysql.createConnection(dbConfig);

    // Create grocery_items table
    await dbConnection.query(`
      CREATE TABLE IF NOT EXISTS grocery_items (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        added_at DATETIME NOT NULL,
        purchased_at DATETIME NULL,
        expires_in INT NULL,
        is_purchased BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create purchase_history table
    await dbConnection.query(`
      CREATE TABLE IF NOT EXISTS purchase_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        item_name VARCHAR(255) NOT NULL,
        last_purchased DATETIME NOT NULL,
        frequency INT DEFAULT 1,
        average_days_between DECIMAL(10, 2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_item (item_name)
      )
    `);

    await dbConnection.end();

    // Update schema for existing tables (add missing columns)
    await updateDatabaseSchema();

    // Initialize sample data if tables are empty
    await initializeSampleData();
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

// Export function to manually update database
export const updateDatabase = async (): Promise<void> => {
  try {
    console.log('Updating database schema...');
    await updateDatabaseSchema();
    console.log('Database update completed successfully');
  } catch (error) {
    console.error('Error updating database:', error);
    throw error;
  }
};

// Initialize sample purchase history data
const initializeSampleData = async (): Promise<void> => {
  try {
    const pool = getPool();
    
    // Check if purchase history is empty
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM purchase_history');
    const count = (rows as any[])[0]?.count || 0;

    if (count === 0) {
      const now = new Date();
      const sampleData = [
        {
          item_name: 'milk',
          last_purchased: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
          frequency: 3,
          average_days_between: 7,
        },
        {
          item_name: 'bread',
          last_purchased: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
          frequency: 2,
          average_days_between: 5,
        },
        {
          item_name: 'eggs',
          last_purchased: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
          frequency: 2,
          average_days_between: 14,
        },
      ];

      for (const item of sampleData) {
        // Use INSERT IGNORE to skip duplicates, or check if exists first
        const [existing] = await pool.query(
          'SELECT item_name FROM purchase_history WHERE item_name = ?',
          [item.item_name]
        );
        
        if ((existing as any[]).length === 0) {
          await pool.query(
            'INSERT INTO purchase_history (item_name, last_purchased, frequency, average_days_between) VALUES (?, ?, ?, ?)',
            [item.item_name, item.last_purchased, item.frequency, item.average_days_between]
          );
        }
      }
    }
  } catch (error) {
    // Silently ignore duplicate entry errors - data already exists
    if ((error as any).code !== 'ER_DUP_ENTRY') {
      console.error('Error initializing sample data:', error);
    }
  }
};

// Grocery Items Operations
export const getGroceryListFromDB = async (): Promise<GroceryItem[]> => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM grocery_items ORDER BY added_at DESC');
    
    return (rows as any[]).map(row => ({
      id: row.id,
      name: row.name,
      category: row.category,
      addedAt: new Date(row.added_at),
      purchasedAt: row.purchased_at ? new Date(row.purchased_at) : undefined,
      expiresIn: row.expires_in || undefined,
      isPurchased: Boolean(row.is_purchased),
    }));
  } catch (error) {
    console.error('Error reading grocery list:', error);
    return [];
  }
};

export const addGroceryItemToDB = async (item: Omit<GroceryItem, 'id' | 'addedAt'>): Promise<GroceryItem> => {
  try {
    const pool = getPool();
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const addedAt = new Date();

    // Import getExpirationDays dynamically to avoid circular dependency
    const { getExpirationDays } = await import('./expiration-reminders');
    const expiresIn = item.expiresIn || getExpirationDays(item.name);

    await pool.query(
      'INSERT INTO grocery_items (id, name, category, added_at, expires_in, is_purchased) VALUES (?, ?, ?, ?, ?, ?)',
      [id, item.name, item.category, addedAt, expiresIn, item.isPurchased || false]
    );

    return {
      id,
      ...item,
      addedAt,
    };
  } catch (error) {
    console.error('Error adding grocery item:', error);
    throw error;
  }
};

export const removeGroceryItemFromDB = async (id: string): Promise<boolean> => {
  try {
    const pool = getPool();
    const [result] = await pool.query('DELETE FROM grocery_items WHERE id = ?', [id]);
    return (result as any).affectedRows > 0;
  } catch (error) {
    console.error('Error removing grocery item:', error);
    return false;
  }
};

export const markAsPurchasedInDB = async (id: string): Promise<boolean> => {
  try {
    const pool = getPool();
    const purchasedAt = new Date();

    // Get item name before updating
    const [rows] = await pool.query('SELECT name FROM grocery_items WHERE id = ?', [id]);
    const itemName = (rows as any[])[0]?.name;

    if (!itemName) return false;

    // Update item as purchased
    await pool.query(
      'UPDATE grocery_items SET is_purchased = TRUE, purchased_at = ? WHERE id = ?',
      [purchasedAt, id]
    );

    // Update purchase history
    await updatePurchaseHistoryInDB(itemName, purchasedAt);

    return true;
  } catch (error) {
    console.error('Error marking as purchased:', error);
    return false;
  }
};

// Purchase History Operations
export const getPurchaseHistoryFromDB = async (): Promise<PurchaseHistory[]> => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM purchase_history ORDER BY last_purchased DESC');
    
    return (rows as any[]).map(row => ({
      itemName: row.item_name,
      lastPurchased: new Date(row.last_purchased),
      frequency: row.frequency,
      averageDaysBetween: parseFloat(row.average_days_between) || 0,
    }));
  } catch (error) {
    console.error('Error reading purchase history:', error);
    return [];
  }
};

const updatePurchaseHistoryInDB = async (itemName: string, purchasedAt: Date): Promise<void> => {
  try {
    const pool = getPool();
    
    // Check if item exists in history
    const [rows] = await pool.query(
      'SELECT * FROM purchase_history WHERE item_name = ?',
      [itemName.toLowerCase()]
    );

    const existing = (rows as any[])[0];

    if (existing) {
      const daysSinceLastPurchase = Math.floor(
        (purchasedAt.getTime() - new Date(existing.last_purchased).getTime()) / (1000 * 60 * 60 * 24)
      );

      let averageDaysBetween = existing.average_days_between;
      if (existing.frequency > 1) {
        const totalDays = averageDaysBetween * (existing.frequency - 1) + daysSinceLastPurchase;
        averageDaysBetween = totalDays / existing.frequency;
      } else {
        averageDaysBetween = daysSinceLastPurchase;
      }

      await pool.query(
        'UPDATE purchase_history SET last_purchased = ?, frequency = frequency + 1, average_days_between = ? WHERE item_name = ?',
        [purchasedAt, averageDaysBetween, itemName.toLowerCase()]
      );
    } else {
      await pool.query(
        'INSERT INTO purchase_history (item_name, last_purchased, frequency, average_days_between) VALUES (?, ?, 1, 0)',
        [itemName.toLowerCase(), purchasedAt]
      );
    }
  } catch (error) {
    console.error('Error updating purchase history:', error);
  }
};

export const clearPurchasedItemsFromDB = async (): Promise<void> => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM grocery_items WHERE is_purchased = TRUE');
  } catch (error) {
    console.error('Error clearing purchased items:', error);
  }
};

// Close database connection
export const closeDatabase = async (): Promise<void> => {
  if (pool) {
    await pool.end();
    pool = null;
  }
};

