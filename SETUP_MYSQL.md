# MySQL Database Setup Guide

## Prerequisites
- MySQL 8.0+ installed and running
- MySQL server accessible on your machine

## Step 1: Update Database Credentials

Edit the `.env.local` file in the root directory and update the `DB_PASSWORD` with your MySQL root password:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_mysql_password_here
DB_NAME=grocery_assistant
```

## Step 2: Verify MySQL is Running

### Windows:
```powershell
# Check if MySQL service is running
Get-Service -Name MySQL*

# Or start MySQL service if needed
Start-Service -Name MySQL80
```

### Alternative: Test MySQL Connection
You can test the connection using MySQL command line:
```bash
mysql -u root -p
```

## Step 3: Start the Application

```bash
npm run dev
```

The application will automatically:
- Create the database `grocery_assistant` if it doesn't exist
- Create the required tables (`grocery_items` and `purchase_history`)
- Initialize sample data on first run

## Step 4: Verify Database Setup

After starting the application, check the console for any database connection errors. If everything is set up correctly, you should see:
- No database connection errors
- The application loads successfully
- Sample purchase history data is available

## Troubleshooting

### Connection Refused Error
- Make sure MySQL server is running
- Verify the port (default: 3306) is correct
- Check firewall settings

### Access Denied Error
- Verify your MySQL username and password in `.env.local`
- Make sure the MySQL user has permission to create databases

### Database Already Exists
- The application will use the existing database
- Tables will be created if they don't exist
- No data will be lost

## Database Schema

### grocery_items Table
- `id` - Unique identifier (VARCHAR)
- `name` - Item name (VARCHAR)
- `category` - Item category (VARCHAR)
- `added_at` - Date when item was added (DATETIME)
- `purchased_at` - Date when item was purchased (DATETIME, nullable)
- `expires_in` - Expiration days (INT, nullable)
- `is_purchased` - Purchase status (BOOLEAN)
- `created_at` - Record creation timestamp
- `updated_at` - Record update timestamp

### purchase_history Table
- `id` - Auto-increment primary key
- `item_name` - Name of the item (VARCHAR, unique)
- `last_purchased` - Date of last purchase (DATETIME)
- `frequency` - Number of times purchased (INT)
- `average_days_between` - Average days between purchases (DECIMAL)
- `created_at` - Record creation timestamp
- `updated_at` - Record update timestamp

