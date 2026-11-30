"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import ThemeToggle from "./ThemeToggle";
import { useSmoothScroll } from "./SmoothScrollProvider";
import styles from "./Navbar.module.css";

const navLinks = [
  { name: "About", href: "#about" },
  { name: "Projects", href: "#work" },
  { name: "Graphics", href: "#graphic-designs" },
  { name: "Hardware", href: "#hardware" },
  { name: "Contact", href: "#contact" },
] as const;

type Disclosure = "closed" | "peek" | "pinned";

function NavClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const current = new Date();
      setNow(current);
      timer = setTimeout(tick, 60_000 - (current.getTime() % 60_000));
    };
    timer = setTimeout(tick, 0);
    window.addEventListener("focus", tick);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", tick);
    };
  }, []);

  return (
    <time dateTime={now?.toISOString()}>
      {now ? now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : "–:––"}
    </time>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const lenis = useSmoothScroll();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [disclosure, setDisclosure] = useState<Disclosure>("closed");
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linksId = useId();
  const open = disclosure !== "closed";

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;

    let rafId = 0;
    const updateActiveSection = () => {
      rafId = 0;
      if (pathname !== "/") {
        setActiveSection(pathname?.startsWith("/work") ? "work" : null);
        return;
      }
      if (window.scrollY < 160) {
        setActiveSection(null);
        return;
      }

      // Check nested sections after their parents so Graphics can become active.
      const triggerLine = window.innerHeight * 0.34;
      let current: string | null = null;
      for (const { href } of navLinks) {
        const id = href.slice(1);
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= triggerLine) current = id;
      }
      setActiveSection(current);
    };
    const onScrollOrResize = () => {
      if (!rafId) rafId = requestAnimationFrame(updateActiveSection);
    };
    updateActiveSection();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [pathname]);

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      if (root.current && event.target instanceof Node && !root.current.contains(event.target)) {
        if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
        setDisclosure("closed");
      }
    }
    function dismissWithEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !open) return;
      if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
      if (links.current?.contains(document.activeElement)) toggle.current?.focus({ preventScroll: true });
      setDisclosure("closed");
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissWithEscape);
    return () => {
      if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissWithEscape);
    };
  }, [open, pathname]);

  if (pathname?.startsWith("/admin")) return null;

  function clearHoverTimer() {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
  }

  function close() {
    clearHoverTimer();
    setDisclosure("closed");
  }

  function handleLink(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (links.current?.contains(document.activeElement)) toggle.current?.focus({ preventScroll: true });
    close();

    if (pathname !== "/") return;
    if (href === "/") {
      event.preventDefault();
      setActiveSection(null);
      if (lenis) lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    } else {
      setActiveSection(href.slice(1));
      if (lenis) {
        event.preventDefault();
        lenis.scrollTo(href, { offset: 0 });
      }
    }
  }

  return (
    <nav
      ref={root}
      aria-label="Primary navigation"
      className={styles.notch}
      data-open={open}
      onPointerEnter={(event) => {
        clearHoverTimer();
        if (event.pointerType === "mouse" && matchMedia("(any-hover: hover)").matches && !open) {
          hoverTimer.current = setTimeout(() => setDisclosure("peek"), 110);
        }
      }}
      onPointerLeave={() => {
        clearHoverTimer();
        if (disclosure === "peek" && !links.current?.contains(document.activeElement)) {
          hoverTimer.current = setTimeout(() => setDisclosure("closed"), 140);
        }
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <div className={styles.surface}>
        <Link href="/" onClick={(event) => handleLink(event, "/")} className={styles.brand}>
          <span className="sr-only">Back to top. Local time: </span>
          <NavClock />
        </Link>
        <button
          ref={toggle}
          type="button"
          className={styles.trigger}
          aria-label="Toggle portfolio navigation"
          aria-controls={linksId}
          aria-expanded={open}
          onClick={() => {
            clearHoverTimer();
            setDisclosure(disclosure === "pinned" ? "closed" : "pinned");
          }}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <div id={linksId} ref={links} className={styles.links} hidden={!open}>
          {navLinks.slice(0, -1).map(({ name, href }) => (
            <Link key={href} href={pathname === "/" ? href : `/${href}`} onClick={(event) => handleLink(event, href)} aria-current={activeSection === href.slice(1) ? "location" : undefined}>
              {name}
            </Link>
          ))}
          <ThemeToggle className={styles.theme} />
          <Link
            href={pathname === "/" ? "#contact" : "/#contact"}
            onClick={(event) => handleLink(event, "#contact")}
            aria-current={activeSection === "contact" ? "location" : undefined}
            className={styles.contact}
          >
            Contact <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </nav>
  );
}
