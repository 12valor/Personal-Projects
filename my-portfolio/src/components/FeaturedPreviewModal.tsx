"use client";

import React, { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Laptop, Smartphone, X } from "lucide-react";
import type { PublicFeaturedProject } from "../lib/featured-projects";
import { useSmoothScroll } from "./SmoothScrollProvider";
import FeaturedPreviewViewport from "./FeaturedPreviewViewport";
import IPhoneProMockup from "./IPhoneProMockup";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

export type PreviewDeviceTab = "desktop" | "mobile";

interface FeaturedPreviewModalProps {
  project: PublicFeaturedProject | null;
  initialDevice?: PreviewDeviceTab;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function FeaturedPreviewModal({
  project,
  initialDevice = "desktop",
  open,
  onOpenChange,
}: FeaturedPreviewModalProps) {
  const lenis = useSmoothScroll();
  const modalSessionKey = `${project?.id ?? "none"}-${initialDevice}-${open ? "1" : "0"}`;
  const [deviceSelection, setDeviceSelection] = useState<{
    sessionKey: string;
    tab: PreviewDeviceTab;
  } | null>(null);

  const device: PreviewDeviceTab =
    deviceSelection?.sessionKey === modalSessionKey
      ? deviceSelection.tab
      : initialDevice;

  const setDevice = (tab: PreviewDeviceTab) => {
    setDeviceSelection({ sessionKey: modalSessionKey, tab });
  };

  useEffect(() => {
    if (!open) return;

    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [open, lenis]);

  const activeConfig = project
    ? device === "mobile"
      ? project.mobile
      : project.desktop
    : null;

  const liveHref =
    activeConfig?.url ??
    project?.desktop.url ??
    project?.mobile.url ??
    (project?.isExternalViewUrl ? project.viewUrl : null);

  return (
    <Dialog.Root open={open && Boolean(project)} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-200 motion-reduce:animate-none" />
        <Dialog.Content
          data-lenis-prevent="true"
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-[101] flex h-[88svh] sm:h-[90svh] w-[95vw] max-w-[1440px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border/80 bg-card text-foreground shadow-2xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 duration-200 motion-reduce:animate-none"
        >
          {/* Minimal Modal Header with Desktop / Mobile Switcher */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-background/95 px-4 py-3 sm:px-6">
            <Dialog.Title className="truncate text-sm sm:text-base font-medium tracking-tight text-foreground max-w-[45vw] sm:max-w-[36vw]">
              {project?.title ?? "Project Preview"}
            </Dialog.Title>

            {/* Minimal Device Selector */}
            <div
              role="group"
              aria-label="Preview device"
              className="inline-flex items-center rounded-full border border-border/80 bg-muted/60 p-0.5"
            >
              <button
                type="button"
                aria-pressed={device === "desktop"}
                onClick={() => setDevice("desktop")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  device === "desktop"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                aria-pressed={device === "mobile"}
                onClick={() => setDevice("mobile")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  device === "mobile"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mobile</span>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {liveHref && (
                <Button asChild size="sm" variant="outline" className="rounded-full h-8 px-3.5 text-xs">
                  <a href={liveHref} target="_blank" rel="noopener noreferrer">
                    <span className="hidden sm:inline">Open Live Website</span>
                    <span className="sm:hidden">Live</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
              )}

              <Dialog.Close asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Close expanded preview"
                  className="h-8 w-8 rounded-full"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Dialog.Close>
            </div>
          </div>

          {/* Preview Body */}
          {project && activeConfig && (
            <div className="relative flex-1 min-h-0 w-full bg-muted/20">
              {device === "desktop" ? (
                <FeaturedPreviewViewport
                  key={`modal-desktop-${project.id}`}
                  title={project.title}
                  variant="desktop"
                  previewMode={activeConfig.mode}
                  previewUrl={activeConfig.url}
                  screenshotUrl={activeConfig.screenshotUrl}
                  embedBlockedReason={activeConfig.embedBlockedReason}
                  interactive={true}
                  mountIframe={true}
                  fitNativeWidth={true}
                  imageSizes="95vw"
                  className="h-full w-full"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center overflow-auto p-4 sm:p-6">
                  <div className="w-full max-w-[360px] sm:max-w-[390px]">
                    <IPhoneProMockup className="w-full">
                      <FeaturedPreviewViewport
                        key={`modal-mobile-${project.id}`}
                        title={project.title}
                        variant="mobile"
                        previewMode={activeConfig.mode}
                        previewUrl={activeConfig.url}
                        screenshotUrl={activeConfig.screenshotUrl}
                        embedBlockedReason={activeConfig.embedBlockedReason}
                        interactive={true}
                        mountIframe={true}
                        viewportWidth={393}
                        imageSizes="390px"
                      />
                    </IPhoneProMockup>
                  </div>
                </div>
              )}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
