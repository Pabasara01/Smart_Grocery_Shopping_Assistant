# Smart Grocery Shopping Assistant 🇱🇰

An AI-powered grocery shopping assistant built with Next.js that helps users manage grocery lists, predict missing items, suggest healthier alternatives, and remind about expiring products. **Optimized for Sri Lankan groceries with culturally relevant healthier alternatives.**

## Features

- **Rule-based Reasoning**: Suggests items based on purchase history (e.g., "You bought milk last week, should I add it again?")
- **Sri Lankan Healthier Alternatives**: Recommends culturally appropriate healthier substitutions:
  - White rice → Brown rice (kekulu haal) or Red rice (rathu haal)
  - Sugar → Kithul jaggery (kithul hakuru) or Coconut jaggery
  - White bread → Brown bread or Whole wheat bread
  - Refined coconut oil → Virgin coconut oil
  - And many more Sri Lankan food items!
- **Expiration Reminders**: Alerts users about items that may be expiring based on purchase history

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

- Add items to your grocery list (e.g., `add white rice`, `add sugar`)
- The assistant will automatically suggest healthier alternatives when you add items
- Use `healthier` command to check alternatives for all items in your list
- Use `healthier [item]` to get alternatives for a specific item
- The assistant will automatically suggest items based on your purchase history
- Receive reminders about items that may be expiring

## Example Commands

- `add white rice` - Will suggest brown rice or red rice
- `add sugar` - Will suggest kithul jaggery or coconut jaggery
- `add white bread` - Will suggest brown bread or whole wheat bread
- `healthier` - Check healthier alternatives for all items in your list
- `healthier white rice` - Get specific alternatives for white rice
- `suggest` - Get suggestions for missing items
- `reminders` - Check for expiring items
- `help` - See all available commands

## Sri Lankan Food Items Supported

The system includes healthier alternatives for:
- Rice varieties (white, samba, etc.)
- Sweeteners (sugar, jaggery types)
- Oils (coconut oil, vegetable oil)
- Traditional foods (kiribath, hoppers, string hoppers, roti)
- Beverages (soda, packaged juices)
- Snacks and processed foods
- And many more common Sri Lankan grocery items!

