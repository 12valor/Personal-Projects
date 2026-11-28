"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Loader2 } from "lucide-react";
import type { FeaturedPreviewMode } from "../lib/featured-projects";
import { isOptimizableImageSrc, optimizeCloudinaryUrl } from "../lib/project-mappers";
import { cn } from "@/lib/utils";

interface FeaturedPreviewViewportProps {
  title: string;
  previewMode: FeaturedPreviewMode;
  previewUrl: string | null;
  screenshotUrl: string | null;
  variant?: "desktop" | "mobile";
  interactive?: boolean;
  mountIframe?: boolean;
  forceScreenshotOnly?: boolean;
  viewportWidth?: number;
  fitNativeWidth?: boolean;
  embedBlockedReason?: string | null;
  imageSizes?: string;
  className?: string;
}

export default function FeaturedPreviewViewport({
  title,
  previewMode,
  previewUrl,
  screenshotUrl,
  variant = "desktop",
  interactive = false,
  mountIframe = true,
  forceScreenshotOnly = false,
  viewportWidth,
  fitNativeWidth = false,
  embedBlockedReason = null,
  imageSizes = "(max-width: 768px) 92vw, (max-width: 1280px) 80vw, 960px",
  className,
}: FeaturedPreviewViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  const targetViewportWidth = viewportWidth ?? (variant === "mobile" ? 393 : 1440);
  const canUseLiveIframe =
    !forceScreenshotOnly &&
    previewMode === "live" &&
    Boolean(previewUrl) &&
    !embedBlockedReason;
  const shouldRenderIframe = canUseLiveIframe && mountIframe;
  const isIframeLoaded = Boolean(previewUrl && loadedUrl === previewUrl);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !shouldRenderIframe || fitNativeWidth) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setSize((prev) =>
        Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1
          ? prev
          : { width: rect.width, height: rect.height },
      );
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRenderIframe, fitNativeWidth]);

  // Live website iframe mode (desktop 1440px or mobile 393px CSS viewport)
  if (canUseLiveIframe && previewUrl) {
    const useScaledViewport = !fitNativeWidth && size.width > 0 && size.height > 0;
    const scale = useScaledViewport ? size.width / targetViewportWidth : 1;
    const topSafeAreaPx = variant === "mobile" ? 38 : 0;
    const scaledHeight = useScaledViewport
      ? Math.max(0, size.height / scale - topSafeAreaPx)
      : undefined;

    return (
      <div
        ref={containerRef}
        data-lenis-prevent={interactive ? "true" : undefined}
        className={cn(
          "relative h-full w-full overflow-hidden bg-background",
          className,
        )}
      >
        {/* Screenshot placeholder stays visible while iframe loads */}
        {(!mountIframe || !isIframeLoaded) && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-muted/85">
            {screenshotUrl ? (
              <Image
                src={optimizeCloudinaryUrl(screenshotUrl, variant === "mobile" ? 900 : 1600)}
                alt={title}
                fill
                sizes={imageSizes}
                unoptimized={!isOptimizableImageSrc(screenshotUrl)}
                className="object-cover object-top opacity-80"
              />
            ) : null}
            <div className="relative z-10 flex items-center gap-1.5 rounded-full border border-border/60 bg-background/85 px-3 py-1 text-[11px] font-medium text-foreground shadow-sm backdrop-blur-md">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              <span>{variant === "mobile" ? "Loading" : "Loading preview"}</span>
            </div>
          </div>
        )}

        {mountIframe && (
          <div
            className="h-full w-full overflow-hidden"
            style={
              useScaledViewport && scaledHeight
                ? {
                    width: `${targetViewportWidth}px`,
                    height: `${size.height / scale}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                  }
                : undefined
            }
          >
            {variant === "mobile" && topSafeAreaPx > 0 && (
              <div
                aria-hidden="true"
                className="w-full bg-background"
                style={{ height: `${topSafeAreaPx}px` }}
              />
            )}
            <iframe
              key={`${variant}-${previewUrl}`}
              src={previewUrl}
              title={`${title} ${variant} live website preview`}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              onLoad={() => setLoadedUrl(previewUrl)}
              className={cn(
                "block border-0 bg-white transition-opacity duration-300",
                interactive ? "pointer-events-auto" : "pointer-events-none",
                isIframeLoaded ? "opacity-100" : "opacity-0",
              )}
              style={
                useScaledViewport && scaledHeight
                  ? {
                      width: `${targetViewportWidth}px`,
                      height: `${scaledHeight}px`,
                    }
                  : { width: "100%", height: "100%" }
              }
            />
          </div>
        )}
      </div>
    );
  }

  // Screenshot mode or clean fallback when live embedding is restricted
  if (screenshotUrl) {
    const optimizedSrc = optimizeCloudinaryUrl(
      screenshotUrl,
      variant === "mobile" ? 900 : 1800,
    );
    return (
      <div
        ref={containerRef}
        className={cn("relative h-full w-full overflow-hidden bg-muted/40", className)}
      >
        <Image
          src={optimizedSrc}
          alt={`${title} ${variant} preview`}
          fill
          sizes={imageSizes}
          unoptimized={!isOptimizableImageSrc(optimizedSrc)}
          className="object-cover object-top"
        />
      </div>
    );
  }

  // Clean theme-compatible placeholder (never a broken image or browser iframe error)
  return (
    <div
      ref={containerRef}
      className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-2 bg-muted/65 px-4 text-center",
        className,
      )}
    >
      <span
        className={cn(
          "font-medium tracking-tight text-foreground/80 line-clamp-2",
          variant === "mobile" ? "text-[11px] leading-snug" : "text-sm sm:text-base",
        )}
      >
        {title}
      </span>
      {!forceScreenshotOnly && previewUrl && (
        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-border bg-background/90 text-foreground transition-colors hover:bg-background",
            variant === "mobile" ? "px-2.5 py-1 text-[10px]" : "px-3 py-1.5 text-xs",
          )}
        >
          <span>Open Site</span>
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
