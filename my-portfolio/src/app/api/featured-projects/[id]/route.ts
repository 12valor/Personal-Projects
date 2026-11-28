import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { checkAuth } from "../../../actions";
import {
  isMissingColumnError,
  parseFeaturedProjectUpdateInput,
  serializeFeaturedProject,
} from "../../../../lib/featured-projects";
import {
  getSupabaseServerClient,
  type FeaturedProjectRow,
} from "../../../../lib/supabase";

function parseFeaturedId(id: string): number | null {
  const parsed = Number(id);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const featuredId = parseFeaturedId(id);
    if (!featuredId) {
      return NextResponse.json({ error: "Invalid featured project ID" }, { status: 400 });
    }

    const update = parseFeaturedProjectUpdateInput(await request.json());
    const supabase = getSupabaseServerClient();

    let { data: updated, error } = await supabase
      .from("featured_projects")
      .update(update)
      .eq("id", featuredId)
      .select("*")
      .maybeSingle<FeaturedProjectRow>();

    if (isMissingColumnError(error)) {
      const legacyUpdate: Record<string, unknown> = {};
      if ("preview_url" in update) legacyUpdate.preview_url = update.preview_url;
      if ("preview_image_url" in update) legacyUpdate.preview_image_url = update.preview_image_url;
      if ("preview_mode" in update) legacyUpdate.preview_mode = update.preview_mode;
      if ("is_visible" in update) legacyUpdate.is_visible = update.is_visible;
      if ("sort_order" in update) legacyUpdate.sort_order = update.sort_order;

      if (Object.keys(legacyUpdate).length === 0) {
        return NextResponse.json(
          {
            error:
              "Apply supabase/migrations/20261128010000_add_mobile_preview_fields.sql in Supabase to save mobile preview settings.",
            mobileMigrationRequired: true,
          },
          { status: 503 },
        );
      }

      const retry = await supabase
        .from("featured_projects")
        .update(legacyUpdate)
        .eq("id", featuredId)
        .select("*")
        .maybeSingle<FeaturedProjectRow>();

      updated = retry.data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!updated) {
      return NextResponse.json({ error: "Featured project not found" }, { status: 404 });
    }

    revalidatePath("/");
    return NextResponse.json(serializeFeaturedProject(updated));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update featured project";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const featuredId = parseFeaturedId(id);
    if (!featuredId) {
      return NextResponse.json({ error: "Invalid featured project ID" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { error } = await supabase
      .from("featured_projects")
      .delete()
      .eq("id", featuredId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidatePath("/");
    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to remove featured project";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
