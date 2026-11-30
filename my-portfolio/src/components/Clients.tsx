import type { PortfolioClientRow } from "../lib/supabase";
import LogoMarquee, {
  type LogoMarqueeItem,
} from "./ui/logo-marquee";
import { ScrollReveal } from "./ScrollReveal";

const FALLBACK_CLIENTS: LogoMarqueeItem[] = [
  {
    id: "adrianos-coffee",
    name: "Adriano's Coffee",
    src: "/clients/adrianos-coffee.svg",
  },
  {
    id: "roastbloxx",
    name: "RoastBloxx",
    src: "/clients/roastbloxx.svg",
  },
  {
    id: "technowatch",
    name: "Technowatch",
    src: "/clients/technowatch.svg",
  },
  {
    id: "sherack-dojillo",
    name: "Sherack Dojillo",
    src: "/clients/sherack-dojillo.svg",
  },
];

interface ClientsProps {
  items: PortfolioClientRow[] | null;
}

export default function Clients({ items }: ClientsProps) {
  const clientItems: LogoMarqueeItem[] =
    items === null
      ? FALLBACK_CLIENTS
      : items.map((item) => ({
          id: item.id,
          name: item.name,
          src: item.logo_url,
          href: item.website_url || undefined,
        }));

  if (clientItems.length === 0) return null;

  return (
    <section
      id="clients"
      aria-label="Clients and collaborators"
      className="relative scroll-mt-20 overflow-hidden pt-12 sm:pt-16"
    >
      <ScrollReveal className="mx-auto mb-3 max-w-5xl px-4 text-center sm:mb-5 sm:px-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground sm:text-sm">
          Trusted by clients &amp; collaborators
        </h2>
      </ScrollReveal>

      <ScrollReveal
        delay={0.1}
        className="mx-auto w-full max-w-6xl px-4 sm:px-6"
      >
        <LogoMarquee
          logos={clientItems}
          speed="30s"
        />
      </ScrollReveal>
    </section>
  );
}
