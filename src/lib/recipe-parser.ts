import { COMMON_UNITS, MEAL_TYPES, PROTEINS } from "./types";

export interface ImportedIngredient {
  name: string;
  quantity: number | null;
  unit: string;
  notes: string;
}

export interface ImportedRecipeData {
  title: string;
  description: string;
  meal_type: string;
  protein: string;
  prep_minutes: number;
  cook_minutes: number;
  servings: number;
  tags: string[];
  image_url: string;
  source_url: string;
  ingredients: ImportedIngredient[];
  instructions: string[];
}

const UNICODE_FRACTIONS: Record<string, string> = {
  "¼": " 1/4",
  "½": " 1/2",
  "¾": " 3/4",
  "⅐": " 1/7",
  "⅑": " 1/9",
  "⅒": " 1/10",
  "⅓": " 1/3",
  "⅔": " 2/3",
  "⅕": " 1/5",
  "⅖": " 2/5",
  "⅗": " 3/5",
  "⅘": " 4/5",
  "⅙": " 1/6",
  "⅚": " 5/6",
  "⅛": " 1/8",
  "⅜": " 3/8",
  "⅝": " 5/8",
  "⅞": " 7/8",
};

const UNIT_ALIASES: Record<string, string> = {
  c: "cup",
  cup: "cup",
  cups: "cup",
  tbsp: "tbsp",
  tbs: "tbsp",
  tb: "tbsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  tsp: "tsp",
  ts: "tsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  lb: "lb",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
  oz: "oz",
  ounce: "oz",
  ounces: "oz",
  clove: "clove",
  cloves: "clove",
  can: "can",
  cans: "can",
  packet: "packet",
  packets: "packet",
  pkg: "packet",
  package: "packet",
  packages: "packet",
  slice: "slice",
  slices: "slice",
  bunch: "bunch",
  bunches: "bunch",
  bag: "bag",
  bags: "bag",
  box: "box",
  boxes: "box",
  jar: "jar",
  jars: "jar",
  pinch: "pinch",
  pinches: "pinch",
  whole: "whole",
};

const VALID_UNIT_SET = new Set<string>(COMMON_UNITS);

export function decodeHtmlEntities(input: string): string {
  if (!input) return "";
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&deg;/gi, "°")
    .replace(/&frac12;/gi, "1/2")
    .replace(/&frac14;/gi, "1/4")
    .replace(/&frac34;/gi, "3/4")
    .replace(/&ndash;|&mdash;/gi, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(input.replace(/<[^>]*>/g, " "));
}

function parseIsoDurationMinutes(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }
  if (typeof value !== "string" || !value.trim()) return 0;
  const s = value.trim().toUpperCase();

  // ISO-8601 duration e.g., PT1H30M, P0DT45M
  const match = s.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/
  );
  if (match) {
    const days = Number(match[1] || 0);
    const hours = Number(match[2] || 0);
    const mins = Number(match[3] || 0);
    const secs = Number(match[4] || 0);
    return days * 1440 + hours * 60 + mins + (secs >= 30 ? 1 : 0);
  }

  // Plain text fallback e.g. "45 mins", "1 hr 15 min"
  let total = 0;
  const hrMatch = s.match(/(\d+)\s*(?:H|HR|HRS|HOUR|HOURS)/);
  const minMatch = s.match(/(\d+)\s*(?:M|MIN|MINS|MINUTE|MINUTES)/);
  if (hrMatch) total += Number(hrMatch[1]) * 60;
  if (minMatch) total += Number(minMatch[1]);
  return total;
}

function parseServings(value: unknown): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(1, Math.round(raw));
  }
  if (typeof raw === "string") {
    const m = raw.match(/\d+/);
    if (m) return Math.max(1, Number.parseInt(m[0], 10));
  }
  return 4;
}

function extractImageUrl(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = extractImageUrl(item);
      if (found) return found;
    }
    return "";
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (typeof obj.url === "string") return obj.url.trim();
    if (typeof obj.contentUrl === "string") return obj.contentUrl.trim();
  }
  return "";
}

function extractInstructions(value: unknown): string[] {
  if (!value) return [];
  if (typeof value === "string") {
    return stripHtmlTags(value)
      .split(/\r?\n+/)
      .map((s) => s.replace(/^\s*\d+[\.\)]\s*/, "").trim())
      .filter(Boolean);
  }
  if (Array.isArray(value)) {
    const steps: string[] = [];
    for (const item of value) {
      if (typeof item === "string") {
        const cleaned = stripHtmlTags(item)
          .replace(/^\s*\d+[\.\)]\s*/, "")
          .trim();
        if (cleaned) steps.push(cleaned);
      } else if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        if (Array.isArray(obj.itemListElement)) {
          steps.push(...extractInstructions(obj.itemListElement));
        } else if (typeof obj.text === "string") {
          const cleaned = stripHtmlTags(obj.text)
            .replace(/^\s*\d+[\.\)]\s*/, "")
            .trim();
          if (cleaned) steps.push(cleaned);
        } else if (typeof obj.name === "string") {
          const cleaned = stripHtmlTags(obj.name).trim();
          if (cleaned) steps.push(cleaned);
        }
      }
    }
    return steps;
  }
  return [];
}

function parseFractionOrNumber(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (den > 0) return Math.round((whole + num / den) * 100) / 100;
  }
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (den > 0) return Math.round((num / den) * 100) / 100;
  }
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

export function parseIngredientLine(rawLine: string): ImportedIngredient {
  let line = stripHtmlTags(rawLine)
    .replace(/^[\u2022•\-\*\[\]☐☑✓xX\s]+(?=[0-9¼½¾⅓⅔⅛⅜⅝⅞a-zA-Z])/, "")
    .trim();

  for (const [uni, ascii] of Object.entries(UNICODE_FRACTIONS)) {
    if (line.includes(uni)) {
      line = line.replaceAll(uni, ascii);
    }
  }
  line = line.replace(/\s+/g, " ").trim();

  let quantity: number | null = null;
  let unit = "";
  let rest = line;

  const qtyMatch = rest.match(
    /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?\s+(.*)$/i
  );

  if (qtyMatch) {
    quantity = parseFractionOrNumber(qtyMatch[1]);
    rest = qtyMatch[3].trim();
  }

  let sizeNote = "";
  const parenSize = rest.match(/^\(([^)]{1,24})\)\s+(.*)$/);
  if (parenSize) {
    sizeNote = parenSize[1].trim();
    rest = parenSize[2].trim();
  }

  const unitMatch = rest.match(/^([a-zA-Z]+)\.?\s+(.*)$/);
  if (unitMatch) {
    const candidate = unitMatch[1].toLowerCase();
    const mapped = UNIT_ALIASES[candidate];
    if (mapped && VALID_UNIT_SET.has(mapped)) {
      unit = mapped;
      rest = unitMatch[2].trim();
      rest = rest.replace(/^of\s+/i, "").trim();
    }
  }

  let notes = sizeNote;
  const commaIdx = rest.indexOf(",");
  if (commaIdx > 1) {
    const afterComma = rest.slice(commaIdx + 1).trim();
    rest = rest.slice(0, commaIdx).trim();
    notes = notes ? `${notes}; ${afterComma}` : afterComma;
  }

  return {
    name: rest || line,
    quantity,
    unit,
    notes,
  };
}

function inferMealType(
  categories: string[],
  title: string,
  tags: string[]
): string {
  const haystack = [...categories, title, ...tags].join(" ").toLowerCase();
  if (
    /\b(breakfast|brunch|pancake|waffle|omelet|omelette|frittata|muffin|oatmeal|french toast|smoothie)\b/.test(
      haystack
    )
  ) {
    return "Breakfast";
  }
  if (
    /\b(dessert|cake|cookie|cookies|brownie|brownies|pie|tart|pudding|ice cream|cupcake|cheesecake|cobbler|crisp)\b/.test(
      haystack
    )
  ) {
    return "Dessert";
  }
  if (/\b(snack|appetizer|dip|popcorn|trail mix|energy bite)\b/.test(haystack)) {
    return "Snack";
  }
  if (/\b(side dish|side|coleslaw|roasted vegetables|garlic bread)\b/.test(haystack)) {
    return "Side";
  }
  if (/\b(lunch|sandwich|wrap|panini|salad)\b/.test(haystack)) {
    return "Lunch";
  }
  return MEAL_TYPES[0];
}

function inferProtein(
  title: string,
  ingredients: ImportedIngredient[]
): string {
  const haystack = [title, ...ingredients.map((i) => i.name)]
    .join(" ")
    .toLowerCase();
  if (/\b(chicken|turkey)\b/.test(haystack)) return "Chicken";
  if (/\b(beef|steak|sirloin|ribeye|brisket|chuck roast|ground beef|meatball)\b/.test(haystack)) {
    return "Beef";
  }
  if (/\b(pork|bacon|ham|sausage|prosciutto|chorizo|pancetta|pepperoni)\b/.test(haystack)) {
    return "Pork";
  }
  if (
    /\b(salmon|shrimp|fish|tuna|cod|tilapia|crab|lobster|scallop|halibut|seafood|prawn|mahi)\b/.test(
      haystack
    )
  ) {
    return "Seafood";
  }
  if (PROTEINS.includes("Vegetarian")) return "Vegetarian";
  return "Other";
}

function isRecipeType(typeVal: unknown): boolean {
  if (typeof typeVal === "string") {
    return (
      typeVal.toLowerCase() === "recipe" ||
      typeVal.toLowerCase().endsWith("/recipe")
    );
  }
  if (Array.isArray(typeVal)) {
    return typeVal.some((t) => isRecipeType(t));
  }
  return false;
}

function findRecipeNode(node: unknown): Record<string, unknown> | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRecipeNode(item);
      if (found) return found;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  if (isRecipeType(obj["@type"])) {
    return obj;
  }
  if (obj["@graph"]) {
    const found = findRecipeNode(obj["@graph"]);
    if (found) return found;
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === "object") {
      const found = findRecipeNode(val);
      if (found) return found;
    }
  }
  return null;
}

function extractMetaContent(html: string, property: string): string {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`,
    "i"
  );
  const altRegex = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["']`,
    "i"
  );
  const m = html.match(regex) || html.match(altRegex);
  return m ? decodeHtmlEntities(m[1]) : "";
}

function toStringList(value: unknown): string[] {
  if (!value) return [];
  if (typeof value === "string") {
    return value
      .split(",")
      .map((s) => decodeHtmlEntities(s))
      .filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value.flatMap((v) => toStringList(v));
  }
  return [];
}

export function parseRecipeFromHtml(
  html: string,
  sourceUrl: string
): ImportedRecipeData | null {
  const scriptRegex =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

  let recipeNode: Record<string, unknown> | null = null;
  let match: RegExpExecArray | null;

  while ((match = scriptRegex.exec(html)) !== null) {
    const rawJson = match[1].trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson);
      const found = findRecipeNode(parsed);
      if (found) {
        recipeNode = found;
        break;
      }
    } catch {
      continue;
    }
  }

  if (!recipeNode) return null;

  const title =
    stripHtmlTags(String(recipeNode.name || "")) ||
    extractMetaContent(html, "og:title");
  if (!title) return null;

  const description =
    stripHtmlTags(String(recipeNode.description || "")) ||
    extractMetaContent(html, "og:description");

  const prepMinutes = parseIsoDurationMinutes(recipeNode.prepTime);
  let cookMinutes = parseIsoDurationMinutes(recipeNode.cookTime);
  const totalMinutes = parseIsoDurationMinutes(recipeNode.totalTime);
  if (prepMinutes === 0 && cookMinutes === 0 && totalMinutes > 0) {
    cookMinutes = totalMinutes;
  }

  const servings = parseServings(recipeNode.recipeYield);

  const rawIngredients = Array.isArray(recipeNode.recipeIngredient)
    ? recipeNode.recipeIngredient
    : Array.isArray(recipeNode.ingredients)
    ? recipeNode.ingredients
    : [];

  const ingredients = rawIngredients
    .filter((i): i is string => typeof i === "string" && i.trim().length > 0)
    .map(parseIngredientLine);

  const instructions = extractInstructions(recipeNode.recipeInstructions);

  const imageUrl =
    extractImageUrl(recipeNode.image) || extractMetaContent(html, "og:image");

  const categories = toStringList(recipeNode.recipeCategory);
  const cuisines = toStringList(recipeNode.recipeCuisine);
  const keywords = toStringList(recipeNode.keywords);

  const seenTags = new Set<string>();
  const tags: string[] = [];
  for (const t of [...cuisines, ...categories, ...keywords]) {
    const clean = t.trim();
    const key = clean.toLowerCase();
    if (clean && clean.length <= 28 && !seenTags.has(key)) {
      seenTags.add(key);
      tags.push(clean);
      if (tags.length >= 5) break;
    }
  }

  return {
    title,
    description: description.slice(0, 280),
    meal_type: inferMealType(categories, title, tags),
    protein: inferProtein(title, ingredients),
    prep_minutes: prepMinutes || 10,
    cook_minutes: cookMinutes || 20,
    servings,
    tags,
    image_url: imageUrl,
    source_url: sourceUrl,
    ingredients,
    instructions,
  };
}

// ============================================================
// Smart Plain-Text / Markdown Recipe Parser (Zero API Keys)
// Works on copied recipe cards, texts, emails, and reader output
// ============================================================

const BOILERPLATE_PATTERNS = [
  /^(print|pin|save|share|rate|review|jump to recipe|jump to video|cook mode|scale)\b/i,
  /^prevent your screen from going dark/i,
  /^(us customary|metric|1x|2x|3x)\b/i,
  /^(add to|view|shop|buy)\s+(shopping|grocery|cart|ingredients)/i,
  /^title:\s*/i,
  /^url source:\s*/i,
  /^markdown content:\s*/i,
  /^\d+(\.\d+)?\s*(from|of)\s*\d+\s*(votes|reviews)/i,
];

const INGREDIENTS_HEADER_RE =
  /^(?:#+\s*)?(?:\*\*)?(ingredients|what you(?:'|’)ll need|shopping list)(?:\*\*)?:?$/i;

const INSTRUCTIONS_HEADER_RE =
  /^(?:#+\s*)?(?:\*\*)?(instructions|directions|method|preparation|steps|how to make(?: it)?)(?:\*\*)?:?$/i;

const STOP_SECTION_RE =
  /^(?:#+\s*)?(?:\*\*)?(nutrition(?:\s+information|\s+facts)?|notes?|recipe notes?|tips?|equipment|video|storage|did you make this|leave a (?:reply|comment)|comments?|related recipes?|more recipes?)(?:\*\*)?:?$/i;

function cleanMarkdownLine(raw: string): string {
  return decodeHtmlEntities(
    raw
      .replace(/!\[[^\]]*\]\([^)]+\)/g, "") // remove markdown images
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // unwrap markdown links
      .replace(/\*\*|__/g, "") // strip bold markers
      .replace(/^#+\s*/, "") // strip heading hashes
      .trim()
  );
}

function looksLikeIngredient(line: string): boolean {
  const cleaned = line
    .replace(/^[\u2022•\-\*\[\]☐☑✓]\s*/, "")
    .trim();
  if (!cleaned || cleaned.length > 140) return false;
  // Starts with a number or unicode fraction
  if (/^([0-9¼½¾⅓⅔⅛⅜⅝⅞])/.test(cleaned)) return true;
  // Contains a common measurement word near the start
  if (
    /^(a\s+)?(pinch|dash|handful|clove|can|bunch|sprig|slice|splash)\b/i.test(
      cleaned
    )
  ) {
    return true;
  }
  return false;
}

export function parseRecipeFromText(
  rawText: string,
  sourceUrl = ""
): ImportedRecipeData | null {
  if (!rawText || !rawText.trim()) return null;

  // Capture Jina Reader "Title: ..." header or first markdown image if present
  let jinaTitle = "";
  let firstImage = "";
  const titleMatch = rawText.match(/^Title:\s*(.+)$/m);
  if (titleMatch) {
    jinaTitle = decodeHtmlEntities(titleMatch[1].trim())
      .replace(/\s*[-|–—]\s*[^-|–—]{2,40}$/, "")
      .trim();
  }
  const imgMatch = rawText.match(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/);
  if (imgMatch) {
    firstImage = imgMatch[1].trim();
  }

  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let title = jinaTitle;
  let prepMinutes = 0;
  let cookMinutes = 0;
  let totalMinutes = 0;
  let servings = 4;

  const ingredientLines: string[] = [];
  const instructionLines: string[] = [];

  type Section = "header" | "ingredients" | "instructions" | "stopped";
  let section: Section = "header";
  let sawExplicitSections = false;

  for (const raw of rawLines) {
    const cleaned = cleanMarkdownLine(raw);
    if (!cleaned) continue;

    // Extract inline metadata anywhere before stopped
    if (section !== "stopped") {
      const prepM = cleaned.match(/^prep(?:\s*time)?\s*:\s*(.+)$/i);
      if (prepM) {
        prepMinutes = parseIsoDurationMinutes(prepM[1]) || prepMinutes;
        continue;
      }
      const cookM = cleaned.match(/^cook(?:\s*time)?\s*:\s*(.+)$/i);
      if (cookM) {
        cookMinutes = parseIsoDurationMinutes(cookM[1]) || cookMinutes;
        continue;
      }
      const totalM = cleaned.match(/^total(?:\s*time)?\s*:\s*(.+)$/i);
      if (totalM) {
        totalMinutes = parseIsoDurationMinutes(totalM[1]) || totalMinutes;
        continue;
      }
      const servM = cleaned.match(/^(?:servings?|yield|makes)\s*:\s*(.+)$/i);
      if (servM) {
        servings = parseServings(servM[1]);
        continue;
      }
    }

    if (INGREDIENTS_HEADER_RE.test(cleaned)) {
      section = "ingredients";
      sawExplicitSections = true;
      continue;
    }
    if (INSTRUCTIONS_HEADER_RE.test(cleaned)) {
      section = "instructions";
      sawExplicitSections = true;
      continue;
    }
    if (
      (section === "instructions" || section === "ingredients") &&
      STOP_SECTION_RE.test(cleaned)
    ) {
      if (section === "instructions") {
        section = "stopped";
      }
      continue;
    }

    if (section === "stopped") continue;
    if (BOILERPLATE_PATTERNS.some((re) => re.test(cleaned))) continue;
    if (/^https?:\/\//i.test(cleaned)) continue;

    if (section === "header") {
      if (
        !title &&
        cleaned.length >= 3 &&
        cleaned.length <= 100 &&
        !looksLikeIngredient(cleaned) &&
        !/^(author|course|cuisine|keyword|category|calories|prep|cook|total)\s*:/i.test(
          cleaned
        )
      ) {
        title = cleaned;
      }
    } else if (section === "ingredients") {
      // Skip sub-headings like "For the sauce:" if they end in ":"
      if (cleaned.endsWith(":") && cleaned.length < 40) continue;
      if (cleaned.length <= 160) {
        ingredientLines.push(cleaned);
      }
    } else if (section === "instructions") {
      if (cleaned.endsWith(":") && cleaned.length < 40) continue;
      const stepText = cleaned.replace(/^\s*(?:step\s*)?\d+[\.\):]\s*/i, "").trim();
      if (stepText.length >= 8) {
        instructionLines.push(stepText);
      }
    }
  }

  // Fallback heuristic when user pastes a recipe WITHOUT "Ingredients" / "Instructions" headings
  if (!sawExplicitSections) {
    const candidateLines = rawLines
      .map(cleanMarkdownLine)
      .filter(
        (l) =>
          l.length > 0 &&
          !BOILERPLATE_PATTERNS.some((re) => re.test(l)) &&
          !/^(prep|cook|total|servings?|yield)\b/i.test(l)
      );

    for (const line of candidateLines) {
      if (!title && line.length <= 90 && !looksLikeIngredient(line)) {
        title = line;
        continue;
      }
      if (/^\d+[\.\)]\s+[A-Za-z]/.test(line) && line.length > 24) {
        instructionLines.push(line.replace(/^\d+[\.\)]\s+/, "").trim());
      } else if (looksLikeIngredient(line) && instructionLines.length === 0) {
        ingredientLines.push(line);
      } else if (line.length > 25) {
        instructionLines.push(line.replace(/^\d+[\.\)]\s+/, "").trim());
      } else if (line.length >= 3) {
        ingredientLines.push(line);
      }
    }
  }

  if (ingredientLines.length === 0 && instructionLines.length === 0) {
    return null;
  }

  if (prepMinutes === 0 && cookMinutes === 0 && totalMinutes > 0) {
    cookMinutes = totalMinutes;
  }

  const ingredients = ingredientLines.map(parseIngredientLine);
  const finalTitle = title || "Imported Recipe";

  return {
    title: finalTitle.slice(0, 120),
    description: "",
    meal_type: inferMealType([], finalTitle, []),
    protein: inferProtein(finalTitle, ingredients),
    prep_minutes: prepMinutes || 10,
    cook_minutes: cookMinutes || 20,
    servings,
    tags: [],
    image_url: firstImage,
    source_url: sourceUrl,
    ingredients,
    instructions: instructionLines,
  };
}
