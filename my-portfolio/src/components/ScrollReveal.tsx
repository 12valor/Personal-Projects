"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef, type CSSProperties } from "react";
import styles from "./ScrollReveal.module.css";

export type ProjectRevealMotion = "websites" | "systems" | "graphics" | "hardware";
type RevealProps = ComponentPropsWithoutRef<"div"> & { delay?: number; projectMotion?: ProjectRevealMotion };

export function ScrollReveal({ children, className = "", delay = 0, projectMotion, style, ...props }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.reveal = entry.isIntersecting ? "visible" : "hidden";
    }, { rootMargin: projectMotion ? "0px" : "80px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [projectMotion]);

  return <div ref={ref} data-project-motion={projectMotion} className={`${styles.reveal} ${className}`} style={{ ...style, "--reveal-delay": `${delay}s` } as CSSProperties} {...props}>{children}</div>;
}

export function ScrollStagger({ children, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div {...props}>{children}</div>;
}

export function ScrollStaggerItem(props: RevealProps) {
  return <ScrollReveal {...props} className={`${styles.staggerItem} ${props.className ?? ""}`} />;
}

export function ProjectCardReveal({ index = 0, staggerIndex, staggerGroupSize = 2, delay, projectMotion, ...props }: RevealProps & { index?: number; staggerIndex?: number; staggerGroupSize?: number }) {
  return <ScrollReveal {...props} projectMotion={projectMotion} delay={delay ?? ((staggerIndex ?? index) % Math.max(1, staggerGroupSize)) * (projectMotion ? 0.085 : 0.12)} />;
}
