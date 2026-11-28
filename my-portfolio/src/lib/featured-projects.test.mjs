import assert from "node:assert/strict";
import {
  detectFrameBlockReason,
  normalizeHttpUrl,
  normalizeImageUrl,
  parseFeaturedProjectCreateInput,
  parseFeaturedProjectUpdateInput,
  parseReorderIds,
  resolvePublicFeaturedShowcase,
} from "./featured-projects.ts";

// URL validation
assert.equal(normalizeHttpUrl("https://12valor.vercel.app"), "https://12valor.vercel.app/");
assert.equal(normalizeHttpUrl("  "), null);
assert.throws(() => normalizeHttpUrl("javascript:alert(1)"));
assert.throws(() => normalizeHttpUrl("data:text/html,<h1>x</h1>"));
assert.throws(() => normalizeHttpUrl("not-a-url"));

assert.equal(normalizeImageUrl("/preview.webp"), "/preview.webp");
assert.equal(
  normalizeImageUrl("https://res.cloudinary.com/demo/image/upload/v1/a.png"),
  "https://res.cloudinary.com/demo/image/upload/v1/a.png",
);
assert.throws(() => normalizeImageUrl("//evil.example/img.png"));
assert.throws(() => normalizeImageUrl("javascript:void(0)"));

// Frame-blocking header detection
assert.ok(
  detectFrameBlockReason(
    new Headers({ "x-frame-options": "DENY" }),
    "https://www.talisaytourism.com/",
  ),
);
assert.ok(
  detectFrameBlockReason(
    new Headers({ "content-security-policy": "default-src 'self'; frame-ancestors 'none'" }),
    "https://www.talisaytourism.com/",
  ),
);
assert.ok(
  detectFrameBlockReason(
    new Headers({ "x-frame-options": "SAMEORIGIN" }),
    "https://other.example.com/",
  ),
);
assert.equal(
  detectFrameBlockReason(
    new Headers({ "x-frame-options": "SAMEORIGIN" }),
    "https://12valor.vercel.app/demo",
  ),
  null,
);
assert.equal(
  detectFrameBlockReason(
    new Headers({ "content-security-policy": "frame-ancestors https://12valor.vercel.app" }),
    "https://partner.example.com/",
  ),
  null,
);
assert.equal(
  detectFrameBlockReason(new Headers(), "https://embeddable.example.com/"),
  null,
);

// Input parsing (including mobile fields)
const created = parseFeaturedProjectCreateInput({
  project_id: 7,
  preview_url: "https://example.com",
  preview_mode: "live",
  mobile_preview_url: "https://m.example.com",
  mobile_preview_mode: "screenshot",
  is_visible: true,
});
assert.equal(created.project_id, 7);
assert.equal(created.preview_mode, "live");
assert.equal(created.mobile_preview_url, "https://m.example.com/");
assert.equal(created.mobile_preview_mode, "screenshot");
assert.throws(() => parseFeaturedProjectCreateInput({ project_id: -1 }));
assert.throws(() => parseFeaturedProjectUpdateInput({}));
assert.throws(() => parseReorderIds([1, 2, 1]));
assert.deepEqual(parseReorderIds([3, 1, 2]), [3, 1, 2]);

// Showcase resolution
const makeProject = (overrides) => ({
  id: 1,
  title: "Project One",
  slug: "project-one",
  category: "Website",
  role: "Developer",
  year: "2026",
  description: "First project description.",
  image_url: "https://res.cloudinary.com/demo/image/upload/v1/one.png",
  gallery_urls: [],
  preview_video_url: "",
  is_featured: false,
  is_published: true,
  case_study: null,
  project_url: "https://one.example.com",
  display_index: 0,
  created_at: "",
  updated_at: "",
  ...overrides,
});

const projects = [
  makeProject({ id: 1, title: "Alpha", slug: "alpha", project_url: "https://alpha.example.com" }),
  makeProject({ id: 2, title: "Beta", slug: "beta", project_url: "https://blocked.example.com" }),
  makeProject({ id: 3, title: "Draft", slug: "draft", is_published: false }),
];

const featuredRows = [
  {
    id: 10,
    project_id: 2,
    preview_url: null,
    preview_image_url: null,
    preview_mode: "live",
    mobile_preview_url: null,
    mobile_preview_image_url: "/beta-mobile.png",
    mobile_preview_mode: "live",
    is_visible: true,
    sort_order: 1,
    created_at: null,
    updated_at: null,
  },
  {
    id: 11,
    project_id: 1,
    preview_url: "https://custom.alpha.example.com",
    preview_image_url: "/custom-alpha.png",
    preview_mode: "live",
    mobile_preview_url: null, // inherits desktop URL
    mobile_preview_image_url: null,
    mobile_preview_mode: "live",
    is_visible: true,
    sort_order: 0,
    created_at: null,
    updated_at: null,
  },
  {
    id: 12,
    project_id: 1,
    preview_url: null,
    preview_image_url: null,
    preview_mode: "screenshot",
    is_visible: true,
    sort_order: 2,
    created_at: null,
    updated_at: null,
  },
  {
    id: 13,
    project_id: 3,
    preview_url: null,
    preview_image_url: null,
    preview_mode: "screenshot",
    is_visible: true,
    sort_order: 3,
    created_at: null,
    updated_at: null,
  },
  {
    id: 14,
    project_id: 999,
    preview_url: null,
    preview_image_url: null,
    preview_mode: "screenshot",
    is_visible: true,
    sort_order: 4,
    created_at: null,
    updated_at: null,
  },
];

// Disabled section hides everything
const disabled = resolvePublicFeaturedShowcase({ is_enabled: false }, featuredRows, projects);
assert.equal(disabled.isEnabled, false);
assert.equal(disabled.items.length, 0);

// Enabled section sorts, deduplicates, inherits mobile URL, and auto-falls back when framing is blocked
const enabled = resolvePublicFeaturedShowcase(
  { is_enabled: true },
  featuredRows,
  projects,
  { "https://blocked.example.com/": "Blocked by X-Frame-Options: DENY" },
);
assert.equal(enabled.isEnabled, true);
assert.equal(enabled.items.length, 2);

assert.equal(enabled.items[0].title, "Alpha");
assert.equal(enabled.items[0].desktop.mode, "live");
assert.equal(enabled.items[0].desktop.url, "https://custom.alpha.example.com/");
assert.equal(enabled.items[0].desktop.screenshotUrl, "/custom-alpha.png");
assert.equal(enabled.items[0].mobile.mode, "live");
assert.equal(enabled.items[0].mobile.url, "https://custom.alpha.example.com/");

assert.equal(enabled.items[1].title, "Beta");
assert.equal(enabled.items[1].desktop.mode, "screenshot");
assert.ok(enabled.items[1].desktop.embedBlockedReason);
assert.equal(enabled.items[1].mobile.mode, "screenshot");
assert.equal(enabled.items[1].mobile.screenshotUrl, "/beta-mobile.png");

console.log("featured-projects self-check passed");
