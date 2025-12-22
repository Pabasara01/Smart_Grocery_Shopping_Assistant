# Smart Grocery Shopping Assistant 🇱🇰

An AI-powered grocery shopping assistant built with Next.js that helps users manage grocery lists, predict missing items, suggest healthier alternatives, and remind about expiring products. **Optimized for Sri Lankan groceries with culturally relevant healthier alternatives.**

## Features

### 1. Rule-based Reasoning System
The assistant uses intelligent rule-based reasoning to predict missing items:
- **Purchase History Analysis**: Tracks your buying patterns and suggests items you regularly purchase
  - Example: "You bought milk 6 days ago (usually every 7 days). Should I add it to your list again?"
- **Item Associations**: Suggests related items based on what's in your list
  - Example: "Since you're buying bread, would you like to add butter as well?"
- **Smart Suggestions**: Provides context-aware recommendations based on list size and purchase frequency

### 2. Healthier Alternatives Recommendation System
Recommends culturally appropriate healthier substitutions optimized for Sri Lankan groceries:
- **Rice Varieties**: White rice → Brown rice (kekulu haal) or Red rice (rathu haal)
- **Sweeteners**: Sugar → Kithul jaggery (kithul hakuru) or Coconut jaggery
- **Bread**: White bread → Brown bread or Whole wheat bread
- **Oils**: Refined coconut oil → Virgin coconut oil
- **Traditional Foods**: White kiribath → Red rice kiribath, White hoppers → Kurakkan hoppers
- **And 50+ more Sri Lankan food items with healthier alternatives!**

### 3. Expiration Reminders System
Intelligent expiration tracking based on purchase history:
- **Real-time Tracking**: Monitors items in your current list and purchase history
- **Smart Alerts**: Warns you 2-3 days before items expire
- **Expiration Database**: Includes expiration times for 25+ common grocery items
- **History-based Reminders**: Reminds about items purchased previously that may be expiring

## Getting Started

### Prerequisites
- Node.js 18+ installed
- MySQL 8.0+ installed and running

### Setup

1. Install dependencies:
```bash
npm install
```

2. Configure MySQL database:
   - Create a MySQL database (or use the default `grocery_assistant`)
   - Create a `.env.local` file in the root directory with your MySQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password_here
   DB_NAME=grocery_assistant
   ```

3. Run the development server:
```bash
npm run dev
```

4. The database tables will be automatically created on first run.

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

- Add items to your grocery list (e.g., `add white rice`, `add sugar`)
- The assistant will automatically suggest healthier alternatives when you add items
- Use `healthier` command to check alternatives for all items in your list
- Use `healthier [item]` to get alternatives for a specific item
- The assistant will automatically suggest items based on your purchase history
- Receive reminders about items that may be expiring

## Example Commands

### Adding Items
- `add white rice` - Adds white rice and suggests brown/red rice alternatives
- `add sugar` - Adds sugar and suggests kithul jaggery or coconut jaggery
- `add white bread` - Adds white bread and suggests brown/whole wheat bread
- `add milk` - Adds milk to your list

### Healthier Alternatives
- `healthier` - Check healthier alternatives for all items in your list
- `healthier white rice` - Get specific alternatives for white rice
- `healthier sugar` - Get alternatives for sugar

### Suggestions & Reminders
- `suggest` - Get intelligent suggestions for missing items based on:
  - Your purchase history (items you buy regularly)
  - Item associations (related items to what's in your list)
  - Common essentials (if your list is short)
- `reminders` - Check for expiring items from:
  - Current grocery list (purchased items)
  - Purchase history (items bought previously)

### List Management
- `list` - Show your current grocery list
- `remove [item]` - Remove an item from your list
- `help` - See all available commands

## Implementation Details

### Architecture
The system is built with a modular architecture:

1. **Rule-based Reasoning** (`lib/rule-based-reasoning.ts`)
   - Analyzes purchase history patterns
   - Suggests items based on buying frequency
   - Provides item association recommendations

2. **Healthier Alternatives** (`lib/healthier-alternatives.ts`)
   - Comprehensive database of 50+ items with alternatives
   - Pattern matching for flexible item recognition
   - Sri Lankan food-specific recommendations

3. **Expiration Reminders** (`lib/expiration-reminders.ts`)
   - Tracks expiration times for 25+ common items
   - Monitors both current list and purchase history
   - Provides timely warnings before expiration

4. **Data Store** (`lib/data-store.ts`)
   - MySQL database integration for persistent storage
   - Automatic purchase history tracking
   - Sample data initialization for demonstration

5. **MySQL Database** (`lib/mysql-db.ts`)
   - Connection pooling for efficient database access
   - Automatic table creation and schema management
   - Stores grocery items with buy dates and purchase dates
   - Tracks purchase history with frequency and patterns

6. **Assistant Logic** (`lib/assistant.ts`)
   - Command processing and parsing
   - Response generation
   - Integration of all subsystems

## Sri Lankan Food Items Supported

The system includes healthier alternatives for:
- Rice varieties (white, samba, etc.)
- Sweeteners (sugar, jaggery types)
- Oils (coconut oil, vegetable oil)
- Traditional foods (kiribath, hoppers, string hoppers, roti)
- Beverages (soda, packaged juices)
- Snacks and processed foods
- And many more common Sri Lankan grocery items!

