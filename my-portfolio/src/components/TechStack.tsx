import Image from "next/image";
import { ScrollReveal } from "./ScrollReveal";
import styles from "./TechStack.module.css";

export interface TechStackItem {
  id: number;
  name: string;
  kind: string;
  logo_url: string;
}

export default function TechStack({ items }: { items: TechStackItem[] }) {
  if (items.length === 0) return null;

  const groupedItems = items.reduce<Record<string, TechStackItem[]>>((groups, item) => {
    const kind = item.kind || "Tools";
    (groups[kind] ??= []).push(item);
    return groups;
  }, {});

  return (
    <section id="tech-stack" className="border-b border-border bg-background px-4 py-16 md:px-10 md:py-24">
      <div className="mx-auto w-full max-w-7xl">
        <ScrollReveal className="mb-10 flex max-w-2xl flex-col gap-3 md:mb-12">
          <span className="text-xs font-bold uppercase tracking-[0.24em] text-muted-foreground">Tech Stack</span>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground md:text-5xl">Tools I use to build.</h2>
        </ScrollReveal>
        <div className={styles.deck}>
          {Object.entries(groupedItems).map(([kind, group]) => (
            <div key={kind} className={styles.slot}>
              <article className={kind === "Background Tools" ? `${styles.card} ${styles.backgroundTools}` : styles.card}>
                <h3 className="text-xs font-bold uppercase tracking-[0.16em] [overflow-wrap:anywhere]">{kind}</h3>
                <ul className={styles.tools}>
                  {group.map((item) => (
                    <li key={item.id} className="flex min-h-10 min-w-0 items-center gap-2.5 sm:gap-3.5">
                      <span className="relative size-7 shrink-0 sm:size-9">
                        <Image src={item.logo_url} alt="" fill className="object-contain p-1" sizes="(max-width: 639px) 28px, 36px" />
                      </span>
                      <span className="text-sm font-medium leading-snug [overflow-wrap:anywhere]">{item.name}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
