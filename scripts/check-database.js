const mysql = require('mysql2/promise');

// Database configuration - matches lib/mysql-db.ts
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'grocery_assistant',
};

async function checkDatabase() {
  console.log('🔍 Checking MySQL Database Connection...\n');
  console.log('Configuration:');
  console.log(`  Host: ${dbConfig.host}`);
  console.log(`  Port: ${dbConfig.port}`);
  console.log(`  User: ${dbConfig.user}`);
  console.log(`  Database: ${dbConfig.database}`);
  console.log(`  Password: ${dbConfig.password ? '***' : '(empty)'}\n`);

  try {
    // First, try to connect without specifying database
    console.log('1. Testing connection to MySQL server...');
    const connection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
    });
    console.log('   ✅ Connected to MySQL server successfully!\n');

    // Check if database exists
    console.log('2. Checking if database exists...');
    const [databases] = await connection.query('SHOW DATABASES');
    const dbExists = databases.some((db) => db.Database === dbConfig.database);
    
    if (dbExists) {
      console.log(`   ✅ Database "${dbConfig.database}" exists!\n`);
      
      // Connect to the database and check tables
      await connection.end();
      const dbConnection = await mysql.createConnection(dbConfig);
      
      console.log('3. Checking tables...');
      const [tables] = await dbConnection.query('SHOW TABLES');
      console.log(`   ✅ Found ${tables.length} table(s):`);
      tables.forEach((table) => {
        const tableName = Object.values(table)[0];
        console.log(`      - ${tableName}`);
      });
      
      // Check table data
      if (tables.length > 0) {
        console.log('\n4. Checking table data...');
        for (const table of tables) {
          const tableName = Object.values(table)[0];
          const [rows] = await dbConnection.query(`SELECT COUNT(*) as count FROM ${tableName}`);
          console.log(`   ${tableName}: ${rows[0].count} row(s)`);
        }
      }
      
      await dbConnection.end();
      console.log('\n✅ Database is set up correctly!');
      console.log('\n📋 To view your database:');
      console.log('   - phpMyAdmin: http://localhost/phpmyadmin');
      console.log('   - MySQL Workbench: Connect to localhost:3306');
      console.log('   - Command line: mysql -u root -p');
    } else {
      console.log(`   ⚠️  Database "${dbConfig.database}" does not exist yet.\n`);
      console.log('3. Creating database...');
      await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
      console.log(`   ✅ Database "${dbConfig.database}" created!\n`);
      console.log('   ℹ️  Run "npm run dev" to create tables and initialize data.');
      await connection.end();
    }
  } catch (error) {
    console.error('\n❌ Error connecting to MySQL:');
    console.error(`   ${error.message}\n`);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Solution: Make sure MySQL server is running.');
      console.log('   - Check XAMPP/WAMP Control Panel');
      console.log('   - Or run: net start MySQL80');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('💡 Solution: Check your MySQL username and password.');
      console.log('   - Create a .env.local file with:');
      console.log('     DB_USER=root');
      console.log('     DB_PASSWORD=your_password');
    } else {
      console.log('💡 Check your .env.local file configuration.');
    }
    process.exit(1);
  }
}

checkDatabase();

