import Hero from "../components/Hero";
import FeaturedProjects from "../components/FeaturedProjects";
import AboutCylinder from "../components/AboutCylinder";
import WorkGrid from "../components/WorkGrid";
import Contact from "../components/Contact";
import TechStack from "../components/TechStack";
import GithubActivity from "../components/GithubActivity";
import Clients from "../components/Clients";
import Testimonials from "../components/Testimonials";
import HardwareProjects from "../components/HardwareProjects";
import { resolveGraphicDimensions, serializeProject } from "../lib/project-mappers";
import {
  collectEmbedBlockReasons,
  isMissingTableError,
  resolvePublicFeaturedShowcase,
} from "../lib/featured-projects";
import {
  getSupabaseServerClient,
  type FeaturedProjectRow,
  type FeaturedProjectsSettingsRow,
  type PortfolioClientRow,
  type PortfolioProjectRow,
  type PortfolioTechStackRow,
} from "../lib/supabase";

// Revalidate every 60 seconds so admin changes reflect quickly
export const revalidate = 60;

export default async function Home() {
  let projects: PortfolioProjectRow[] = [];
  let techStack: PortfolioTechStackRow[] = [];
  let clients: PortfolioClientRow[] | null = null;
  let featuredRows: FeaturedProjectRow[] = [];
  let featuredSettings: FeaturedProjectsSettingsRow | null = null;
  let featuredTablesReady = true;

  try {
    const supabase = getSupabaseServerClient();
    const [
      projectsResult,
      techStackResult,
      clientsResult,
      featuredResult,
      featuredSettingsResult,
    ] = await Promise.all([
      supabase
        .from("projects")
        .select("*")
        .order("display_index", { ascending: true })
        .order("id", { ascending: false })
        .returns<PortfolioProjectRow[]>(),
      supabase
        .from("tech_stack")
        .select("*")
        .order("id", { ascending: true })
        .returns<PortfolioTechStackRow[]>(),
      supabase
        .from("clients")
        .select("*")
        .eq("is_visible", true)
        .order("display_index", { ascending: true })
        .order("id", { ascending: true })
        .returns<PortfolioClientRow[]>(),
      supabase
        .from("featured_projects")
        .select("*")
        .eq("is_visible", true)
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true })
        .returns<FeaturedProjectRow[]>(),
      supabase
        .from("featured_projects_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle<FeaturedProjectsSettingsRow>(),
    ]);

    if (projectsResult.error) {
      console.warn("Projects could not be loaded.", projectsResult.error);
    } else {
      projects = projectsResult.data;
    }

    if (techStackResult.error) {
      console.warn("Tech stack could not be loaded.", techStackResult.error);
    } else {
      techStack = techStackResult.data;
    }

    if (clientsResult.error) {
      console.warn(
        "Client logos could not be loaded. Rendering the local fallback logos.",
        clientsResult.error,
      );
    } else {
      clients = clientsResult.data;
    }

    if (
      isMissingTableError(featuredResult.error) ||
      isMissingTableError(featuredSettingsResult.error)
    ) {
      featuredTablesReady = false;
    } else {
      if (featuredResult.error) {
        console.warn("Featured projects could not be loaded.", featuredResult.error);
      } else {
        featuredRows = featuredResult.data;
      }

      if (featuredSettingsResult.error) {
        console.warn(
          "Featured projects settings could not be loaded.",
          featuredSettingsResult.error,
        );
      } else {
        featuredSettings = featuredSettingsResult.data;
      }
    }
  } catch (error) {
    console.warn(
      "Supabase connection failed during build on the home page. Pre-rendering with local fallbacks.",
      error,
    );
  }

  const serializedProjects = projects.map(serializeProject);
  const [initialGraphicDimensions, embedBlockReasons] = await Promise.all([
    resolveGraphicDimensions(serializedProjects),
    featuredTablesReady && featuredRows.length > 0
      ? collectEmbedBlockReasons(featuredRows, serializedProjects)
      : Promise.resolve({}),
  ]);
  const featuredShowcase = featuredTablesReady
    ? resolvePublicFeaturedShowcase(
        featuredSettings,
        featuredRows,
        serializedProjects,
        embedBlockReasons,
      )
    : { isEnabled: false, items: [] };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <Hero />
      <FeaturedProjects
        isEnabled={featuredShowcase.isEnabled}
        items={featuredShowcase.items}
      />
      <GithubActivity />
      <TechStack items={techStack} />
      <AboutCylinder projects={serializedProjects} />
      <WorkGrid
        initialProjects={serializedProjects}
        initialGraphicDimensions={initialGraphicDimensions}
      />
      <HardwareProjects projects={serializedProjects} />
      <div id="client-feedback" className="border-y border-border bg-background">
        <Clients items={clients} />
        <Testimonials />
      </div>
      <Contact />
    </main>
  );
}

