import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { checkAuth } from "../../actions";
import {
  checkUrlEmbeddability,
  isMissingColumnError,
  isMissingTableError,
  parseFeaturedProjectCreateInput,
  parseReorderIds,
  safeHttpUrl,
  serializeFeaturedProject,
} from "../../../lib/featured-projects";
import {
  getSupabaseServerClient,
  type FeaturedProjectRow,
  type FeaturedProjectsSettingsRow,
  type PortfolioProjectRow,
} from "../../../lib/supabase";

const MIGRATION_HINT =
  "Featured Projects tables are not created yet. Apply supabase/migrations/20261128000000_create_featured_projects.sql in Supabase first.";
const MOBILE_MIGRATION_HINT =
  "Mobile preview columns are not migrated yet. Apply supabase/migrations/20261128010000_add_mobile_preview_fields.sql in Supabase.";

export async function GET(request: Request) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const checkUrl = searchParams.get("checkUrl");
    if (checkUrl) {
      const result = await checkUrlEmbeddability(checkUrl);
      return NextResponse.json(result);
    }

    const supabase = getSupabaseServerClient();
    const [itemsResult, settingsResult] = await Promise.all([
      supabase
        .from("featured_projects")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true })
        .returns<FeaturedProjectRow[]>(),
      supabase
        .from("featured_projects_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle<FeaturedProjectsSettingsRow>(),
    ]);

    if (isMissingTableError(itemsResult.error) || isMissingTableError(settingsResult.error)) {
      return NextResponse.json(
        {
          error: MIGRATION_HINT,
          migrationRequired: true,
          isEnabled: false,
          items: [],
        },
        { status: 503 },
      );
    }

    if (itemsResult.error) {
      return NextResponse.json({ error: itemsResult.error.message }, { status: 500 });
    }
    if (settingsResult.error) {
      return NextResponse.json({ error: settingsResult.error.message }, { status: 500 });
    }

    const rows = itemsResult.data ?? [];
    const hasMobileColumns =
      rows.length === 0 || Object.prototype.hasOwnProperty.call(rows[0], "mobile_preview_mode");

    return NextResponse.json({
      isEnabled: settingsResult.data ? Boolean(settingsResult.data.is_enabled) : true,
      items: rows.map(serializeFeaturedProject),
      mobileMigrationRequired: !hasMobileColumns,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch featured projects";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const input = parseFeaturedProjectCreateInput(await request.json());
    const supabase = getSupabaseServerClient();

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, project_url, image_url")
      .eq("id", input.project_id)
      .maybeSingle<Pick<PortfolioProjectRow, "id" | "project_url" | "image_url">>();

    if (projectError) {
      return NextResponse.json({ error: projectError.message }, { status: 500 });
    }

    if (!project) {
      return NextResponse.json(
        { error: "Selected project does not exist." },
        { status: 404 },
      );
    }

    let nextSortOrder = input.sort_order;
    if (nextSortOrder === undefined) {
      const { data: lastRow, error: sortError } = await supabase
        .from("featured_projects")
        .select("sort_order")
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle<{ sort_order: number }>();

      if (isMissingTableError(sortError)) {
        return NextResponse.json(
          { error: MIGRATION_HINT, migrationRequired: true },
          { status: 503 },
        );
      }

      nextSortOrder = lastRow ? Number(lastRow.sort_order) + 1 : 0;
    }

    const defaultPreviewUrl = input.preview_url ?? safeHttpUrl(project.project_url);
    const effectiveDesktopMode =
      input.preview_mode === "live" && !defaultPreviewUrl ? "screenshot" : input.preview_mode;
    const effectiveMobileUrl = input.mobile_preview_url ?? null;
    const effectiveMobileMode =
      input.mobile_preview_mode === "live" && !(effectiveMobileUrl ?? defaultPreviewUrl)
        ? "screenshot"
        : input.mobile_preview_mode;

    const fullPayload = {
      project_id: input.project_id,
      preview_url: defaultPreviewUrl,
      preview_image_url: input.preview_image_url,
      preview_mode: effectiveDesktopMode,
      mobile_preview_url: effectiveMobileUrl,
      mobile_preview_image_url: input.mobile_preview_image_url,
      mobile_preview_mode: effectiveMobileMode,
      is_visible: input.is_visible,
      sort_order: nextSortOrder,
    };

    let { data: created, error: insertError } = await supabase
      .from("featured_projects")
      .insert(fullPayload)
      .select("*")
      .single<FeaturedProjectRow>();

    if (isMissingColumnError(insertError)) {
      const retry = await supabase
        .from("featured_projects")
        .insert({
          project_id: input.project_id,
          preview_url: defaultPreviewUrl,
          preview_image_url: input.preview_image_url,
          preview_mode: effectiveDesktopMode,
          is_visible: input.is_visible,
          sort_order: nextSortOrder,
        })
        .select("*")
        .single<FeaturedProjectRow>();

      created = retry.data;
      insertError = retry.error;
    }

    if (isMissingTableError(insertError)) {
      return NextResponse.json(
        { error: MIGRATION_HINT, migrationRequired: true },
        { status: 503 },
      );
    }

    if (insertError || !created) {
      if (insertError?.code === "23505") {
        return NextResponse.json(
          { error: "This project is already in Featured Projects." },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: insertError?.message || MOBILE_MIGRATION_HINT },
        { status: 500 },
      );
    }

    revalidatePath("/");
    return NextResponse.json(serializeFeaturedProject(created), { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to add featured project";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const supabase = getSupabaseServerClient();

    if (typeof body?.is_enabled === "boolean") {
      const { data: settings, error } = await supabase
        .from("featured_projects_settings")
        .upsert({ id: 1, is_enabled: body.is_enabled }, { onConflict: "id" })
        .select("*")
        .single<FeaturedProjectsSettingsRow>();

      if (isMissingTableError(error)) {
        return NextResponse.json(
          { error: MIGRATION_HINT, migrationRequired: true },
          { status: 503 },
        );
      }

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      revalidatePath("/");
      return NextResponse.json({ isEnabled: Boolean(settings.is_enabled) });
    }

    if ("orderedIds" in (body ?? {})) {
      const orderedIds = parseReorderIds(body.orderedIds);
      const updates = await Promise.all(
        orderedIds.map((id, index) =>
          supabase
            .from("featured_projects")
            .update({ sort_order: index })
            .eq("id", id),
        ),
      );

      const failed = updates.find((result) => result.error);
      if (failed?.error) {
        if (isMissingTableError(failed.error)) {
          return NextResponse.json(
            { error: MIGRATION_HINT, migrationRequired: true },
            { status: 503 },
          );
        }
        return NextResponse.json({ error: failed.error.message }, { status: 500 });
      }

      revalidatePath("/");
      return NextResponse.json({ success: true, orderedIds });
    }

    return NextResponse.json(
      { error: "Provide either is_enabled or orderedIds" },
      { status: 400 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update featured projects";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
