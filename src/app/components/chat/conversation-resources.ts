export type ResourceCardPayload = {
  id?: string | null;
  name?: string | null;
  url?: string | null;
  category?: string | null;
  why?: string | null;
  deadline?: string | null;
  authority?: string | null;
  tags?: string[] | null;
  verified?: boolean | null;
  verified_at?: string | null;
};

export type ConversationResource = {
  key: string;
  id: string | null;
  name: string;
  url: string | null;
  canonicalUrl: string | null;
  category: string;
  categoryLabel: string;
  why: string | null;
  deadline: string | null;
  authority: string | null;
  tags: string[];
  verified: boolean;
  verifiedAt: string | null;
};

export type ResourceFilter = {
  key: string;
  label: string;
  count: number;
};

export type MergeResult = {
  resources: ConversationResource[];
  addedCount: number;
};

const TRACKING_PARAM = /^(utm_.+|fbclid|gclid)$/i;

const CATEGORY_ALIASES: Record<string, string> = {
  aid: "financial-aid",
  scholarships: "scholarship",
  grants: "grant",
  fellowships: "fellowship",
  benefits: "benefit",
  "legal-services": "legal",
  "in-state-tuition": "tuition",
  residency: "tuition",
};

const CATEGORY_LABELS: Record<string, string> = {
  advising: "Advising",
  benefit: "Benefits",
  employment: "Employment",
  fellowship: "Fellowships",
  "financial-aid": "Financial aid",
  grant: "Grants",
  legal: "Legal",
  resource: "Resources",
  scholarship: "Scholarships",
  tuition: "Tuition",
};

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function normalizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const value of tags) {
    const tag = cleanText(value)?.toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    normalized.push(tag);
  }
  return normalized;
}

function mergeTags(current: string[], incoming: string[]): string[] {
  if (incoming.length === 0) return current;
  const next = current.slice();
  const seen = new Set(current.map((tag) => tag.toLowerCase()));
  for (const tag of incoming) {
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(tag);
  }
  return next;
}

function newerTimestamp(current: string | null, incoming: string | null): string | null {
  if (!incoming) return current;
  const incomingTime = Date.parse(incoming);
  if (Number.isNaN(incomingTime)) return current;
  if (!current) return incoming;
  const currentTime = Date.parse(current);
  if (Number.isNaN(currentTime) || incomingTime > currentTime) return incoming;
  return current;
}

export function canonicalizeResourceUrl(value: unknown): string | null {
  const raw = cleanText(value);
  if (!raw) return null;

  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;

    url.hostname = url.hostname.toLowerCase();
    if ((url.protocol === "https:" && url.port === "443") || (url.protocol === "http:" && url.port === "80")) {
      url.port = "";
    }
    url.hash = "";

    for (const key of Array.from(url.searchParams.keys())) {
      if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();

    const withoutTrailingSlashes = url.pathname.replace(/\/+$/, "");
    url.pathname = withoutTrailingSlashes || "/";
    return url.toString();
  } catch {
    return null;
  }
}

export function normalizeResourceCategory(value: unknown): string {
  const raw = cleanText(value)?.toLowerCase() ?? "resource";
  const normalized = raw
    .replace(/&/g, " and ")
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const key = normalized || "resource";
  return CATEGORY_ALIASES[key] ?? key;
}

export function resourceCategoryLabel(category: string): string {
  const known = CATEGORY_LABELS[category];
  if (known) return known;
  const words = category.split("-").filter(Boolean);
  if (words.length === 0) return "Resources";
  return words
    .map((word, index) => {
      if (word === "daca" || word === "tps" || word === "nys") return word.toUpperCase();
      return index === 0 ? `${word.charAt(0).toUpperCase()}${word.slice(1)}` : word;
    })
    .join(" ");
}

function normalizePayload(payload: ResourceCardPayload): ConversationResource | null {
  const name = cleanText(payload.name);
  const id = cleanText(payload.id);
  const canonicalUrl = canonicalizeResourceUrl(payload.url);
  if (!name || (!id && !canonicalUrl)) return null;

  const category = normalizeResourceCategory(payload.category);
  return {
    key: id ? `id:${id}` : `url:${canonicalUrl}`,
    id,
    name,
    url: canonicalUrl,
    canonicalUrl,
    category,
    categoryLabel: resourceCategoryLabel(category),
    why: cleanText(payload.why),
    deadline: cleanText(payload.deadline),
    authority: cleanText(payload.authority),
    tags: normalizeTags(payload.tags),
    verified: payload.verified === true,
    verifiedAt: newerTimestamp(null, cleanText(payload.verified_at)),
  };
}

function mergeResource(
  current: ConversationResource,
  incoming: ConversationResource,
  useIncomingCategory = true
): ConversationResource {
  const category = useIncomingCategory ? incoming.category : current.category;
  return {
    ...current,
    id: incoming.id ?? current.id,
    name: incoming.name || current.name,
    url: incoming.url ?? current.url,
    canonicalUrl: incoming.canonicalUrl ?? current.canonicalUrl,
    category,
    categoryLabel: resourceCategoryLabel(category),
    why: incoming.why ?? current.why,
    deadline: incoming.deadline ?? current.deadline,
    authority: incoming.authority ?? current.authority,
    tags: mergeTags(current.tags, incoming.tags),
    verified: current.verified || incoming.verified,
    verifiedAt: newerTimestamp(current.verifiedAt, incoming.verifiedAt),
  };
}

function buildIdentityIndexes(resources: ConversationResource[]) {
  const byId = new Map<string, number>();
  const byUrl = new Map<string, number>();
  resources.forEach((resource, index) => {
    if (resource.id) byId.set(resource.id, index);
    if (resource.canonicalUrl) byUrl.set(resource.canonicalUrl, index);
  });
  return { byId, byUrl };
}

export function mergeConversationResources(
  current: ConversationResource[],
  payloads: ResourceCardPayload[] | null | undefined
): MergeResult {
  if (!Array.isArray(payloads) || payloads.length === 0) {
    return { resources: current, addedCount: 0 };
  }

  const next = current.slice();
  let addedCount = 0;

  for (const payload of payloads) {
    const incoming = normalizePayload(payload);
    if (!incoming) continue;

    const { byId, byUrl } = buildIdentityIndexes(next);
    const idIndex = incoming.id ? byId.get(incoming.id) : undefined;
    const urlIndex = incoming.canonicalUrl ? byUrl.get(incoming.canonicalUrl) : undefined;
    const matches = Array.from(new Set([idIndex, urlIndex].filter((value): value is number => value !== undefined))).sort(
      (a, b) => a - b
    );

    if (matches.length === 0) {
      next.push(incoming);
      addedCount += 1;
      continue;
    }

    const targetIndex = matches[0];
    let merged = next[targetIndex];
    for (let index = matches.length - 1; index >= 1; index -= 1) {
      const duplicateIndex = matches[index];
      merged = mergeResource(merged, next[duplicateIndex]);
      next.splice(duplicateIndex, 1);
    }
    next[targetIndex] = mergeResource(merged, incoming, cleanText(payload.category) !== null);

  }

  return { resources: next, addedCount };
}

export function deriveResourceFilters(resources: ConversationResource[]): ResourceFilter[] {
  const counts = new Map<string, ResourceFilter>();
  for (const resource of resources) {
    const existing = counts.get(resource.category);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(resource.category, {
        key: resource.category,
        label: resource.categoryLabel,
        count: 1,
      });
    }
  }
  return [{ key: "all", label: "All", count: resources.length }, ...counts.values()];
}

export function filterConversationResources(
  resources: ConversationResource[],
  category: string
): ConversationResource[] {
  if (category === "all") return resources;
  return resources.filter((resource) => resource.category === category);
}
