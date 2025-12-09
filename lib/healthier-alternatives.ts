import { AssistantResponse } from '@/types';

// Healthier alternatives database - Sri Lanka specific
const healthierAlternatives: Record<string, { alternative: string; reason: string }> = {
  // Rice and Grains
  'white rice': { alternative: 'brown rice (kekulu haal)', reason: 'Brown rice has more fiber, vitamins, and minerals. Kekulu haal is a traditional Sri Lankan healthier option' },
  'samba rice': { alternative: 'red rice (rathu haal)', reason: 'Red rice is rich in antioxidants and has more fiber than white samba rice' },
  'white bread': { alternative: 'brown bread or whole wheat bread', reason: 'Brown bread has more fiber, B vitamins, and nutrients compared to white bread' },
  'refined flour': { alternative: 'whole wheat flour (atta)', reason: 'Whole wheat flour retains the bran and germ, providing more fiber and nutrients' },
  'maida': { alternative: 'whole wheat flour', reason: 'Whole wheat flour is less processed and contains more fiber and protein' },
  
  // Sweeteners
  'sugar': { alternative: 'kithul jaggery (kithul hakuru)', reason: 'Kithul jaggery is a natural sweetener with minerals like iron and calcium, and has a lower glycemic index' },
  'white sugar': { alternative: 'coconut jaggery or kithul jaggery', reason: 'Jaggery is unrefined and contains minerals, making it a healthier alternative to white sugar' },
  'refined sugar': { alternative: 'palm jaggery (thal hakuru)', reason: 'Palm jaggery is natural, unrefined, and contains essential minerals' },
  
  // Oils and Fats
  'refined coconut oil': { alternative: 'virgin coconut oil', reason: 'Virgin coconut oil is less processed and retains more antioxidants and nutrients' },
  'vegetable oil': { alternative: 'coconut oil or sesame oil', reason: 'Coconut oil has medium-chain triglycerides, and sesame oil contains healthy fats and antioxidants' },
  'butter': { alternative: 'coconut oil or ghee', reason: 'Coconut oil has healthy MCTs, and ghee (clarified butter) has higher smoke point and is lactose-free' },
  'margarine': { alternative: 'coconut oil', reason: 'Coconut oil is natural and doesn\'t contain trans fats like margarine' },
  
  // Dairy
  'full cream milk': { alternative: 'skimmed milk or low-fat milk', reason: 'Skimmed milk has less saturated fat while maintaining protein and calcium content' },
  'whole milk': { alternative: 'skimmed milk', reason: 'Skimmed milk reduces saturated fat intake while keeping essential nutrients' },
  'condensed milk': { alternative: 'fresh milk with natural sweetener', reason: 'Fresh milk with jaggery or honey is less processed and has fewer additives' },
  
  // Snacks and Processed Foods
  'potato chips': { alternative: 'roasted chickpeas (kadala) or roasted peanuts', reason: 'Roasted legumes provide protein and fiber with less unhealthy fats' },
  'biscuits': { alternative: 'oats biscuits or whole grain crackers', reason: 'Whole grain options provide more fiber and nutrients' },
  'instant noodles': { alternative: 'rice noodles (string hoppers) or whole wheat noodles', reason: 'Less processed options with fewer preservatives and additives' },
  'fried snacks': { alternative: 'steamed or baked alternatives', reason: 'Steaming or baking reduces oil content and preserves nutrients' },
  
  // Beverages
  'soda': { alternative: 'king coconut (thambili) or fresh fruit juice', reason: 'Thambili is natural, hydrating, and rich in electrolytes without added sugar' },
  'soft drinks': { alternative: 'beli mal (wood apple) juice or lime juice', reason: 'Natural fruit juices provide vitamins and antioxidants without artificial additives' },
  'packaged juice': { alternative: 'fresh fruit juice or king coconut water', reason: 'Fresh juices have no preservatives and retain natural vitamins' },
  'energy drinks': { alternative: 'coconut water or herbal tea', reason: 'Natural alternatives provide hydration and energy without artificial stimulants' },
  
  // Condiments and Sauces
  'mayonnaise': { alternative: 'curd (yogurt) or coconut milk', reason: 'Curd provides probiotics and protein, coconut milk adds flavor with healthy fats' },
  'processed cheese': { alternative: 'fresh cheese or paneer', reason: 'Fresh cheese is less processed and contains fewer preservatives' },
  'soy sauce': { alternative: 'coconut aminos or reduced-sodium soy sauce', reason: 'Lower sodium alternatives reduce salt intake' },
  
  // Meat and Protein
  'processed meat': { alternative: 'fresh fish or chicken', reason: 'Fresh protein sources are less processed and contain fewer preservatives' },
  'sausages': { alternative: 'fresh fish (balaya, thalapath) or chicken', reason: 'Fresh protein is healthier than processed meats with additives' },
  'canned fish': { alternative: 'fresh fish', reason: 'Fresh fish has no preservatives and retains more nutrients' },
  
  // Vegetables
  'canned vegetables': { alternative: 'fresh local vegetables', reason: 'Fresh vegetables retain more nutrients and have no preservatives' },
  'frozen vegetables': { alternative: 'fresh seasonal vegetables', reason: 'Fresh vegetables from local markets are more nutritious and support local farmers' },
  
  // Traditional Sri Lankan Items
  'kiribath (white)': { alternative: 'kiribath with red rice', reason: 'Red rice kiribath provides more fiber and antioxidants' },
  'roti (white flour)': { alternative: 'whole wheat roti or kurakkan roti', reason: 'Whole grain rotis provide more fiber and nutrients' },
  'string hoppers (white)': { alternative: 'whole wheat string hoppers or red rice string hoppers', reason: 'Whole grain versions offer more nutritional value' },
  'hoppers (white)': { alternative: 'kurakkan hoppers or whole wheat hoppers', reason: 'Millet or whole wheat hoppers are richer in fiber and minerals' },
};

export const suggestHealthierAlternatives = (itemName: string): AssistantResponse | null => {
  const lowerName = itemName.toLowerCase().trim();
  
  // Check for exact match first
  if (healthierAlternatives[lowerName]) {
    const alt = healthierAlternatives[lowerName];
    return {
      type: 'alternative',
      message: `💚 Healthier Alternative: Consider "${alt.alternative}" instead of "${itemName}". ${alt.reason}`,
      data: {
        original: itemName,
        alternative: alt.alternative,
        reason: alt.reason,
      },
    };
  }
  
  // Check for partial matches with priority (longer matches first)
  const sortedEntries = Object.entries(healthierAlternatives).sort((a, b) => b[0].length - a[0].length);
  
  for (const [original, alt] of sortedEntries) {
    // Check if the item name contains the original or vice versa
    if (lowerName.includes(original) || original.includes(lowerName)) {
      // Additional check: make sure it's a meaningful match (not just a single letter)
      if (original.length >= 3 || lowerName.length >= 3) {
        return {
          type: 'alternative',
          message: `💚 Healthier Alternative: Consider "${alt.alternative}" instead of "${itemName}". ${alt.reason}`,
          data: {
            original: itemName,
            alternative: alt.alternative,
            reason: alt.reason,
          },
        };
      }
    }
  }
  
  // Special handling for common Sri Lankan food patterns
  const sriLankanPatterns: Array<{ pattern: RegExp; alternative: string; reason: string }> = [
    { pattern: /white\s+rice|suda\s+haal/i, alternative: 'brown rice (kekulu haal) or red rice (rathu haal)', reason: 'Brown and red rice have more fiber, vitamins, and minerals than white rice' },
    { pattern: /white\s+bread/i, alternative: 'brown bread or whole wheat bread', reason: 'Brown bread contains more fiber and essential nutrients' },
    { pattern: /refined\s+(sugar|flour|oil)/i, alternative: 'unrefined or whole grain alternatives', reason: 'Unrefined options retain more natural nutrients and fiber' },
    { pattern: /fried\s+(.*)/i, alternative: 'steamed or baked version', reason: 'Steaming or baking reduces oil content and preserves nutrients' },
    { pattern: /canned\s+(.*)/i, alternative: 'fresh alternative', reason: 'Fresh options have no preservatives and retain more nutrients' },
    { pattern: /processed\s+(.*)/i, alternative: 'fresh alternative', reason: 'Fresh foods are less processed and contain fewer additives' },
  ];
  
  for (const { pattern, alternative, reason } of sriLankanPatterns) {
    if (pattern.test(itemName)) {
      return {
        type: 'alternative',
        message: `💚 Healthier Alternative: Consider "${alternative}" instead of "${itemName}". ${reason}`,
        data: {
          original: itemName,
          alternative,
          reason,
        },
      };
    }
  }
  
  return null;
};

export const getAllHealthierAlternatives = (): typeof healthierAlternatives => {
  return healthierAlternatives;
};

// Get all alternatives for a specific item (including partial matches)
export const getAllAlternativesForItem = (itemName: string): Array<{ alternative: string; reason: string }> => {
  const lowerName = itemName.toLowerCase().trim();
  const alternatives: Array<{ alternative: string; reason: string }> = [];
  
  // Check exact match
  if (healthierAlternatives[lowerName]) {
    alternatives.push(healthierAlternatives[lowerName]);
  }
  
  // Check partial matches
  for (const [original, alt] of Object.entries(healthierAlternatives)) {
    if (lowerName.includes(original) || original.includes(lowerName)) {
      if (!alternatives.some(a => a.alternative === alt.alternative)) {
        alternatives.push(alt);
      }
    }
  }
  
  return alternatives;
};

// Get Sri Lankan specific recommendations
export const getSriLankanRecommendations = (): Array<{ original: string; alternative: string; reason: string }> => {
  return Object.entries(healthierAlternatives)
    .filter(([original]) => {
      const lower = original.toLowerCase();
      return lower.includes('rice') || 
             lower.includes('jaggery') || 
             lower.includes('hakuru') || 
             lower.includes('haal') ||
             lower.includes('kiribath') ||
             lower.includes('hoppers') ||
             lower.includes('roti') ||
             lower.includes('thambili') ||
             lower.includes('kithul') ||
             lower.includes('coconut');
    })
    .map(([original, alt]) => ({
      original,
      alternative: alt.alternative,
      reason: alt.reason,
    }));
};

