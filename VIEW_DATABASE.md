# How to View MySQL Database in Localhost

## Quick Fix: Check and Create Database

1. **First, create a `.env.local` file** in the root directory with your MySQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password_here
   DB_NAME=grocery_assistant
   ```
   
   **Note:** If you're using XAMPP, the password is usually empty:
   ```env
   DB_PASSWORD=
   ```

2. **Run the diagnostic script** to check your database:
   ```bash
   npm run check-db
   ```

3. **Start your application** to create tables and initialize data:
   ```bash
   npm run dev
   ```

## Viewing Your Database

### Option 1: phpMyAdmin (Recommended for XAMPP/WAMP users)

1. **If using XAMPP:**
   - Open XAMPP Control Panel
   - Make sure Apache and MySQL are running
   - Click "Admin" next to MySQL, or go to: http://localhost/phpmyadmin

2. **If using WAMP:**
   - Open WAMP Control Panel
   - Make sure services are running (green icon)
   - Click "phpMyAdmin" or go to: http://localhost/phpmyadmin

3. **Login:**
   - Username: `root`
   - Password: (leave empty if using XAMPP, or your MySQL password)

4. **Find your database:**
   - Look for `grocery_assistant` in the left sidebar
   - Click on it to see tables: `grocery_items` and `purchase_history`

### Option 2: MySQL Workbench

1. **Download MySQL Workbench** (if not installed):
   - https://dev.mysql.com/downloads/workbench/

2. **Create a new connection:**
   - Click the "+" icon to add a new connection
   - Connection Name: `Local MySQL`
   - Hostname: `localhost` or `127.0.0.1`
   - Port: `3306`
   - Username: `root`
   - Password: (your MySQL password, or leave empty for XAMPP)
   - Click "Test Connection" to verify
   - Click "OK" to save

3. **Connect and view:**
   - Double-click your connection to connect
   - In the left sidebar, expand "Schemas"
   - Find and expand `grocery_assistant`
   - Expand "Tables" to see `grocery_items` and `purchase_history`
   - Right-click a table and select "Select Rows" to view data

### Option 3: Command Line (MySQL CLI)

1. **Find MySQL installation:**
   - XAMPP: `C:\xampp\mysql\bin\mysql.exe`
   - WAMP: `C:\wamp64\bin\mysql\mysql8.x.x\bin\mysql.exe`
   - Standalone MySQL: Usually in `C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe`

2. **Connect:**
   ```bash
   # For XAMPP (no password):
   C:\xampp\mysql\bin\mysql.exe -u root
   
   # For MySQL with password:
   C:\xampp\mysql\bin\mysql.exe -u root -p
   ```

3. **View databases and tables:**
   ```sql
   SHOW DATABASES;
   USE grocery_assistant;
   SHOW TABLES;
   SELECT * FROM grocery_items;
   SELECT * FROM purchase_history;
   ```

### Option 4: VS Code Extension

1. **Install MySQL extension:**
   - Open VS Code Extensions (Ctrl+Shift+X)
   - Search for "MySQL" by Jun Han
   - Install it

2. **Add connection:**
   - Click the MySQL icon in the sidebar
   - Click "+" to add connection
   - Enter connection details:
     - Host: `localhost`
     - Port: `3306`
     - User: `root`
     - Password: (your password or empty)
     - Database: `grocery_assistant`

3. **Browse database:**
   - Expand your connection in the sidebar
   - Navigate to `grocery_assistant` > Tables
   - Click on tables to view data

## Troubleshooting

### Database Not Showing in phpMyAdmin

**Problem:** Database `grocery_assistant` doesn't appear in phpMyAdmin

**Solutions:**
1. **Database hasn't been created yet:**
   - Run: `npm run check-db` to create it
   - Or start your app: `npm run dev` (it will create the database automatically)

2. **Wrong credentials:**
   - Check your `.env.local` file
   - Make sure username and password match your MySQL setup

3. **MySQL not running:**
   - Check XAMPP/WAMP Control Panel
   - Make sure MySQL service is running (green/started)

### Connection Refused Error

**Problem:** Can't connect to MySQL on port 3306

**Solutions:**
1. **Check if MySQL is running:**
   ```powershell
   netstat -an | Select-String "3306"
   ```
   Should show `LISTENING` status

2. **Start MySQL service:**
   - XAMPP: Click "Start" next to MySQL
   - WAMP: Click the WAMP icon and ensure MySQL is running
   - Standalone: `net start MySQL80` (run as Administrator)

### Access Denied Error

**Problem:** "Access denied for user 'root'@'localhost'"

**Solutions:**
1. **Check password in `.env.local`:**
   - If using XAMPP, password should be empty: `DB_PASSWORD=`
   - If using standalone MySQL, use the password you set during installation

2. **Reset MySQL password** (if needed):
   - Follow MySQL password reset procedure
   - Or reinstall MySQL/XAMPP

## Quick Test

Run this command to quickly test your setup:

```bash
npm run check-db
```

This will:
- ✅ Test MySQL connection
- ✅ Check if database exists
- ✅ Create database if missing
- ✅ Show existing tables and data
- ✅ Provide next steps

## Still Having Issues?

1. **Check MySQL is running:**
   ```powershell
   Get-Service -Name MySQL*
   netstat -an | Select-String "3306"
   ```

2. **Verify `.env.local` exists and has correct values**

3. **Check application logs** when running `npm run dev` for connection errors

4. **Try creating database manually:**
   - Connect to MySQL (via phpMyAdmin or command line)
   - Run: `CREATE DATABASE grocery_assistant;`
   - Then run: `npm run dev` to create tables

