import { normalizeName } from "./grocery-utils";

/**
 * Multi-word phrases checked BEFORE single words so lookalikes
 * (e.g., "chicken broth", "ice cream", "soy sauce", "olive oil")
 * land in the right store section.
 */
const PHRASE_RULES: Array<[string, string]> = [
  // Household
  ["paper towel", "Household"],
  ["toilet paper", "Household"],
  ["trash bag", "Household"],
  ["garbage bag", "Household"],
  ["ziploc", "Household"],
  ["freezer bag", "Household"],
  ["sandwich bag", "Household"],
  ["aluminum foil", "Household"],
  ["tin foil", "Household"],
  ["parchment paper", "Household"],
  ["wax paper", "Household"],
  ["plastic wrap", "Household"],
  ["saran wrap", "Household"],
  ["dish soap", "Household"],
  ["dishwasher pod", "Household"],
  ["laundry detergent", "Household"],
  ["dryer sheet", "Household"],
  ["hand soap", "Household"],
  ["paper plate", "Household"],
  ["napkin", "Household"],
  ["sponge", "Household"],
  ["clorox", "Household"],
  ["bleach", "Household"],
  ["windex", "Household"],
  ["cleaning spray", "Household"],
  ["cat litter", "Household"],
  ["dog food", "Household"],
  ["pet food", "Household"],
  ["diaper", "Household"],
  ["baby wipe", "Household"],

  // Pantry lookalikes (must beat Meat/Produce/Dairy single words)
  ["chicken broth", "Pantry"],
  ["chicken stock", "Pantry"],
  ["beef broth", "Pantry"],
  ["beef stock", "Pantry"],
  ["vegetable broth", "Pantry"],
  ["vegetable stock", "Pantry"],
  ["bone broth", "Pantry"],
  ["tomato paste", "Pantry"],
  ["tomato sauce", "Pantry"],
  ["crushed tomato", "Pantry"],
  ["diced tomato", "Pantry"],
  ["marinara", "Pantry"],
  ["pasta sauce", "Pantry"],
  ["pizza sauce", "Pantry"],
  ["coconut milk", "Pantry"],
  ["condensed milk", "Pantry"],
  ["evaporated milk", "Pantry"],
  ["peanut butter", "Pantry"],
  ["almond butter", "Pantry"],
  ["apple cider", "Pantry"],
  ["olive oil", "Pantry"],
  ["vegetable oil", "Pantry"],
  ["canola oil", "Pantry"],
  ["avocado oil", "Pantry"],
  ["sesame oil", "Pantry"],
  ["coconut oil", "Pantry"],
  ["cooking spray", "Pantry"],
  ["maple syrup", "Pantry"],
  ["brown sugar", "Pantry"],
  ["powdered sugar", "Pantry"],
  ["baking soda", "Pantry"],
  ["baking powder", "Pantry"],
  ["corn starch", "Pantry"],
  ["cornstarch", "Pantry"],
  ["vanilla extract", "Pantry"],
  ["chocolate chip", "Pantry"],
  ["black bean", "Pantry"],
  ["kidney bean", "Pantry"],
  ["pinto bean", "Pantry"],
  ["garbanzo", "Pantry"],
  ["chickpea", "Pantry"],
  ["refried bean", "Pantry"],
  ["canned tuna", "Pantry"],
  ["canned corn", "Pantry"],
  ["tortilla chip", "Pantry"],
  ["potato chip", "Pantry"],
  ["panko", "Pantry"],
  ["breadcrumb", "Pantry"],
  ["bread crumb", "Pantry"],

  // Spices & Condiments phrases
  ["soy sauce", "Spices & Condiments"],
  ["worcestershire", "Spices & Condiments"],
  ["hot sauce", "Spices & Condiments"],
  ["bbq sauce", "Spices & Condiments"],
  ["barbecue sauce", "Spices & Condiments"],
  ["fish sauce", "Spices & Condiments"],
  ["oyster sauce", "Spices & Condiments"],
  ["hoisin", "Spices & Condiments"],
  ["teriyaki", "Spices & Condiments"],
  ["buffalo sauce", "Spices & Condiments"],
  ["ranch dressing", "Spices & Condiments"],
  ["salad dressing", "Spices & Condiments"],
  ["vinaigrette", "Spices & Condiments"],
  ["italian seasoning", "Spices & Condiments"],
  ["taco seasoning", "Spices & Condiments"],
  ["garlic powder", "Spices & Condiments"],
  ["onion powder", "Spices & Condiments"],
  ["chili powder", "Spices & Condiments"],
  ["curry powder", "Spices & Condiments"],
  ["red pepper flake", "Spices & Condiments"],
  ["black pepper", "Spices & Condiments"],
  ["bay leaf", "Spices & Condiments"],
  ["bay leaves", "Spices & Condiments"],
  ["apple cider vinegar", "Spices & Condiments"],
  ["balsamic vinegar", "Spices & Condiments"],
  ["rice vinegar", "Spices & Condiments"],
  ["white vinegar", "Spices & Condiments"],
  ["dijon mustard", "Spices & Condiments"],
  ["yellow mustard", "Spices & Condiments"],

  // Frozen phrases
  ["ice cream", "Frozen"],
  ["frozen ", "Frozen"],
  ["tater tot", "Frozen"],
  ["french fri", "Frozen"],
  ["hash brown", "Frozen"],
  ["waffle", "Frozen"],
  ["edamame", "Frozen"],
  ["popsicle", "Frozen"],
  ["cool whip", "Frozen"],

  // Dairy & Eggs phrases
  ["cream cheese", "Dairy & Eggs"],
  ["sour cream", "Dairy & Eggs"],
  ["heavy cream", "Dairy & Eggs"],
  ["whipping cream", "Dairy & Eggs"],
  ["half and half", "Dairy & Eggs"],
  ["half & half", "Dairy & Eggs"],
  ["cottage cheese", "Dairy & Eggs"],
  ["greek yogurt", "Dairy & Eggs"],
  ["almond milk", "Dairy & Eggs"],
  ["oat milk", "Dairy & Eggs"],
  ["soy milk", "Dairy & Eggs"],
  ["egg white", "Dairy & Eggs"],

  // Meat & Seafood phrases
  ["ground beef", "Meat & Seafood"],
  ["ground turkey", "Meat & Seafood"],
  ["ground pork", "Meat & Seafood"],
  ["ground chicken", "Meat & Seafood"],
  ["chicken breast", "Meat & Seafood"],
  ["chicken thigh", "Meat & Seafood"],
  ["chicken wing", "Meat & Seafood"],
  ["pork chop", "Meat & Seafood"],
  ["pork loin", "Meat & Seafood"],
  ["pork tenderloin", "Meat & Seafood"],
  ["ribeye", "Meat & Seafood"],
  ["sirloin", "Meat & Seafood"],
  ["flank steak", "Meat & Seafood"],
  ["chuck roast", "Meat & Seafood"],
  ["deli meat", "Meat & Seafood"],
  ["lunch meat", "Meat & Seafood"],
  ["hot dog", "Meat & Seafood"],
  ["crab cake", "Meat & Seafood"],

  // Bakery phrases
  ["flour tortilla", "Bakery"],
  ["corn tortilla", "Bakery"],
  ["hamburger bun", "Bakery"],
  ["hot dog bun", "Bakery"],
  ["english muffin", "Bakery"],
  ["pizza dough", "Bakery"],
  ["garlic bread", "Bakery"],
  ["sourdough", "Bakery"],
  ["french bread", "Bakery"],
  ["dinner roll", "Bakery"],

  // Produce phrases
  ["green onion", "Produce"],
  ["spring onion", "Produce"],
  ["red onion", "Produce"],
  ["yellow onion", "Produce"],
  ["white onion", "Produce"],
  ["sweet potato", "Produce"],
  ["bell pepper", "Produce"],
  ["jalapeno", "Produce"],
  ["jalapeño", "Produce"],
  ["green bean", "Produce"],
  ["brussels sprout", "Produce"],
  ["brussel sprout", "Produce"],
  ["cherry tomato", "Produce"],
  ["roma tomato", "Produce"],
  ["fresh basil", "Produce"],
  ["fresh parsley", "Produce"],
  ["fresh cilantro", "Produce"],
  ["fresh thyme", "Produce"],
  ["fresh rosemary", "Produce"],
  ["fresh dill", "Produce"],
  ["fresh mint", "Produce"],
  ["salad mix", "Produce"],
  ["spring mix", "Produce"],
  ["baby spinach", "Produce"],
];

const KEYWORD_RULES: Record<string, string[]> = {
  Produce: [
    "apple", "apples", "avocado", "avocados", "banana", "bananas", "basil",
    "berries", "berry", "blackberry", "blackberries", "blueberry", "blueberries",
    "broccoli", "cabbage", "cantaloupe", "carrot", "carrots", "cauliflower",
    "celery", "cherries", "cherry", "chive", "chives", "cilantro", "clementine",
    "coleslaw", "corn", "cucumber", "cucumbers", "dill", "eggplant", "fennel",
    "garlic", "ginger", "grape", "grapes", "grapefruit", "greens", "herb",
    "herbs", "kale", "kiwi", "leek", "leeks", "lemon", "lemons", "lettuce",
    "lime", "limes", "mango", "melon", "mint", "mushroom", "mushrooms",
    "nectarine", "onion", "onions", "orange", "oranges", "parsley", "peach",
    "peaches", "pear", "pears", "peas", "pepper", "peppers", "pineapple",
    "plum", "potato", "potatoes", "radish", "raspberry", "raspberries",
    "romaine", "rosemary", "sage", "scallion", "scallions", "shallot",
    "shallots", "spinach", "squash", "strawberry", "strawberries", "thyme",
    "tomato", "tomatoes", "watermelon", "zucchini", "arugula", "asparagus",
    "beet", "beets", "bok choy", "jalapenos", "serrano", "poblano",
  ],
  "Meat & Seafood": [
    "bacon", "beef", "brisket", "burger", "burgers", "catfish", "chicken",
    "chorizo", "clam", "clams", "cod", "crab", "duck", "filet", "fish",
    "halibut", "ham", "kielbasa", "lamb", "lobster", "mahi", "meatball",
    "meatballs", "mussel", "mussels", "pancetta", "pastrami", "pepperoni",
    "pork", "prawn", "prawns", "prosciutto", "ribs", "roast", "salami",
    "salmon", "sausage", "sausages", "scallop", "scallops", "shrimp", "steak",
    "steaks", "tenderloin", "tilapia", "trout", "tuna", "turkey", "veal",
    "venison", "wings",
  ],
  "Dairy & Eggs": [
    "brie", "butter", "buttermilk", "cheddar", "cheese", "colby", "cream",
    "creamer", "egg", "eggs", "feta", "ghee", "goat cheese", "gouda",
    "gruyere", "havarti", "kefir", "margarine", "mascarpone", "milk",
    "monterey", "mozzarella", "muenster", "parmesan", "parmigiano",
    "pecorino", "provolone", "queso", "ricotta", "swiss", "yogurt",
  ],
  Bakery: [
    "bagel", "bagels", "baguette", "biscuit", "biscuits", "bread", "brioche",
    "bun", "buns", "ciabatta", "croissant", "croissants", "crouton",
    "croutons", "flatbread", "focaccia", "loaf", "muffin", "muffins", "naan",
    "pita", "roll", "rolls", "sub", "tortilla", "tortillas", "wrap", "wraps",
  ],
  Frozen: [
    "fries", "gelato", "nuggets", "peas", "pizza", "sherbet", "sorbet",
    "tots", "waffles",
  ],
  "Spices & Condiments": [
    "adobo", "aioli", "allspice", "basil", "cardamom", "cayenne", "chili",
    "chutney", "cinnamon", "clove", "cloves", "coriander", "cumin", "curry",
    "dill", "dressing", "garam", "gochujang", "harissa", "horseradish",
    "ketchup", "mayo", "mayonnaise", "miso", "mustard", "nutmeg", "old bay",
    "oregano", "paprika", "peppercorn", "pesto", "pickle", "pickles",
    "relish", "saffron", "salsa", "salt", "seasoning", "sriracha", "tabasco",
    "tahini", "tajin", "tarragon", "turmeric", "vinegar", "wasabi",
  ],
  Pantry: [
    "almond", "almonds", "barley", "bean", "beans", "bouillon", "broth",
    "cacao", "capers", "cashew", "cashews", "cereal", "chia", "chips",
    "chocolate", "cocoa", "coffee", "cornmeal", "couscous", "cracker",
    "crackers", "cranberries", "farro", "flour", "granola", "grits", "honey",
    "jam", "jelly", "lentil", "lentils", "macaroni", "noodle", "noodles",
    "oat", "oatmeal", "oats", "oil", "olive", "olives", "orzo", "pasta",
    "peanut", "peanuts", "pecan", "pecans", "penne", "pine nut", "pistachio",
    "popcorn", "pretzel", "pretzels", "quinoa", "raisin", "raisins", "ramen",
    "rice", "rigatoni", "rotini", "sauce", "seed", "seeds", "spaghetti",
    "stock", "sugar", "syrup", "tea", "walnut", "walnuts", "yeast",
  ],
  Household: [
    "battery", "batteries", "cleaner", "detergent", "foil", "napkins",
    "shampoo", "soap", "sponges", "tissue", "tissues", "toothpaste",
    "wipes", "ziplock",
  ],
};

// Pre-build a fast lookup map for single words
const WORD_TO_AISLE = new Map<string, string>();
for (const [aisle, words] of Object.entries(KEYWORD_RULES)) {
  for (const word of words) {
    if (!WORD_TO_AISLE.has(word)) {
      WORD_TO_AISLE.set(word, aisle);
    }
  }
}

/**
 * Predict the store aisle for an item name:
 * 1. Exact match in shared Supabase `learnedAisles` memory
 * 2. Multi-word phrase rules (handles "chicken broth", "ice cream", etc.)
 * 3. Single-word token match
 * 4. Fallback to "Pantry"
 */
export function guessAisle(
  rawName: string,
  learnedAisles?: Record<string, string>
): string {
  const norm = normalizeName(rawName);
  if (!norm) return "Pantry";

  // 1. Learned household memory takes highest precedence
  if (learnedAisles && learnedAisles[norm]) {
    return learnedAisles[norm];
  }

  // 2. Multi-word phrase rules
  for (const [phrase, aisle] of PHRASE_RULES) {
    if (norm.includes(phrase)) {
      return aisle;
    }
  }

  // 3. Individual word matches (check right-to-left too so "shredded cheddar cheese" hits "cheese"/"cheddar")
  const tokens = norm.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  for (let i = tokens.length - 1; i >= 0; i--) {
    const token = tokens[i];
    const hit = WORD_TO_AISLE.get(token);
    if (hit) return hit;
    // Simple singularization fallback (e.g., "avocados" -> "avocado")
    if (token.endsWith("s") && token.length > 3) {
      const singular = token.slice(0, -1);
      const singHit = WORD_TO_AISLE.get(singular);
      if (singHit) return singHit;
    }
  }

  return "Pantry";
}
