import type { SerializedProject } from "./project-mappers";
import type {
  FeaturedPreviewMode,
  FeaturedProjectRow,
  FeaturedProjectsSettingsRow,
} from "./supabase";

export type { FeaturedPreviewMode, FeaturedProjectRow };

export interface SerializedFeaturedProject {
  id: number;
  project_id: number;
  preview_url: string | null;
  preview_image_url: string | null;
  preview_mode: FeaturedPreviewMode;
  mobile_preview_url: string | null;
  mobile_preview_image_url: string | null;
  mobile_preview_mode: FeaturedPreviewMode;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface DevicePreviewConfig {
  mode: FeaturedPreviewMode;
  url: string | null;
  screenshotUrl: string | null;
  embedBlockedReason: string | null;
}

export interface PublicFeaturedProject {
  id: number;
  projectId: number;
  title: string;
  description: string;
  desktop: DevicePreviewConfig;
  mobile: DevicePreviewConfig;
  viewUrl: string;
  isExternalViewUrl: boolean;
}

export interface PublicFeaturedShowcaseData {
  isEnabled: boolean;
  items: PublicFeaturedProject[];
}

export interface FeaturedProjectCreateInput {
  project_id: number;
  preview_url: string | null;
  preview_image_url: string | null;
  preview_mode: FeaturedPreviewMode;
  mobile_preview_url: string | null;
  mobile_preview_image_url: string | null;
  mobile_preview_mode: FeaturedPreviewMode;
  is_visible: boolean;
  sort_order?: number;
}

export interface FeaturedProjectUpdateInput {
  preview_url?: string | null;
  preview_image_url?: string | null;
  preview_mode?: FeaturedPreviewMode;
  mobile_preview_url?: string | null;
  mobile_preview_image_url?: string | null;
  mobile_preview_mode?: FeaturedPreviewMode;
  is_visible?: boolean;
  sort_order?: number;
}

export interface EmbedCheckResult {
  embeddable: boolean;
  reason: string | null;
}

const MAX_URL_LENGTH = 2048;
const PORTFOLIO_ORIGIN = "https://12valor.vercel.app";

export function normalizeHttpUrl(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") {
    throw new Error("URL must be a string");
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.length > MAX_URL_LENGTH) {
    throw new Error(`URL must be ${MAX_URL_LENGTH} characters or fewer`);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("URL must be a valid http or https address");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("URL must use http or https");
  }

  return parsed.toString();
}

export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return normalizeHttpUrl(value);
  } catch {
    return null;
  }
}

export function normalizeImageUrl(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") {
    throw new Error("Preview image URL must be a string");
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.length > MAX_URL_LENGTH) {
    throw new Error(`Preview image URL must be ${MAX_URL_LENGTH} characters or fewer`);
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  return normalizeHttpUrl(trimmed);
}

export function safeImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return normalizeImageUrl(value);
  } catch {
    return null;
  }
}

export function parsePreviewMode(value: unknown): FeaturedPreviewMode {
  if (value === undefined || value === null || value === "") return "live";
  if (value === "live" || value === "screenshot") return value;
  throw new Error("Preview mode must be either 'live' or 'screenshot'");
}

export function parseSortOrder(value: unknown): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0 || num > 10_000) {
    throw new Error("Sort order must be a whole number between 0 and 10000");
  }
  return num;
}

export function parseFeaturedProjectCreateInput(value: unknown): FeaturedProjectCreateInput {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid featured project payload");
  }

  const body = value as Record<string, unknown>;
  const projectId = Number(body.project_id);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    throw new Error("A valid project selection is required");
  }

  const input: FeaturedProjectCreateInput = {
    project_id: projectId,
    preview_url: normalizeHttpUrl(body.preview_url),
    preview_image_url: normalizeImageUrl(body.preview_image_url),
    preview_mode: parsePreviewMode(body.preview_mode),
    mobile_preview_url: normalizeHttpUrl(body.mobile_preview_url),
    mobile_preview_image_url: normalizeImageUrl(body.mobile_preview_image_url),
    mobile_preview_mode: parsePreviewMode(body.mobile_preview_mode),
    is_visible: body.is_visible !== false,
  };

  if (body.sort_order !== undefined && body.sort_order !== null) {
    input.sort_order = parseSortOrder(body.sort_order);
  }

  return input;
}

export function parseFeaturedProjectUpdateInput(value: unknown): FeaturedProjectUpdateInput {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid update payload");
  }

  const body = value as Record<string, unknown>;
  const update: FeaturedProjectUpdateInput = {};

  if ("preview_url" in body) {
    update.preview_url = normalizeHttpUrl(body.preview_url);
  }
  if ("preview_image_url" in body) {
    update.preview_image_url = normalizeImageUrl(body.preview_image_url);
  }
  if ("preview_mode" in body) {
    update.preview_mode = parsePreviewMode(body.preview_mode);
  }
  if ("mobile_preview_url" in body) {
    update.mobile_preview_url = normalizeHttpUrl(body.mobile_preview_url);
  }
  if ("mobile_preview_image_url" in body) {
    update.mobile_preview_image_url = normalizeImageUrl(body.mobile_preview_image_url);
  }
  if ("mobile_preview_mode" in body) {
    update.mobile_preview_mode = parsePreviewMode(body.mobile_preview_mode);
  }
  if ("is_visible" in body) {
    update.is_visible = Boolean(body.is_visible);
  }
  if ("sort_order" in body) {
    update.sort_order = parseSortOrder(body.sort_order);
  }

  if (Object.keys(update).length === 0) {
    throw new Error("No valid fields provided for update");
  }

  return update;
}

export function parseReorderIds(value: unknown): number[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("orderedIds must be a non-empty array of featured project IDs");
  }

  const ids = value.map((item) => Number(item));
  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    throw new Error("All featured project IDs must be positive integers");
  }

  if (new Set(ids).size !== ids.length) {
    throw new Error("Duplicate IDs in reorder payload");
  }

  return ids;
}

function toIsoString(value: string | Date | null | undefined): string {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function serializeFeaturedProject(row: FeaturedProjectRow): SerializedFeaturedProject {
  return {
    id: Number(row.id),
    project_id: Number(row.project_id),
    preview_url: row.preview_url ?? null,
    preview_image_url: row.preview_image_url ?? null,
    preview_mode: row.preview_mode === "screenshot" ? "screenshot" : "live",
    mobile_preview_url: row.mobile_preview_url ?? null,
    mobile_preview_image_url: row.mobile_preview_image_url ?? null,
    mobile_preview_mode: row.mobile_preview_mode === "screenshot" ? "screenshot" : "live",
    is_visible: Boolean(row.is_visible),
    sort_order: Number(row.sort_order ?? 0),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function formatShortDescription(description: string | null | undefined): string {
  if (!description) return "";
  const clean = description
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^\s*>\s?/, "").trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (!clean) return "";

  const sentences = clean.match(/[^.!?]+[.!?]+(?:\s|$)/g);
  if (sentences && sentences.length > 1) {
    const first = sentences[0].trim();
    if (first.length >= 60 && first.length <= 180) {
      return first;
    }
  }

  return clean;
}

/**
 * Inspects standard response headers to detect explicit cross-origin framing restrictions
 * (X-Frame-Options and CSP frame-ancestors) without bypassing any browser security policy.
 */
export function detectFrameBlockReason(
  headers: Pick<Headers, "get">,
  targetUrl: string,
  embedderOrigin = PORTFOLIO_ORIGIN,
): string | null {
  let targetOrigin = "";
  try {
    targetOrigin = new URL(targetUrl).origin.toLowerCase();
  } catch {
    return "Invalid preview URL";
  }

  const normalizedEmbedder = embedderOrigin.toLowerCase();
  const isSameOrigin = targetOrigin === normalizedEmbedder;

  const csp = headers.get("content-security-policy");
  if (csp) {
    const directive = csp
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.toLowerCase().startsWith("frame-ancestors"));

    if (directive) {
      const tokens = directive
        .slice("frame-ancestors".length)
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);

      if (tokens.includes("'none'")) {
        return "Blocked by Content-Security-Policy (frame-ancestors 'none')";
      }

      const allowsWildcard = tokens.includes("*") || tokens.includes("https:");
      const allowsSelf = tokens.includes("'self'") && isSameOrigin;
      const allowsEmbedder = tokens.some(
        (token) =>
          token === normalizedEmbedder ||
          token === new URL(normalizedEmbedder).hostname.toLowerCase(),
      );

      if (!allowsWildcard && !allowsSelf && !allowsEmbedder) {
        return `Blocked by Content-Security-Policy (${directive})`;
      }
    }
  }

  const xfo = headers.get("x-frame-options")?.trim().toUpperCase();
  if (xfo) {
    if (xfo.includes("DENY")) {
      return "Blocked by X-Frame-Options: DENY";
    }
    if (xfo.includes("SAMEORIGIN") && !isSameOrigin) {
      return "Blocked by X-Frame-Options: SAMEORIGIN";
    }
  }

  return null;
}

export async function checkUrlEmbeddability(url: string): Promise<EmbedCheckResult> {
  const normalized = safeHttpUrl(url);
  if (!normalized) {
    return { embeddable: false, reason: "Invalid HTTP/HTTPS URL" };
  }

  try {
    let response = await fetch(normalized, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 3600 },
    });

    if (response.status === 405 || response.status === 501) {
      response = await fetch(normalized, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 3600 },
      });
    }

    const reason = detectFrameBlockReason(response.headers, response.url || normalized);
    return { embeddable: !reason, reason };
  } catch {
    // Network timeouts are inconclusive; respect admin's configured preview mode.
    return { embeddable: true, reason: null };
  }
}

export function resolvePublicFeaturedShowcase(
  settings: Pick<FeaturedProjectsSettingsRow, "is_enabled"> | null,
  featuredRows: FeaturedProjectRow[],
  projects: SerializedProject[],
  embedBlockReasons?: Record<string, string | null>,
): PublicFeaturedShowcaseData {
  const isEnabled = settings ? Boolean(settings.is_enabled) : true;
  if (!isEnabled) {
    return { isEnabled: false, items: [] };
  }

  const projectById = new Map<number, SerializedProject>();
  for (const project of projects) {
    if (project.is_published !== false) {
      projectById.set(project.id, project);
    }
  }

  const sortedVisible = [...featuredRows]
    .filter((row) => row.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

  const seenProjectIds = new Set<number>();
  const items: PublicFeaturedProject[] = [];

  for (const row of sortedVisible) {
    if (seenProjectIds.has(row.project_id)) continue;
    const project = projectById.get(row.project_id);
    if (!project) continue;

    seenProjectIds.add(row.project_id);

    const desktopUrl = safeHttpUrl(row.preview_url) ?? safeHttpUrl(project.project_url);
    const desktopScreenshotUrl =
      safeImageUrl(row.preview_image_url) ?? safeImageUrl(project.image_url);
    const desktopRequestedMode: FeaturedPreviewMode =
      row.preview_mode === "screenshot" ? "screenshot" : "live";
    const desktopBlockedReason =
      desktopUrl && embedBlockReasons ? (embedBlockReasons[desktopUrl] ?? null) : null;
    const desktopMode: FeaturedPreviewMode =
      desktopRequestedMode === "live" && desktopUrl && !desktopBlockedReason
        ? "live"
        : "screenshot";

    // Mobile inherits desktop live URL when no dedicated mobile URL is set.
    const mobileUrl = safeHttpUrl(row.mobile_preview_url) ?? desktopUrl;
    const mobileScreenshotUrl = safeImageUrl(row.mobile_preview_image_url);
    const mobileRequestedMode: FeaturedPreviewMode =
      row.mobile_preview_mode === "screenshot" ? "screenshot" : "live";
    const mobileBlockedReason =
      mobileUrl && embedBlockReasons ? (embedBlockReasons[mobileUrl] ?? null) : null;
    const mobileMode: FeaturedPreviewMode =
      mobileRequestedMode === "live" && mobileUrl && !mobileBlockedReason
        ? "live"
        : "screenshot";

    const externalViewUrl = safeHttpUrl(project.project_url) ?? desktopUrl ?? mobileUrl;
    const viewUrl = externalViewUrl ?? `/work/${project.slug || project.id}`;

    items.push({
      id: Number(row.id),
      projectId: project.id,
      title: project.title,
      description: formatShortDescription(project.description),
      desktop: {
        mode: desktopMode,
        url: desktopUrl,
        screenshotUrl: desktopScreenshotUrl,
        embedBlockedReason: desktopRequestedMode === "live" ? desktopBlockedReason : null,
      },
      mobile: {
        mode: mobileMode,
        url: mobileUrl,
        screenshotUrl: mobileScreenshotUrl,
        embedBlockedReason: mobileRequestedMode === "live" ? mobileBlockedReason : null,
      },
      viewUrl,
      isExternalViewUrl: Boolean(externalViewUrl),
    });
  }

  return { isEnabled: true, items };
}

export async function collectEmbedBlockReasons(
  featuredRows: FeaturedProjectRow[],
  projects: SerializedProject[],
): Promise<Record<string, string | null>> {
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const urlsToCheck = new Set<string>();

  for (const row of featuredRows) {
    if (!row.is_visible) continue;
    const project = projectById.get(row.project_id);
    if (!project || project.is_published === false) continue;

    const desktopUrl = safeHttpUrl(row.preview_url) ?? safeHttpUrl(project.project_url);
    const mobileUrl = safeHttpUrl(row.mobile_preview_url) ?? desktopUrl;

    if (row.preview_mode !== "screenshot" && desktopUrl) {
      urlsToCheck.add(desktopUrl);
    }
    if (row.mobile_preview_mode !== "screenshot" && mobileUrl) {
      urlsToCheck.add(mobileUrl);
    }
  }

  if (urlsToCheck.size === 0) return {};

  const entries = await Promise.all(
    Array.from(urlsToCheck).map(async (url) => {
      const result = await checkUrlEmbeddability(url);
      return [url, result.reason] as const;
    }),
  );

  return Object.fromEntries(entries);
}

export function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = (error.message ?? "").toLowerCase();
  return msg.includes("does not exist") || msg.includes("could not find the table");
}

export function isMissingColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST204") return true;
  const msg = (error.message ?? "").toLowerCase();
  return msg.includes("column") && (msg.includes("does not exist") || msg.includes("could not find"));
}
