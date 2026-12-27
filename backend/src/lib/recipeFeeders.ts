// Feeders for fetched HTML: JSON-LD -> microdata -> the paste heuristics, in
// that order. Whichever feeder produces a usable draft wins. All drafts go
// through the same review screen as pasted text — parsing never writes.

import type { CheerioAPI } from "cheerio";
import * as cheerio from "cheerio";
import {
  emptyRecipeDraft,
  mergeIngredient,
  parseIngredientLine,
  parsePastedRecipe,
  type RecipeDraft,
  type RecipeDraftIngredient,
} from "./recipeParse.js";

const MAX_INGREDIENTS = 50;
const MAX_STEPS = 50;

type FeederData = {
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  prepTimeMin: number | null;
  cookTimeMin: number | null;
  servings: number | null;
  ingredientLines: string[];
  stepLines: string[];
};

// ---- shared field parsing --------------------------------------------------

// Same caps as createRecipeSchema: a value past them is a misparse (a yield
// of "500 g" is not 500 servings), so it is dropped rather than failing the
// confirm with a 400.
const MAX_MINUTES = 7 * 24 * 60;
const MAX_SERVINGS = 100;

const withinCap = (value: number | null, max: number): number | null =>
  value != null && value > 0 && value <= max ? value : null;

// ISO-8601 duration ("PT1H30M") or bare minutes -> minutes.
const durationToMinutes = (value: unknown): number | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const iso = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(trimmed);
  if (iso) {
    const total = Number(iso[1] ?? 0) * 60 + Number(iso[2] ?? 0);
    const withSeconds = Math.round(total + Number(iso[3] ?? 0));
    return withSeconds > 0 ? withinCap(withSeconds, MAX_MINUTES) : null;
  }
  const plainMinutes = /^(\d+)$/.exec(trimmed);
  return plainMinutes
    ? withinCap(Number(plainMinutes[1]) || null, MAX_MINUTES)
    : null;
};

// recipeYield: "4 servings" | "Serves 4" | "4" -> 4; an array uses the first
// entry that reads as a number (["4", "4 servings"]).
const yieldToServings = (value: unknown): number | null => {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const servings = yieldToServings(entry);
      if (servings != null) return servings;
    }
    return null;
  }
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return withinCap(Math.round(value), MAX_SERVINGS);
  }
  if (typeof value !== "string") return null;
  const match = /\d+/.exec(value);
  return match ? withinCap(Number(match[0]) || null, MAX_SERVINGS) : null;
};

const asCleanLine = (value: string): string =>
  value.replace(/\s+/g, " ").trim();

// ---- page text --------------------------------------------------------------

// Cheerio's `.text()` repeats a nested element's text at every level, so a
// small page of deeply nested tags could fill the server's memory. These two
// visit each node once (a loop, not recursion) and stop at a cap.

type PageNode = ReturnType<CheerioAPI["root"]>[0]["children"][number];

const MAX_FIELD_TEXT = 5_000;
const MAX_PAGE_TEXT = 200_000;

// Building the tree gets slower with every open tag: 50,000 nested ones (under
// 1 MB) block the server for most of a minute. Real pages stay below 100, so
// this is checked on the raw text, before parsing.
const MAX_OPEN_TAGS = 500;

// Tags that need no closing tag, so unclosed ones don't mean nesting.
const SELF_CLOSING_TAGS = new Set(
  (
    "area base br col embed hr img input link meta source track wbr " +
    "p li dt dd tr td th thead tbody tfoot colgroup option optgroup"
  ).split(" "),
);

const isTooDeep = (html: string): boolean => {
  // Per tag name, so a stray `</x>` can't hide an open `<div>`.
  const open = new Map<string, number>();
  let total = 0;
  for (const match of html.matchAll(/<(\/?)([a-z][a-z0-9]*)/gi)) {
    const tag = match[2].toLowerCase();
    if (SELF_CLOSING_TAGS.has(tag)) continue;
    const count = open.get(tag) ?? 0;
    if (!match[1]) {
      open.set(tag, count + 1);
      total++;
      if (total > MAX_OPEN_TAGS) return true;
    } else if (count > 0) {
      open.set(tag, count - 1);
      total--;
    }
  }
  return false;
};

const MAX_PAGE_LINES = 2_000;

const SKIPPED_TAGS = new Set(["script", "style", "noscript", "head"]);
const LINE_TAGS = new Set([
  "p",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "td",
  "dt",
  "dd",
]);

// One element's text as one clean line.
const fieldText = (element: PageNode | undefined): string => {
  if (!element) return "";
  let out = "";
  const stack: PageNode[] = [element];
  while (stack.length > 0 && out.length < MAX_FIELD_TEXT) {
    const node = stack.pop() as PageNode;
    if (node.type === "text") {
      out += node.data;
    } else if ("children" in node) {
      for (let i = node.children.length - 1; i >= 0; i--) {
        stack.push(node.children[i]);
      }
    }
  }
  return asCleanLine(out.slice(0, MAX_FIELD_TEXT));
};

// Elements under `root` with one of these `itemprop`s, in page order. Not
// Cheerio's `.find()`: it sorts and dedupes its matches in quadratic time, so
// 50,000 matching tags would block the server.
const findByProp = (
  root: PageNode,
  props: string[],
  limit: number,
): PageNode[] => {
  const found: PageNode[] = [];
  const stack: PageNode[] = [root];
  while (stack.length > 0 && found.length < limit) {
    const node = stack.pop() as PageNode;
    if (!("children" in node)) continue;
    if (
      node !== root &&
      "attribs" in node &&
      props.includes(node.attribs.itemprop)
    ) {
      found.push(node);
    }
    for (let i = node.children.length - 1; i >= 0; i--) {
      stack.push(node.children[i]);
    }
  }
  return found;
};

// The page's readable text, one line per paragraph, list item, heading or
// table cell. A nested one (`<li><p>…`) ends its parent's line, so nothing is
// listed twice.
const pageLines = ($: CheerioAPI): string[] => {
  const lines: string[] = [];
  let line = "";
  let total = 0;
  let depth = 0;
  const endLine = () => {
    const text = asCleanLine(line);
    if (text) lines.push(text);
    line = "";
  };

  // "end" marks where a line element closes.
  const stack: Array<PageNode | "end"> = [...$.root()[0].children].reverse();
  while (
    stack.length > 0 &&
    total < MAX_PAGE_TEXT &&
    lines.length < MAX_PAGE_LINES
  ) {
    const node = stack.pop() as PageNode | "end";
    if (node === "end") {
      endLine();
      depth--;
      continue;
    }
    if (node.type === "text") {
      if (depth > 0) {
        const text = node.data.slice(0, MAX_PAGE_TEXT - total);
        line += text;
        total += text.length;
      }
      continue;
    }
    if (!("children" in node)) continue;
    if ("name" in node && SKIPPED_TAGS.has(node.name)) continue;
    if ("name" in node && LINE_TAGS.has(node.name)) {
      endLine();
      depth++;
      stack.push("end");
    }
    for (let i = node.children.length - 1; i >= 0; i--) {
      stack.push(node.children[i]);
    }
  }
  endLine();
  return lines;
};

// Real pages nest HowToSection one or two levels; anything deeper is hostile
// or broken, and unbounded recursion would overflow the stack (a 500).
const MAX_SECTION_DEPTH = 5;

// schema.org instructions accept plain strings, HowToStep objects (text),
// and HowToSection objects (itemListElement recursion). A plain string with
// line breaks is one step per line.
const instructionsToLines = (
  value: unknown,
  out: string[],
  depth = 0,
): void => {
  if (depth > MAX_SECTION_DEPTH) return;
  const entries = Array.isArray(value) ? value : value == null ? [] : [value];
  for (const entry of entries) {
    if (typeof entry === "string") {
      for (const line of entry.split(/\n+/)) {
        const text = asCleanLine(line);
        if (text) out.push(text);
      }
      continue;
    }
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    if (typeof record.text === "string") {
      const text = asCleanLine(record.text);
      if (text) out.push(text);
      continue;
    }
    if (Array.isArray(record.itemListElement)) {
      instructionsToLines(record.itemListElement, out, depth + 1);
    }
  }
};

// JSON-LD recipeIngredient entries and microdata ones arrive as one-line
// strings — run them through the same line lexer as pasted text.
const parseIngredientLines = (lines: string[]): RecipeDraftIngredient[] => {
  const merged: RecipeDraftIngredient[] = [];
  for (const rawLine of lines) {
    if (merged.length >= MAX_INGREDIENTS) break;
    const parsed = parseIngredientLine(asCleanLine(rawLine));
    if (!parsed) continue;
    mergeIngredient(merged, parsed);
  }
  return merged;
};

// Pages often give "/img.jpg" or "//cdn/x.jpg"; POST /recipes only accepts
// absolute URLs, so a relative one would fail the confirm with a 400.
const absoluteHttpUrl = (
  value: string | null | undefined,
  baseUrl: string,
): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value, baseUrl);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
};

const draftFromFeederData = (
  data: FeederData,
  sourceUrl: string,
): RecipeDraft => {
  const draft = emptyRecipeDraft(sourceUrl);
  draft.title = (data.title ?? "").trim().slice(0, 150);
  draft.description = data.description?.slice(0, 1000) || null;
  draft.imageUrl = absoluteHttpUrl(data.imageUrl, sourceUrl);
  draft.prepTimeMin = data.prepTimeMin;
  draft.cookTimeMin = data.cookTimeMin;
  draft.servings = data.servings;
  draft.ingredients = parseIngredientLines(data.ingredientLines);
  const stepLines = data.stepLines
    .map((line) => line.slice(0, 2000))
    .filter(Boolean);
  draft.steps = stepLines.slice(0, MAX_STEPS);
  // Same warnings as pasted text when a cap drops lines.
  if (
    data.ingredientLines.length > MAX_INGREDIENTS &&
    draft.ingredients.length >= MAX_INGREDIENTS
  ) {
    draft.warnings.push("tooManyIngredients");
  }
  if (stepLines.length > MAX_STEPS) {
    draft.warnings.push("tooManySteps");
  }
  return draft;
};

// ---- JSON-LD feeder ---------------------------------------------------------

const isRecipeType = (node: Record<string, unknown>): boolean => {
  const type = node["@type"];
  if (typeof type === "string") return type === "Recipe";
  return Array.isArray(type) && type.includes("Recipe");
};

// Walk JSON-LD: arrays, "@graph" buckets and a WebPage's "mainEntity" all
// hide Recipe nodes. Depth-capped like the instructions walk.
const walkLdJson = (
  node: unknown,
  out: Record<string, unknown>[],
  depth = 0,
): void => {
  if (depth > MAX_SECTION_DEPTH) return;
  if (Array.isArray(node)) {
    for (const entry of node) {
      walkLdJson(entry, out, depth + 1);
    }
    return;
  }
  if (!node || typeof node !== "object") return;
  const record = node as Record<string, unknown>;
  if (Array.isArray(record["@graph"])) {
    for (const entry of record["@graph"]) {
      walkLdJson(entry, out, depth + 1);
    }
    return;
  }
  if (isRecipeType(record)) {
    out.push(record);
    return;
  }
  if (record.mainEntity) walkLdJson(record.mainEntity, out, depth + 1);
};

const firstImageUrl = (value: unknown): string | null => {
  const entries = Array.isArray(value) ? value : [value];
  for (const entry of entries) {
    if (typeof entry === "string" && entry.trim()) return entry.trim();
    if (entry && typeof entry === "object") {
      const url = (entry as Record<string, unknown>).url;
      if (typeof url === "string" && url.trim()) return url.trim();
    }
  }
  return null;
};

const extractJsonLd = ($: CheerioAPI): FeederData | null => {
  const candidates: Record<string, unknown>[] = [];
  const scripts = $('script[type="application/ld+json"]').slice(0, 50);
  scripts.each((_index, element) => {
    const raw = $(element).contents().text();
    if (!raw.trim()) return;
    try {
      walkLdJson(JSON.parse(raw), candidates);
    } catch {
      // Malformed JSON-LD is common; skip that script and keep looking.
    }
  });

  // Prefer a node that actually carries the ingredient list over a bare one.
  const preferred = candidates.filter(
    (node) => typeof node.recipeIngredient !== "undefined",
  );
  const picked = preferred[0] ?? candidates[0];
  if (!picked) return null;

  const ingredientLines = (
    Array.isArray(picked.recipeIngredient)
      ? picked.recipeIngredient
      : typeof picked.recipeIngredient === "string"
        ? [picked.recipeIngredient]
        : []
  ).filter((entry): entry is string => typeof entry === "string");

  const stepLines: string[] = [];
  instructionsToLines(picked.recipeInstructions, stepLines);

  return {
    title: typeof picked.name === "string" ? asCleanLine(picked.name) : null,
    description:
      typeof picked.description === "string"
        ? asCleanLine(picked.description)
        : null,
    imageUrl: firstImageUrl(picked.image),
    prepTimeMin: durationToMinutes(picked.prepTime),
    // Fallback chain: cookTime, then totalTime as the cook phase.
    cookTimeMin:
      durationToMinutes(picked.cookTime) ?? durationToMinutes(picked.totalTime),
    servings: yieldToServings(picked.recipeYield),
    ingredientLines,
    stepLines,
  };
};

// ---- microdata feeder --------------------------------------------------------

// Past the draft caps on purpose, so an over-long recipe still gets its
// "too many" warning.
const MAX_MICRODATA_ROWS = 200;

const extractMicrodata = ($: CheerioAPI): FeederData | null => {
  const scope = $('*[itemtype*="schema.org/Recipe"]').first();
  if (scope.length === 0) return null;

  const first = (name: string): PageNode | undefined =>
    findByProp(scope[0], [name], 1)[0];
  const attribute = (
    element: PageNode | undefined,
    name: string,
  ): string | undefined =>
    element && "attribs" in element ? element.attribs[name] : undefined;
  const prop = (name: string): string | null => {
    const element = first(name);
    return element ? fieldText(element) : null;
  };

  const imageElement = first("image");
  const imageUrl =
    attribute(imageElement, "content") ??
    attribute(imageElement, "src") ??
    fieldText(imageElement);

  return {
    title: prop("name"),
    description: prop("description"),
    imageUrl: imageUrl?.trim() ? imageUrl.trim() : null,
    prepTimeMin: durationToMinutes(
      attribute(first("prepTime"), "datetime") ?? prop("prepTime"),
    ),
    // cookTime falls back to totalTime when the page splits time differently.
    cookTimeMin:
      durationToMinutes(
        attribute(first("cookTime"), "datetime") ?? prop("cookTime"),
      ) ?? durationToMinutes(prop("totalTime")),
    servings: yieldToServings(prop("recipeYield")),
    ingredientLines: findByProp(
      scope[0],
      ["recipeIngredient", "ingredients"],
      MAX_MICRODATA_ROWS,
    )
      .map(fieldText)
      .filter((line) => line.length > 0),
    stepLines: findByProp(scope[0], ["recipeInstructions"], MAX_MICRODATA_ROWS)
      .map((element) =>
        fieldText(findByProp(element, ["text"], 1)[0] ?? element),
      )
      .filter((line) => line.length > 0),
  };
};

// ---- draft assembly -----------------------------------------------------------

export const extractRecipeDraftFromHtml = (
  html: string,
  finalUrl: string,
): RecipeDraft | null => {
  if (isTooDeep(html)) return null;
  // htmlparser2 instead of the default parse5, which compares every attribute
  // with all earlier ones: a tag with 150,000 of them blocked the server for
  // over a minute.
  const $ = cheerio.load(html, { xml: { xmlMode: false } });

  // Site-level metadata fills gaps regardless of which feeder wins.
  const metaTitle = asCleanLine(
    $('meta[property="og:title"]').attr("content") ?? "",
  );
  const metaImage = asCleanLine(
    $('meta[property="og:image"]').attr("content") ?? "",
  );
  const metaDescription = asCleanLine(
    $('meta[property="og:description"]').attr("content") ?? "",
  );

  const feederData = extractJsonLd($) ?? extractMicrodata($);

  if (feederData) {
    const draft = draftFromFeederData(
      {
        ...feederData,
        title: feederData.title ?? (metaTitle || null),
        description: feederData.description ?? (metaDescription || null),
        imageUrl: feederData.imageUrl ?? (metaImage || null),
      },
      finalUrl,
    );
    if (draft.ingredients.length > 0 || draft.steps.length > 0) {
      return draft;
    }
  }

  // Last resort: strip the page to text lines and run the paste heuristics.
  const pasted = parsePastedRecipe(pageLines($).join("\n"), finalUrl);
  if (!pasted) return null;
  return {
    ...pasted,
    title: pasted.title || metaTitle.slice(0, 150),
    imageUrl: pasted.imageUrl ?? (metaImage || null),
    description: pasted.description ?? (metaDescription.slice(0, 1000) || null),
  };
};
