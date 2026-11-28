"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Image as ImageIcon,
  Laptop,
  Loader2,
  Plus,
  Save,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import {
  formatShortDescription,
  safeHttpUrl,
  safeImageUrl,
  type EmbedCheckResult,
  type FeaturedPreviewMode,
  type SerializedFeaturedProject,
} from "@/src/lib/featured-projects";
import MacBookMockup from "@/src/components/MacBookMockup";
import IPhoneProMockup from "@/src/components/IPhoneProMockup";
import FeaturedPreviewViewport from "@/src/components/FeaturedPreviewViewport";

export interface FeaturedCandidateProject {
  id: number;
  title: string;
  category: string;
  description?: string | null;
  image_url?: string | null;
  project_url?: string | null;
}

interface FeaturedProjectsManagerProps {
  projects: FeaturedCandidateProject[];
  uploadFilesClientSide: (files: File[]) => Promise<string[]>;
}

interface EditorDraft {
  preview_url: string;
  preview_image_url: string;
  preview_mode: FeaturedPreviewMode;
  mobile_preview_url: string;
  mobile_preview_image_url: string;
  mobile_preview_mode: FeaturedPreviewMode;
  is_visible: boolean;
}

export default function FeaturedProjectsManager({
  projects,
  uploadFilesClientSide,
}: FeaturedProjectsManagerProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<"desktop" | "mobile" | null>(null);
  const [isEnabled, setIsEnabled] = useState(true);
  const [items, setItems] = useState<SerializedFeaturedProject[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedProjectToAdd, setSelectedProjectToAdd] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [mobileMigrationRequired, setMobileMigrationRequired] = useState(false);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [embedChecks, setEmbedChecks] = useState<Record<string, EmbedCheckResult>>({});

  const [draft, setDraft] = useState<EditorDraft>({
    preview_url: "",
    preview_image_url: "",
    preview_mode: "live",
    mobile_preview_url: "",
    mobile_preview_image_url: "",
    mobile_preview_mode: "live",
    is_visible: true,
  });

  const projectById = useMemo(() => {
    const map = new Map<number, FeaturedCandidateProject>();
    for (const project of projects) {
      map.set(project.id, project);
    }
    return map;
  }, [projects]);

  const availableProjects = useMemo(() => {
    const featuredProjectIds = new Set(items.map((item) => item.project_id));
    return projects.filter((project) => !featuredProjectIds.has(project.id));
  }, [projects, items]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );

  const selectedProject = selectedItem ? projectById.get(selectedItem.project_id) ?? null : null;

  const syncDraftFromItem = useCallback((item: SerializedFeaturedProject | null) => {
    if (!item) {
      setDraft({
        preview_url: "",
        preview_image_url: "",
        preview_mode: "live",
        mobile_preview_url: "",
        mobile_preview_image_url: "",
        mobile_preview_mode: "live",
        is_visible: true,
      });
      return;
    }

    setDraft({
      preview_url: item.preview_url ?? "",
      preview_image_url: item.preview_image_url ?? "",
      preview_mode: item.preview_mode,
      mobile_preview_url: item.mobile_preview_url ?? "",
      mobile_preview_image_url: item.mobile_preview_image_url ?? "",
      mobile_preview_mode: item.mobile_preview_mode,
      is_visible: item.is_visible,
    });
  }, []);

  const fetchFeaturedProjects = useCallback(
    async (preferredSelectId?: number | null) => {
      setLoading(true);
      setErrorMessage("");
      try {
        const res = await fetch("/api/featured-projects");
        const data = await res.json().catch(() => null);

        if (res.status === 503 && data?.migrationRequired) {
          setMigrationRequired(true);
          setErrorMessage(data.error || "Database migration required.");
          setItems([]);
          setIsEnabled(false);
          return;
        }

        if (!res.ok) {
          throw new Error(data?.error || "Failed to load featured projects");
        }

        setMigrationRequired(false);
        setMobileMigrationRequired(Boolean(data?.mobileMigrationRequired));
        const loadedItems: SerializedFeaturedProject[] = Array.isArray(data?.items)
          ? data.items
          : [];
        setIsEnabled(Boolean(data?.isEnabled));
        setItems(loadedItems);

        const nextSelected =
          (preferredSelectId && loadedItems.find((item) => item.id === preferredSelectId)) ||
          (selectedId && loadedItems.find((item) => item.id === selectedId)) ||
          loadedItems[0] ||
          null;

        setSelectedId(nextSelected?.id ?? null);
        syncDraftFromItem(nextSelected);
      } catch (error) {
        console.error(error);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to load featured projects",
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedId, syncDraftFromItem],
  );

  useEffect(() => {
    fetchFeaturedProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resolvedDesktopUrl =
    safeHttpUrl(draft.preview_url) ?? safeHttpUrl(selectedProject?.project_url);
  const resolvedDesktopScreenshot =
    safeImageUrl(draft.preview_image_url) ?? safeImageUrl(selectedProject?.image_url);
  const resolvedMobileUrl =
    safeHttpUrl(draft.mobile_preview_url) ?? resolvedDesktopUrl;
  const resolvedMobileScreenshot = safeImageUrl(draft.mobile_preview_image_url);

  // Check iframe embeddability via server HEAD probe when live URLs change
  useEffect(() => {
    const urls = new Set<string>();
    if (draft.preview_mode === "live" && resolvedDesktopUrl) urls.add(resolvedDesktopUrl);
    if (draft.mobile_preview_mode === "live" && resolvedMobileUrl) urls.add(resolvedMobileUrl);

    const pending = Array.from(urls).filter((url) => !(url in embedChecks));
    if (pending.length === 0) return;

    let cancelled = false;
    Promise.all(
      pending.map(async (url) => {
        try {
          const res = await fetch(
            `/api/featured-projects?checkUrl=${encodeURIComponent(url)}`,
          );
          if (!res.ok) return null;
          const result = (await res.json()) as EmbedCheckResult;
          return [url, result] as const;
        } catch {
          return null;
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const updates: Record<string, EmbedCheckResult> = {};
      for (const entry of results) {
        if (entry) updates[entry[0]] = entry[1];
      }
      if (Object.keys(updates).length > 0) {
        setEmbedChecks((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    draft.preview_mode,
    draft.mobile_preview_mode,
    resolvedDesktopUrl,
    resolvedMobileUrl,
    embedChecks,
  ]);

  const desktopEmbedBlock =
    resolvedDesktopUrl && draft.preview_mode === "live"
      ? embedChecks[resolvedDesktopUrl]?.reason ?? null
      : null;
  const mobileEmbedBlock =
    resolvedMobileUrl && draft.mobile_preview_mode === "live"
      ? embedChecks[resolvedMobileUrl]?.reason ?? null
      : null;

  const effectiveDesktopMode: FeaturedPreviewMode =
    draft.preview_mode === "live" && resolvedDesktopUrl && !desktopEmbedBlock
      ? "live"
      : "screenshot";
  const effectiveMobileMode: FeaturedPreviewMode =
    draft.mobile_preview_mode === "live" && resolvedMobileUrl && !mobileEmbedBlock
      ? "live"
      : "screenshot";

  const handleSelectItem = (item: SerializedFeaturedProject) => {
    setSelectedId(item.id);
    syncDraftFromItem(item);
    setStatusMessage("");
    setErrorMessage("");
  };

  const handleToggleSectionEnabled = async () => {
    const nextEnabled = !isEnabled;
    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch("/api/featured-projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_enabled: nextEnabled }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update section visibility");
      }
      setIsEnabled(Boolean(data.isEnabled));
      setStatusMessage(
        data.isEnabled
          ? "Featured Projects section is now enabled on the public portfolio."
          : "Featured Projects section is now hidden on the public portfolio.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to update section status",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectToAdd) return;

    const projectId = Number(selectedProjectToAdd);
    const targetProject = projectById.get(projectId);
    const defaultUrl = safeHttpUrl(targetProject?.project_url);

    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch("/api/featured-projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          preview_url: defaultUrl,
          preview_image_url: null,
          preview_mode: defaultUrl ? "live" : "screenshot",
          mobile_preview_url: null,
          mobile_preview_image_url: null,
          mobile_preview_mode: defaultUrl ? "live" : "screenshot",
          is_visible: true,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to add featured project");
      }

      setSelectedProjectToAdd("");
      await fetchFeaturedProjects(data.id);
      setStatusMessage("Project added to Featured Projects.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to add featured project",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch(`/api/featured-projects/${selectedItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preview_url: draft.preview_url.trim() || null,
          preview_image_url: draft.preview_image_url.trim() || null,
          preview_mode: draft.preview_mode,
          mobile_preview_url: draft.mobile_preview_url.trim() || null,
          mobile_preview_image_url: draft.mobile_preview_image_url.trim() || null,
          mobile_preview_mode: draft.mobile_preview_mode,
          is_visible: draft.is_visible,
        }),
      });
      const updated = await res.json().catch(() => null);
      if (res.status === 503 && updated?.mobileMigrationRequired) {
        setMobileMigrationRequired(true);
        throw new Error(updated.error);
      }
      if (!res.ok) {
        throw new Error(updated?.error || "Failed to save changes");
      }

      setItems((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      syncDraftFromItem(updated);
      setStatusMessage("Featured project settings saved.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to save changes",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleVisible = async (item: SerializedFeaturedProject) => {
    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch(`/api/featured-projects/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_visible: !item.is_visible }),
      });
      const updated = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(updated?.error || "Failed to update visibility");
      }

      setItems((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry)),
      );
      if (selectedId === updated.id) {
        setDraft((prev) => ({ ...prev, is_visible: updated.is_visible }));
      }
      setStatusMessage(
        updated.is_visible ? "Featured project shown." : "Featured project hidden.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to toggle visibility",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveItem = async (item: SerializedFeaturedProject) => {
    const title = projectById.get(item.project_id)?.title ?? `Project #${item.project_id}`;
    if (
      !confirm(
        `Remove "${title}" from Featured Projects? Its original record in Selected Works will remain untouched.`,
      )
    ) {
      return;
    }

    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch(`/api/featured-projects/${item.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to remove featured project");
      }

      const remaining = items.filter((entry) => entry.id !== item.id);
      setItems(remaining);
      if (selectedId === item.id) {
        const next = remaining[0] ?? null;
        setSelectedId(next?.id ?? null);
        syncDraftFromItem(next);
      }
      setStatusMessage("Removed from Featured Projects.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to remove featured project",
      );
    } finally {
      setSaving(false);
    }
  };

  const persistReorder = async (nextItems: SerializedFeaturedProject[]) => {
    const previousItems = items;
    const normalized = nextItems.map((item, idx) => ({ ...item, sort_order: idx }));
    setItems(normalized);
    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      const res = await fetch("/api/featured-projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: normalized.map((item) => item.id) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save order");
      }
      setStatusMessage("Showcase order updated.");
    } catch (error) {
      setItems(previousItems);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to save order",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    void persistReorder(reordered);
  };

  const handleDropOnItem = (targetId: number) => {
    setDragOverId(null);
    if (draggedId === null || draggedId === targetId) {
      setDraggedId(null);
      return;
    }

    const fromIndex = items.findIndex((item) => item.id === draggedId);
    const toIndex = items.findIndex((item) => item.id === targetId);
    setDraggedId(null);
    if (fromIndex < 0 || toIndex < 0) return;

    const reordered = [...items];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    void persistReorder(reordered);
  };

  const handleScreenshotUpload = async (
    target: "desktop" | "mobile",
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setUploadingTarget(target);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const [uploadedUrl] = await uploadFilesClientSide([file]);
      setDraft((prev) =>
        target === "desktop"
          ? { ...prev, preview_image_url: uploadedUrl }
          : { ...prev, mobile_preview_image_url: uploadedUrl },
      );
      setStatusMessage(
        `${target === "desktop" ? "Desktop" : "Mobile"} screenshot uploaded. Click Save Changes to persist.`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Screenshot upload failed",
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 text-gray-900">
      {/* Master Section Controls */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Featured Projects Showcase</h2>
          <p className="text-xs text-gray-500 mt-1">
            Curate projects from Selected Works for the featured MacBook &amp; iPhone carousel. Removing a project here keeps its Selected Works entry intact.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${
              isEnabled
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-gray-200 bg-gray-100 text-gray-600"
            }`}
          >
            {isEnabled ? "Section Enabled" : "Section Disabled"}
          </span>

          <button
            type="button"
            disabled={saving || migrationRequired || loading}
            onClick={handleToggleSectionEnabled}
            className={`px-4 py-2 rounded-md text-xs font-bold transition-colors disabled:opacity-50 ${
              isEnabled
                ? "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                : "bg-black text-white hover:bg-gray-800"
            }`}
          >
            {isEnabled ? "Disable Section" : "Enable Section"}
          </button>
        </div>
      </div>

      {/* Migration Banners */}
      {migrationRequired && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 flex gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Database migration required</p>
            <p className="text-xs leading-relaxed text-amber-900">
              Apply{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                supabase/migrations/20261128000000_create_featured_projects.sql
              </code>{" "}
              and{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                supabase/migrations/20261128010000_add_mobile_preview_fields.sql
              </code>{" "}
              in Supabase, then refresh this tab.
            </p>
          </div>
        </div>
      )}

      {!migrationRequired && mobileMigrationRequired && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 flex gap-3 items-start">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">Mobile preview columns not migrated yet</p>
            <p className="mt-0.5 text-amber-900">
              Apply{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                supabase/migrations/20261128010000_add_mobile_preview_fields.sql
              </code>{" "}
              in Supabase to persist independent mobile preview settings. Desktop settings continue working normally.
            </p>
          </div>
        </div>
      )}

      {/* Feedback Alerts */}
      {errorMessage && !migrationRequired && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {errorMessage}
        </div>
      )}
      {statusMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {statusMessage}
        </div>
      )}

      {/* Add Existing Project Selector */}
      <form
        onSubmit={handleAddProject}
        className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-end gap-4"
      >
        <div className="flex-1 space-y-1.5">
          <label
            htmlFor="featured-project-select"
            className="text-xs font-bold uppercase tracking-wider text-gray-700 block"
          >
            Add from Selected Works
          </label>
          <select
            id="featured-project-select"
            value={selectedProjectToAdd}
            onChange={(e) => setSelectedProjectToAdd(e.target.value)}
            disabled={saving || migrationRequired || availableProjects.length === 0}
            className="w-full border border-gray-300 rounded px-3.5 py-2.5 text-sm bg-white text-gray-900 focus:outline-none focus:border-black disabled:bg-gray-50 disabled:text-gray-400"
          >
            <option value="">
              {availableProjects.length === 0
                ? "All Selected Works projects are already featured"
                : "Select a project to feature..."}
            </option>
            {availableProjects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title} — {project.category}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={!selectedProjectToAdd || saving || migrationRequired}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-black text-white text-sm font-medium rounded hover:bg-gray-800 transition-colors disabled:opacity-50 shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add to Featured</span>
        </button>
      </form>

      {/* Main Split Management Area */}
      {loading ? (
        <div className="bg-white border border-gray-200 rounded-lg p-12 flex items-center justify-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading featured projects...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-lg p-12 text-center text-gray-500">
          <p className="font-medium text-gray-700">No featured projects yet.</p>
          <p className="text-xs text-gray-400 mt-1">
            Select a project above to add it to the public Coverflow showcase.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.3fr)] gap-6 items-start">
          {/* Left: Ordered List */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                Showcase Order ({items.length})
              </h3>
              <span className="text-[11px] text-gray-400">Drag or use arrows</span>
            </div>

            <ul className="divide-y divide-gray-100">
              {items.map((item, index) => {
                const linked = projectById.get(item.project_id);
                const isSelected = item.id === selectedId;
                const thumb = item.preview_image_url || linked?.image_url || "";

                return (
                  <li
                    key={item.id}
                    draggable={!saving}
                    onDragStart={() => setDraggedId(item.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverId !== item.id) setDragOverId(item.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === item.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropOnItem(item.id);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={`p-4 transition-colors ${
                      isSelected ? "bg-gray-50 ring-1 ring-inset ring-black/10" : "hover:bg-gray-50/70"
                    } ${dragOverId === item.id ? "border-t-2 border-t-black" : ""}`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="cursor-grab text-gray-400 hover:text-gray-600 shrink-0"
                        title="Drag to reorder"
                        aria-hidden="true"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>

                      <button
                        type="button"
                        onClick={() => handleSelectItem(item)}
                        className="flex flex-1 min-w-0 items-center gap-3 text-left"
                      >
                        <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded border border-gray-200 bg-gray-100">
                          {thumb ? (
                            <Image
                              src={thumb}
                              alt={linked?.title ?? "Project"}
                              fill
                              sizes="64px"
                              className="object-cover object-top"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-400">
                              No img
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {linked?.title ?? `Missing Project (#${item.project_id})`}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                                item.preview_mode === "live"
                                  ? "border-blue-200 bg-blue-50 text-blue-700"
                                  : "border-purple-200 bg-purple-50 text-purple-700"
                              }`}
                            >
                              <Laptop className="h-2.5 w-2.5" />
                              {item.preview_mode === "live" ? "Live" : "Image"}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                                item.mobile_preview_mode === "live"
                                  ? "border-blue-200 bg-blue-50 text-blue-700"
                                  : "border-purple-200 bg-purple-50 text-purple-700"
                              }`}
                            >
                              <Smartphone className="h-2.5 w-2.5" />
                              {item.mobile_preview_mode === "live" ? "Live" : "Image"}
                            </span>
                            {!item.is_visible && (
                              <span className="rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 font-medium text-gray-500">
                                Hidden
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Reorder, Visibility & Remove Controls */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={saving || index === 0}
                          onClick={() => handleMove(index, -1)}
                          aria-label={`Move ${linked?.title ?? "project"} up`}
                          className="p-1.5 rounded text-gray-500 hover:bg-gray-200/70 hover:text-black disabled:opacity-30"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={saving || index === items.length - 1}
                          onClick={() => handleMove(index, 1)}
                          aria-label={`Move ${linked?.title ?? "project"} down`}
                          className="p-1.5 rounded text-gray-500 hover:bg-gray-200/70 hover:text-black disabled:opacity-30"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleQuickToggleVisible(item)}
                          title={item.is_visible ? "Hide from public showcase" : "Show on public showcase"}
                          aria-label={
                            item.is_visible
                              ? `Hide ${linked?.title ?? "project"}`
                              : `Show ${linked?.title ?? "project"}`
                          }
                          className="p-1.5 rounded text-gray-500 hover:bg-gray-200/70 hover:text-black"
                        >
                          {item.is_visible ? (
                            <Eye className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <EyeOff className="h-4 w-4 text-gray-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleRemoveItem(item)}
                          title="Remove from Featured Projects"
                          aria-label={`Remove ${linked?.title ?? "project"} from Featured Projects`}
                          className="p-1.5 rounded text-gray-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right: Live MacBook + iPhone Pro Composite Preview & Config Form */}
          {selectedItem && (
            <div className="space-y-6">
              {/* Composite Preview Card */}
              <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                      MacBook &amp; iPhone Pro Live Preview
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Verifies how {selectedProject?.title ?? "this project"} renders in the active center slot.
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-gray-500">
                    Desktop: {effectiveDesktopMode} · Mobile: {effectiveMobileMode}
                  </span>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50/80 px-5 pt-6 pb-8 sm:px-8">
                  <div className="relative mx-auto max-w-[500px]">
                    <MacBookMockup className="w-full">
                      <FeaturedPreviewViewport
                        title={selectedProject?.title ?? "Featured Project"}
                        variant="desktop"
                        previewMode={effectiveDesktopMode}
                        previewUrl={resolvedDesktopUrl}
                        screenshotUrl={resolvedDesktopScreenshot}
                        embedBlockedReason={desktopEmbedBlock}
                        interactive={true}
                        mountIframe={true}
                        viewportWidth={1440}
                        imageSizes="(max-width: 1024px) 90vw, 480px"
                      />
                    </MacBookMockup>

                    <div className="absolute right-[-4%] bottom-[-4%] z-20 w-[19%]">
                      <IPhoneProMockup className="w-full">
                        <FeaturedPreviewViewport
                          title={selectedProject?.title ?? "Featured Project"}
                          variant="mobile"
                          previewMode={effectiveMobileMode}
                          previewUrl={resolvedMobileUrl}
                          screenshotUrl={resolvedMobileScreenshot}
                          embedBlockedReason={mobileEmbedBlock}
                          interactive={true}
                          mountIframe={true}
                          viewportWidth={393}
                          imageSizes="140px"
                        />
                      </IPhoneProMockup>
                    </div>
                  </div>

                  {selectedProject && (
                    <div className="mt-7 text-center max-w-md mx-auto">
                      <p className="text-base font-semibold text-gray-900">
                        {selectedProject.title}
                      </p>
                      {selectedProject.description && (
                        <p className="mt-1 text-xs text-gray-500 line-clamp-2">
                          {formatShortDescription(selectedProject.description)}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Live Embeddability Warnings */}
                {(desktopEmbedBlock || mobileEmbedBlock) && (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                      <div>
                        <p className="font-semibold">Iframe embedding restricted by target website</p>
                        <p className="text-amber-900 mt-0.5">
                          {desktopEmbedBlock || mobileEmbedBlock}. The public showcase automatically falls back to screenshots so visitors never see a broken iframe.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pl-6">
                      {desktopEmbedBlock && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, preview_mode: "screenshot" }))
                          }
                          className="rounded border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          Switch Desktop to Screenshot
                        </button>
                      )}
                      {mobileEmbedBlock && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              mobile_preview_mode: "screenshot",
                            }))
                          }
                          className="rounded border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          Switch Mobile to Screenshot
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Configuration Form */}
              <form
                onSubmit={handleSaveSelected}
                className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm space-y-6"
              >
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="text-sm font-bold text-gray-900">
                    Configure: {selectedProject?.title ?? `Project #${selectedItem.project_id}`}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Title and description stay synced automatically with Selected Works.
                  </p>
                </div>

                {/* DESKTOP PREVIEW CONFIGURATION */}
                <fieldset className="space-y-4 rounded-lg border border-gray-200 p-4">
                  <legend className="px-1.5 text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                    <Laptop className="h-3.5 w-3.5" />
                    <span>Desktop Preview (MacBook)</span>
                  </legend>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, preview_mode: "live" }))}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
                        draft.preview_mode === "live"
                          ? "border-black bg-black text-white"
                          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Live Website</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, preview_mode: "screenshot" }))
                      }
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
                        draft.preview_mode === "screenshot"
                          ? "border-black bg-black text-white"
                          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>Screenshot</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="featured-desktop-url"
                        className="text-xs font-semibold text-gray-700"
                      >
                        Desktop Preview URL
                      </label>
                      {selectedProject?.project_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              preview_url: selectedProject.project_url || "",
                            }))
                          }
                          className="text-xs font-medium text-blue-600 hover:text-blue-800"
                        >
                          Use project URL
                        </button>
                      )}
                    </div>
                    <input
                      id="featured-desktop-url"
                      type="url"
                      value={draft.preview_url}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, preview_url: e.target.value }))
                      }
                      placeholder={selectedProject?.project_url || "https://example.com"}
                      className="w-full border border-gray-300 rounded px-3.5 py-2 text-sm bg-white text-gray-900 focus:outline-none focus:border-black"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700 block">
                      Desktop Screenshot (also used on inactive side slides &amp; fallback)
                    </label>
                    <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50/70 p-3.5">
                      {draft.preview_image_url ? (
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                          <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded border border-gray-200 bg-white">
                            <Image
                              src={draft.preview_image_url}
                              alt="Desktop screenshot"
                              fill
                              sizes="112px"
                              className="object-cover object-top"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                              <Upload className="h-3.5 w-3.5" />
                              <span>
                                {uploadingTarget === "desktop" ? "Uploading..." : "Replace"}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingTarget !== null}
                                onChange={(e) => handleScreenshotUpload("desktop", e)}
                                className="sr-only"
                              />
                            </label>
                            <button
                              type="button"
                              disabled={uploadingTarget !== null}
                              onClick={() =>
                                setDraft((prev) => ({ ...prev, preview_image_url: "" }))
                              }
                              className="text-xs font-medium text-red-600 hover:text-red-800"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <p className="text-xs text-gray-500">
                            {selectedProject?.image_url
                              ? "Inheriting Selected Works cover image. Upload a custom 16:10 screenshot to override."
                              : "No desktop screenshot uploaded yet."}
                          </p>
                          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {uploadingTarget === "desktop" ? "Uploading..." : "Upload"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingTarget !== null}
                              onChange={(e) => handleScreenshotUpload("desktop", e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                </fieldset>

                {/* MOBILE PREVIEW CONFIGURATION */}
                <fieldset className="space-y-4 rounded-lg border border-gray-200 p-4">
                  <legend className="px-1.5 text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Mobile Preview (iPhone Pro)</span>
                  </legend>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, mobile_preview_mode: "live" }))
                      }
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
                        draft.mobile_preview_mode === "live"
                          ? "border-black bg-black text-white"
                          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Live Website</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          mobile_preview_mode: "screenshot",
                        }))
                      }
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
                        draft.mobile_preview_mode === "screenshot"
                          ? "border-black bg-black text-white"
                          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>Screenshot</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="featured-mobile-url"
                      className="text-xs font-semibold text-gray-700 block"
                    >
                      Mobile Preview URL (Optional)
                    </label>
                    <input
                      id="featured-mobile-url"
                      type="url"
                      value={draft.mobile_preview_url}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          mobile_preview_url: e.target.value,
                        }))
                      }
                      placeholder={
                        resolvedDesktopUrl
                          ? `Inherits ${resolvedDesktopUrl}`
                          : "https://example.com"
                      }
                      className="w-full border border-gray-300 rounded px-3.5 py-2 text-sm bg-white text-gray-900 focus:outline-none focus:border-black"
                    />
                    <p className="text-[11px] text-gray-400">
                      Leave blank to render the desktop live URL inside a 393px mobile viewport automatically.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-700 block">
                      Mobile Screenshot (Recommended 9:19.5 portrait)
                    </label>
                    <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50/70 p-3.5">
                      {draft.mobile_preview_image_url ? (
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                          <div className="relative h-24 w-12 shrink-0 overflow-hidden rounded border border-gray-200 bg-white">
                            <Image
                              src={draft.mobile_preview_image_url}
                              alt="Mobile screenshot"
                              fill
                              sizes="48px"
                              className="object-cover object-top"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                              <Upload className="h-3.5 w-3.5" />
                              <span>
                                {uploadingTarget === "mobile" ? "Uploading..." : "Replace"}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingTarget !== null}
                                onChange={(e) => handleScreenshotUpload("mobile", e)}
                                className="sr-only"
                              />
                            </label>
                            <button
                              type="button"
                              disabled={uploadingTarget !== null}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  mobile_preview_image_url: "",
                                }))
                              }
                              className="text-xs font-medium text-red-600 hover:text-red-800"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <p className="text-xs text-gray-500">
                            Upload a portrait mobile screenshot for Screenshot mode or fallback when live embedding is blocked.
                          </p>
                          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {uploadingTarget === "mobile" ? "Uploading..." : "Upload"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingTarget !== null}
                              onChange={(e) => handleScreenshotUpload("mobile", e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                </fieldset>

                {/* Visibility Toggle */}
                <label className="flex w-fit items-center gap-2.5 text-sm font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.is_visible}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, is_visible: e.target.checked }))
                    }
                    className="size-4 rounded border-gray-300"
                  />
                  Show this project in the public Featured Projects showcase
                </label>

                <div className="pt-4 border-t border-gray-100 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving || uploadingTarget !== null}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-black text-white text-sm font-medium rounded hover:bg-gray-800 transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>{saving ? "Saving..." : "Save Changes"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
