"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MousePointerClick,
  X,
} from "lucide-react";
import type { PublicFeaturedProject } from "../lib/featured-projects";
import MacBookMockup from "./MacBookMockup";
import IPhoneProMockup from "./IPhoneProMockup";
import FeaturedPreviewViewport from "./FeaturedPreviewViewport";
import FeaturedPreviewModal, { type PreviewDeviceTab } from "./FeaturedPreviewModal";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

interface FeaturedProjectsProps {
  isEnabled: boolean;
  items: PublicFeaturedProject[];
}

const CAROUSEL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SIDE_SCALE = 0.78;
const SIDE_OPACITY = 0.5;
const SIDE_CROPPED_FRACTION = 0.25; // target ~75% visible inside viewport, ~25% cropped off-screen

export default function FeaturedProjects({ isEnabled, items }: FeaturedProjectsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const centerSlotRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [desktopInteractive, setDesktopInteractive] = useState(false);
  const [mobileInteractive, setMobileInteractive] = useState(false);
  const [expandedState, setExpandedState] = useState<{
    project: PublicFeaturedProject;
    device: PreviewDeviceTab;
  } | null>(null);
  const [metrics, setMetrics] = useState<{ stageWidth: number; centerWidth: number }>({
    stageWidth: 0,
    centerWidth: 0,
  });

  const safeActiveIndex =
    items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !isEnabled || items.length === 0) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isEnabled, items.length]);

  // Measure stage and center mockup widths so side mockups stay ~75% visible with a clean gap.
  useEffect(() => {
    const stageEl = stageRef.current;
    const centerEl = centerSlotRef.current;
    if (!stageEl || !centerEl || !isEnabled || items.length === 0) return;

    const measure = () => {
      const nextStageWidth = stageEl.getBoundingClientRect().width;
      const nextCenterWidth = centerEl.getBoundingClientRect().width;
      setMetrics((prev) =>
        Math.abs(prev.stageWidth - nextStageWidth) < 1 &&
        Math.abs(prev.centerWidth - nextCenterWidth) < 1
          ? prev
          : { stageWidth: nextStageWidth, centerWidth: nextCenterWidth },
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stageEl);
    observer.observe(centerEl);
    return () => observer.disconnect();
  }, [isEnabled, items.length]);

  useEffect(() => {
    if (!desktopInteractive && !mobileInteractive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDesktopInteractive(false);
        setMobileInteractive(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [desktopInteractive, mobileInteractive]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      setActiveIndex((prev) => {
        const clamped = Math.max(0, Math.min(items.length - 1, nextIndex));
        if (clamped === prev) return prev;
        setDirection(clamped > prev ? 1 : -1);
        setDesktopInteractive(false);
        setMobileInteractive(false);
        return clamped;
      });
    },
    [items.length],
  );

  const handlePrevious = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev <= 0) return 0;
      setDirection(-1);
      setDesktopInteractive(false);
      setMobileInteractive(false);
      return prev - 1;
    });
  }, []);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev >= items.length - 1) return prev;
      setDirection(1);
      setDesktopInteractive(false);
      setMobileInteractive(false);
      return prev + 1;
    });
  }, [items.length]);

  if (!isEnabled || items.length === 0) {
    return null;
  }

  const activeProject = items[safeActiveIndex];
  const hasMultiple = items.length > 1;
  const canGoPrev = safeActiveIndex > 0;
  const canGoNext = safeActiveIndex < items.length - 1;

  const isMeasured = metrics.stageWidth > 0 && metrics.centerWidth > 0;
  const showSideSlides = isMeasured && metrics.stageWidth >= 768;

  // Keep side mockups closely connected to the larger center project with a crisp non-overlapping
  // gap past the overlapping iPhone (~5.5% right overhang), targeting ~75% visibility inside viewport.
  const sideRenderedWidth = metrics.centerWidth * SIDE_SCALE;
  const editorialGapPx = Math.max(28, metrics.centerWidth * 0.055);
  const tightEditorialOffsetPx =
    metrics.centerWidth * 0.555 + sideRenderedWidth / 2 + editorialGapPx;
  const ideal75OffsetPx =
    metrics.stageWidth / 2 - sideRenderedWidth * (0.5 - SIDE_CROPPED_FRACTION);
  const maxConnectedOffsetPx =
    tightEditorialOffsetPx + Math.min(48, metrics.stageWidth * 0.03);
  const sideOffsetPx = isMeasured
    ? Math.max(tightEditorialOffsetPx, Math.min(ideal75OffsetPx, maxConnectedOffsetPx))
    : 0;
  const offstageOffsetPx = isMeasured
    ? metrics.stageWidth / 2 + sideRenderedWidth * 0.75
    : 0;

  return (
    <section
      ref={sectionRef}
      id="featured-projects"
      aria-labelledby="featured-projects-heading"
      className="relative w-full overflow-x-clip bg-background border-b border-border py-16 sm:py-20 md:py-24 lg:py-28"
      style={{ fontFamily: "var(--font-poppins), var(--font-google-sans-flex), sans-serif" }}
    >
      {/* Centered Heading & Subtitle */}
      <div className="mx-auto max-w-5xl px-4 sm:px-6 md:px-10 text-center">
        <h2
          id="featured-projects-heading"
          className="text-4xl sm:text-5xl md:text-6xl font-medium tracking-tighter text-foreground leading-none"
        >
          Featured Projects
        </h2>
        <p className="mt-3 sm:mt-4 text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
          A closer look at what I&apos;ve built.
        </p>
      </div>

      {/* Flat Front-Facing Carousel Stage */}
      <div ref={stageRef} className="relative mt-10 sm:mt-12 md:mt-14 w-full">
        {/* Left Navigation Arrow */}
        {hasMultiple && (
          <button
            type="button"
            onClick={handlePrevious}
            disabled={!canGoPrev}
            aria-label="Previous featured project"
            className="absolute left-2.5 sm:left-5 md:left-7 lg:left-10 top-[46%] -translate-y-1/2 z-40 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-border/80 bg-background/85 text-foreground shadow-sm backdrop-blur-md transition-[transform,background-color,opacity,border-color] duration-200 hover:bg-background hover:border-foreground/30 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-25 motion-reduce:transform-none"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        {/* Right Navigation Arrow */}
        {hasMultiple && (
          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNext}
            aria-label="Next featured project"
            className="absolute right-2.5 sm:right-5 md:right-7 lg:right-10 top-[46%] -translate-y-1/2 z-40 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-border/80 bg-background/85 text-foreground shadow-sm backdrop-blur-md transition-[transform,background-color,opacity,border-color] duration-200 hover:bg-background hover:border-foreground/30 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-25 motion-reduce:transform-none"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        {/* Centered Stage Reference Frame */}
        <div
          ref={centerSlotRef}
          className="relative mx-auto w-[88vw] sm:w-[78vw] md:w-[44vw] lg:w-[44vw] max-w-[760px]"
        >
          {/* Aspect spacer matching MacBook + subtle bottom iPhone overhang */}
          <div aria-hidden="true" className="w-full aspect-[16/10.6]" />

          {items.map((project, index) => {
            const offset = index - safeActiveIndex;
            const isCenter = offset === 0;
            const isImmediateNeighbor = Math.abs(offset) === 1;
            const isInTransitionRange = Math.abs(offset) <= 2;

            if (!isInTransitionRange) return null;
            if (!showSideSlides && Math.abs(offset) > 1) return null;

            const targetX = isCenter
              ? 0
              : isImmediateNeighbor
                ? showSideSlides
                  ? offset < 0
                    ? -sideOffsetPx
                    : sideOffsetPx
                  : offset < 0
                    ? -offstageOffsetPx
                    : offstageOffsetPx
                : offset < 0
                  ? -offstageOffsetPx
                  : offstageOffsetPx;

            const targetScale = isCenter ? 1 : SIDE_SCALE;
            const targetOpacity = isCenter
              ? 1
              : isImmediateNeighbor && showSideSlides
                ? SIDE_OPACITY
                : 0;

            const isDesktopLive =
              project.desktop.mode === "live" &&
              Boolean(project.desktop.url) &&
              !project.desktop.embedBlockedReason;
            const isMobileLive =
              project.mobile.mode === "live" &&
              Boolean(project.mobile.url) &&
              !project.mobile.embedBlockedReason;

            const canClickNeighbor = isImmediateNeighbor && showSideSlides;

            return (
              <motion.div
                key={project.id}
                initial={false}
                animate={{
                  x: targetX,
                  scale: targetScale,
                  opacity: targetOpacity,
                }}
                transition={
                  reducedMotion
                    ? { duration: 0.2, ease: "easeOut" }
                    : { duration: 0.65, ease: CAROUSEL_EASE }
                }
                style={{
                  zIndex: isCenter ? 30 : isImmediateNeighbor ? 15 : 5,
                }}
                aria-hidden={!isCenter && !canClickNeighbor ? true : undefined}
                className={cn(
                  "absolute inset-0 flex items-center justify-center will-change-transform",
                  !isCenter && !canClickNeighbor && "pointer-events-none",
                )}
              >
                <div className="relative w-full">
                  <MacBookMockup
                    frameClickable={isCenter ? !desktopInteractive : canClickNeighbor}
                    onFrameClick={() => {
                      if (isCenter) {
                        if (!desktopInteractive) {
                          setExpandedState({ project, device: "desktop" });
                        }
                      } else if (canClickNeighbor) {
                        goToIndex(index);
                      }
                    }}
                    frameAriaLabel={
                      isCenter
                        ? `Expand desktop preview for ${project.title}`
                        : `Switch to ${project.title}`
                    }
                    className={cn(
                      canClickNeighbor &&
                        "transition-opacity duration-300 hover:opacity-80",
                    )}
                  >
                    <div className="relative h-full w-full">
                      <FeaturedPreviewViewport
                        title={project.title}
                        variant="desktop"
                        previewMode={project.desktop.mode}
                        previewUrl={project.desktop.url}
                        screenshotUrl={project.desktop.screenshotUrl}
                        embedBlockedReason={project.desktop.embedBlockedReason}
                        forceScreenshotOnly={!isCenter}
                        interactive={isCenter && desktopInteractive}
                        mountIframe={isCenter && isNearViewport}
                        viewportWidth={1440}
                        imageSizes={
                          isCenter
                            ? "(max-width: 768px) 88vw, (max-width: 1280px) 46vw, 760px"
                            : "(max-width: 1280px) 36vw, 600px"
                        }
                      />

                      {/* Desktop Interactive Mode Toggle (bottom-left to avoid overlapping iPhone) */}
                      {isCenter && isDesktopLive && (
                        <div
                          className="absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3 z-20"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {desktopInteractive ? (
                            <button
                              type="button"
                              onClick={() => setDesktopInteractive(false)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/80 px-3 py-1.5 text-[11px] sm:text-xs font-medium text-white shadow-lg backdrop-blur-md transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Exit Interactive</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDesktopInteractive(true)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-[11px] sm:text-xs font-medium text-white/95 shadow-md backdrop-blur-md transition-all hover:bg-black/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Interact</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </MacBookMockup>

                  {/* Overlapping iPhone Pro Mockup — Active Center Project Only */}
                  <AnimatePresence>
                    {isCenter && (
                      <motion.div
                        key={`iphone-${project.id}`}
                        initial={
                          reducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 16, scale: 0.94 }
                        }
                        animate={
                          reducedMotion
                            ? { opacity: 1 }
                            : { opacity: 1, y: 0, scale: 1 }
                        }
                        exit={
                          reducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 12, scale: 0.94 }
                        }
                        transition={{
                          duration: reducedMotion ? 0.18 : 0.45,
                          delay: reducedMotion ? 0 : 0.08,
                          ease: CAROUSEL_EASE,
                        }}
                        className="absolute right-[-3%] sm:right-[-4.5%] md:right-[-5.5%] bottom-[-3.5%] sm:bottom-[-4%] z-40 w-[19%] sm:w-[18.5%] md:w-[18.5%]"
                      >
                        <IPhoneProMockup
                          frameClickable={!mobileInteractive}
                          onFrameClick={() => {
                            if (!mobileInteractive) {
                              setExpandedState({ project, device: "mobile" });
                            }
                          }}
                          frameAriaLabel={`Expand mobile preview for ${project.title}`}
                        >
                          <div className="relative h-full w-full">
                            <FeaturedPreviewViewport
                              title={project.title}
                              variant="mobile"
                              previewMode={project.mobile.mode}
                              previewUrl={project.mobile.url}
                              screenshotUrl={project.mobile.screenshotUrl}
                              embedBlockedReason={project.mobile.embedBlockedReason}
                              interactive={mobileInteractive}
                              mountIframe={isNearViewport}
                              viewportWidth={393}
                              imageSizes="(max-width: 768px) 24vw, 160px"
                            />

                            {/* Compact Mobile Interactive Toggle */}
                            {isMobileLive && (
                              <div
                                className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => setMobileInteractive((prev) => !prev)}
                                  aria-label={
                                    mobileInteractive
                                      ? "Exit interactive mobile preview"
                                      : "Interact with mobile preview"
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/75 px-2 py-0.5 text-[9px] sm:text-[10px] font-medium text-white shadow-md backdrop-blur-md transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  {mobileInteractive ? (
                                    <>
                                      <X className="h-2.5 w-2.5" aria-hidden="true" />
                                      <span>Exit</span>
                                    </>
                                  ) : (
                                    <>
                                      <MousePointerClick className="h-2.5 w-2.5" aria-hidden="true" />
                                      <span className="hidden sm:inline">Interact</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        </IPhoneProMockup>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Active Project Information Only */}
      <div className="mx-auto mt-10 sm:mt-12 max-w-2xl px-4 sm:px-6 text-center min-h-[152px]">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={activeProject.id}
            custom={direction}
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: direction > 0 ? 14 : -14 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: direction > 0 ? -14 : 14 }
            }
            transition={{
              duration: reducedMotion ? 0.16 : 0.34,
              ease: CAROUSEL_EASE,
            }}
            className="flex flex-col items-center"
          >
            <h3 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
              {activeProject.title}
            </h3>

            {activeProject.description && (
              <p className="mt-2.5 text-sm sm:text-base text-muted-foreground leading-relaxed line-clamp-2 max-w-xl">
                {activeProject.description}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {activeProject.isExternalViewUrl ? (
                <Button asChild size="lg" className="rounded-full px-6">
                  <a
                    href={activeProject.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>View Project</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
              ) : (
                <Button asChild size="lg" className="rounded-full px-6">
                  <Link href={activeProject.viewUrl}>
                    <span>View Project</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}

              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() =>
                  setExpandedState({ project: activeProject, device: "desktop" })
                }
                className="rounded-full px-6"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                <span>Expand Preview</span>
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Expanded Preview Modal (Desktop & Mobile Switcher) */}
      <FeaturedPreviewModal
        project={expandedState?.project ?? null}
        initialDevice={expandedState?.device ?? "desktop"}
        open={Boolean(expandedState)}
        onOpenChange={(open) => {
          if (!open) setExpandedState(null);
        }}
      />
    </section>
  );
}
