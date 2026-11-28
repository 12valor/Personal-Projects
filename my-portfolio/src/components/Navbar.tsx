"use client";

import { ArrowUpRight, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import ThemeToggle from "./ThemeToggle";
import { useSmoothScroll } from "./SmoothScrollProvider";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/src/components/ui/sheet";
import { cn } from "@/lib/utils";

const navLinks = [
  { name: "About", href: "#about", id: "about" },
  { name: "Projects", href: "#work", id: "work" },
  { name: "Graphics", href: "#graphic-designs", id: "graphic-designs" },
  { name: "Hardware", href: "#hardware", id: "hardware" },
] as const;

const trackedSectionIds = [
  "about",
  "work",
  "graphic-designs",
  "hardware",
  "contact",
] as const;

export default function Navbar() {
  const pathname = usePathname();
  const lenis = useSmoothScroll();
  const reducedMotion = useReducedMotion();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;

    let rafId = 0;

    const updateNavState = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 24);

      if (pathname !== "/") {
        setActiveSection(pathname?.startsWith("/work") ? "work" : null);
        return;
      }

      if (scrollY < 160) {
        setActiveSection(null);
        return;
      }

      // Pick the deepest section whose top has passed the upper-third viewport trigger.
      // Works reliably even for nested sections like #graphic-designs inside #work.
      const triggerLine = window.innerHeight * 0.34;
      let current: string | null = null;

      for (const id of trackedSectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= triggerLine) {
          current = id;
        }
      }

      setActiveSection(current);
    };

    const onScrollOrResize = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateNavState);
      }
    };

    updateNavState();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [pathname]);

  if (pathname?.startsWith("/admin")) return null;

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    sectionId?: string,
  ) => {
    if (pathname === "/" && href.startsWith("#")) {
      if (sectionId) setActiveSection(sectionId);
      if (lenis) {
        e.preventDefault();
        lenis.scrollTo(href, { offset: 0 });
      }
    }
  };

  const handleHomeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === "/") {
      e.preventDefault();
      setActiveSection(null);
      if (lenis) {
        lenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      }
    }
  };

  const dockSurfaceClass = cn(
    "border backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300",
    isScrolled
      ? "border-border/90 bg-background/90 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.14),0_2px_6px_-2px_rgba(0,0,0,0.06)] dark:border-white/12 dark:bg-card/90 dark:shadow-[0_14px_36px_-10px_rgba(0,0,0,0.7)]"
      : "border-border/70 bg-background/72 shadow-[0_4px_18px_-8px_rgba(0,0,0,0.08)] dark:border-white/10 dark:bg-card/70 dark:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.5)]",
  );

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 top-4 md:top-5 z-50 pointer-events-none px-4"
    >
      {/* Desktop Refined Floating Pill */}
      <div className="mx-auto hidden md:flex justify-center">
        <div
          className={cn(
            "pointer-events-auto inline-flex items-center gap-1 rounded-full p-1.5",
            dockSurfaceClass,
          )}
        >
          {/* Compact Monogram / Home Anchor */}
          <Link
            href="/"
            onClick={handleHomeClick}
            aria-label="Back to top"
            className="inline-flex h-8 items-center justify-center rounded-full px-3 text-[13px] font-semibold tracking-tight text-foreground transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            AG
          </Link>

          <span
            aria-hidden="true"
            className="mx-0.5 h-4 w-px bg-border/80 dark:bg-white/10"
          />

          {/* Section Links with Sliding Active Pill */}
          <div className="flex items-center gap-0.5">
            {navLinks.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <Link
                  key={link.id}
                  href={pathname === "/" ? link.href : `/${link.href}`}
                  onClick={(e) => handleAnchorClick(e, link.href, link.id)}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "relative inline-flex h-8 items-center rounded-full px-3.5 text-[13px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 34 }
                      }
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-full bg-muted dark:bg-white/[0.09]"
                    />
                  )}
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </div>

          <span
            aria-hidden="true"
            className="mx-0.5 h-4 w-px bg-border/80 dark:bg-white/10"
          />

          {/* Compact Single-Icon Theme Toggle */}
          <ThemeToggle />

          {/* High-Contrast Primary Contact Pill CTA */}
          <Link
            href={pathname === "/" ? "#contact" : "/#contact"}
            onClick={(e) => handleAnchorClick(e, "#contact", "contact")}
            aria-current={activeSection === "contact" ? "location" : undefined}
            className={cn(
              "ml-0.5 inline-flex h-8 items-center gap-1 rounded-full bg-foreground px-4 text-[13px] font-medium text-background transition-all duration-200 hover:bg-foreground/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transform-none",
              activeSection === "contact" && "ring-2 ring-foreground/25 ring-offset-2 ring-offset-background",
            )}
          >
            <span>Contact</span>
            <ArrowUpRight className="size-3.5 opacity-80" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Mobile Unified Compact Floating Pill */}
      <div className="mx-auto flex max-w-md items-center justify-center md:hidden">
        <div
          className={cn(
            "pointer-events-auto flex w-full items-center justify-between rounded-full px-2 py-1.5",
            dockSurfaceClass,
          )}
        >
          <Link
            href="/"
            onClick={handleHomeClick}
            aria-label="Back to top"
            className="inline-flex h-8 items-center justify-center rounded-full px-3 text-sm font-semibold tracking-tight text-foreground transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            AG
          </Link>

          <div className="flex items-center gap-1">
            <ThemeToggle />

            <Sheet>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  className="inline-flex size-8 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Menu className="size-4" aria-hidden="true" />
                </button>
              </SheetTrigger>

              <SheetContent
                side="left"
                className="pointer-events-auto flex w-full max-w-sm flex-col border-r border-border bg-background p-6"
              >
                <SheetHeader className="text-left">
                  <SheetTitle className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Navigate
                  </SheetTitle>
                </SheetHeader>

                <div className="flex flex-1 flex-col justify-center gap-1">
                  {navLinks.map((link, index) => {
                    const isActive = activeSection === link.id;
                    return (
                      <SheetClose key={link.id} asChild>
                        <Link
                          href={pathname === "/" ? link.href : `/${link.href}`}
                          onClick={(e) => handleAnchorClick(e, link.href, link.id)}
                          aria-current={isActive ? "location" : undefined}
                          className={cn(
                            "group flex items-baseline justify-between border-b border-border/70 py-4 text-3xl font-medium tracking-tight transition-colors",
                            isActive
                              ? "text-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <span className="inline-flex items-center gap-3">
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="size-1.5 rounded-full bg-foreground"
                              />
                            )}
                            {link.name}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            0{index + 1}
                          </span>
                        </Link>
                      </SheetClose>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-5">
                  <SheetClose asChild>
                    <Link
                      href={pathname === "/" ? "#contact" : "/#contact"}
                      onClick={(e) => handleAnchorClick(e, "#contact", "contact")}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
                    >
                      <span>Contact</span>
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </Link>
                  </SheetClose>

                  <ThemeToggle className="size-11 border border-border bg-muted/40" />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
}
