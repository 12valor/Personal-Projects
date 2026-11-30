import Image from "next/image";
import type { CSSProperties } from "react";
import styles from "./logo-marquee.module.css";

export type LogoMarqueeItem = {
  id: string | number;
  name: string;
  src?: string;
  href?: string;
};

interface LogoMarqueeProps {
  logos: (string | LogoMarqueeItem)[];
  speed?: string;
  className?: string;
}

type ScrollerStyle = CSSProperties & {
  "--scroll-duration": string;
};

export default function LogoMarquee({
  logos,
  speed = "40s",
  className = "",
}: LogoMarqueeProps) {
  if (!logos.length) return null;

  const normalizedLogos: LogoMarqueeItem[] = logos.map((logo, index) =>
    typeof logo === "string"
      ? { id: `${logo}-${index}`, name: logo }
      : logo,
  );
  // Repeat complete sequences so the last logo always leads back to the first.
  const loopLogos = Array.from(
    { length: Math.ceil(6 / normalizedLogos.length) * normalizedLogos.length },
    (_, index) => ({
      logo: normalizedLogos[index % normalizedLogos.length],
      repeated: index >= normalizedLogos.length,
      loopIndex: index,
    }),
  );
  const trackStyle: ScrollerStyle = { "--scroll-duration": speed };

  const renderSet = (duplicate = false) => (
    <ul
      className={styles.set}
      aria-hidden={duplicate || undefined}
    >
      {loopLogos.map(({ logo, repeated, loopIndex }) => {
        const hiddenCopy = duplicate || repeated;
        const content = logo.src ? (
          <Image
            src={logo.src}
            alt={hiddenCopy ? "" : `${logo.name} logo`}
            fill
            sizes="(max-width: 640px) 144px, 176px"
            className="object-contain p-4 sm:p-6"
            loading="eager"
            draggable={false}
            unoptimized={logo.src.toLowerCase().endsWith(".svg")}
          />
        ) : (
          <span className="px-3 text-center text-sm font-semibold tracking-tight text-foreground sm:text-base">
            {logo.name}
          </span>
        );

        return (
          <li
            key={`${logo.id}-${loopIndex}`}
            aria-hidden={hiddenCopy || undefined}
            data-copy={hiddenCopy || undefined}
            className="relative flex h-24 w-36 shrink-0 items-center justify-center sm:h-28 sm:w-44"
          >
            {logo.href ? (
              <a
                href={logo.href}
                target="_blank"
                rel="noreferrer"
                tabIndex={hiddenCopy ? -1 : undefined}
                className="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                aria-label={hiddenCopy ? undefined : `Visit ${logo.name}`}
              >
                {content}
              </a>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className={className}>
      <div className={styles.viewport} tabIndex={0} role="group" aria-label="Client logos">
        <div className={styles.track} style={trackStyle}>
          {renderSet()}
          {renderSet(true)}
        </div>
      </div>
    </div>
  );
}
