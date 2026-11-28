"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface MacBookMockupProps {
  children: React.ReactNode;
  className?: string;
  screenClassName?: string;
  onFrameClick?: () => void;
  frameClickable?: boolean;
  frameAriaLabel?: string;
}

export default function MacBookMockup({
  children,
  className,
  screenClassName,
  onFrameClick,
  frameClickable = false,
  frameAriaLabel = "Expand project preview",
}: MacBookMockupProps) {
  const handleFrameKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!frameClickable || !onFrameClick) return;
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onFrameClick();
    }
  };

  return (
    <div
      className={cn(
        "relative mx-auto w-full select-none",
        frameClickable && "cursor-pointer group/macbook",
        className,
      )}
      onClick={frameClickable ? onFrameClick : undefined}
      onKeyDown={handleFrameKeyDown}
      role={frameClickable ? "button" : undefined}
      tabIndex={frameClickable ? 0 : undefined}
      aria-label={frameClickable ? frameAriaLabel : undefined}
    >
      {/* Upper Display Lid */}
      <div className="relative mx-auto w-[84%] rounded-t-[14px] sm:rounded-t-[18px] md:rounded-t-[22px] p-[1.5px] sm:p-[2px] bg-gradient-to-b from-[#d8dbe2] via-[#a7acb6] to-[#747882] dark:from-[#5c606a] dark:via-[#393d45] dark:to-[#22242a] shadow-[0_18px_50px_-18px_rgba(0,0,0,0.28)] dark:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.75)]">
        {/* Glossy Black Bezel */}
        <div className="relative rounded-t-[12.5px] sm:rounded-t-[16px] md:rounded-t-[20px] bg-[#0a0a0d] pt-[3.2%] px-[2.3%] pb-[2.8%] ring-1 ring-inset ring-white/[0.07]">
          {/* Subtle Top Glass Specular Highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1px] rounded-t-[20px] bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />

          {/* Centered Webcam */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[1.6%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
          >
            <span className="flex h-[5px] w-[5px] sm:h-[6px] sm:w-[6px] md:h-[7px] md:w-[7px] items-center justify-center rounded-full bg-[#191b22] ring-1 ring-white/[0.12]">
              <span className="h-[2px] w-[2px] sm:h-[2.5px] sm:w-[2.5px] rounded-full bg-[#334b6b]/90" />
            </span>
          </div>

          {/* Decoupled Screen Viewport (16:10 MacBook aspect ratio) */}
          <div
            className={cn(
              "relative aspect-[16/10] w-full overflow-hidden rounded-[2px] sm:rounded-[3px] bg-[#0c0d11] ring-1 ring-white/[0.08]",
              screenClassName,
            )}
          >
            {children}
          </div>
        </div>
      </div>

      {/* Hinge Seam */}
      <div
        aria-hidden="true"
        className="relative mx-auto h-[2.5px] sm:h-[3.5px] w-[84%] bg-gradient-to-b from-[#070709] via-[#1c1e24] to-[#2e3138]"
      />

      {/* Metallic Silver Aluminum Base */}
      <div aria-hidden="true" className="relative mx-auto w-full">
        {/* Main Unibody Lip */}
        <div
          className="relative h-[8px] sm:h-[11px] md:h-[14px] w-full rounded-t-[2px] rounded-b-[4px] sm:rounded-b-[6px] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),inset_0_-1px_1px_rgba(0,0,0,0.22)]"
          style={{
            background:
              "linear-gradient(90deg, #8e929b 0%, #c6c9d0 4%, #eceef2 14%, #e2e5ea 50%, #eceef2 86%, #c6c9d0 96%, #8e929b 100%)",
          }}
        >
          {/* Centered Opening Thumb Indent */}
          <div
            className="mx-auto h-[4px] sm:h-[5px] md:h-[6px] w-[14%] rounded-b-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]"
            style={{
              background:
                "linear-gradient(180deg, #848891 0%, #adb1b9 70%, #c4c7ce 100%)",
            }}
          />
        </div>

        {/* Tapered Lower Chassis */}
        <div
          className="mx-auto h-[3.5px] sm:h-[5px] md:h-[6px] w-[98.6%] rounded-b-[10px] sm:rounded-b-[14px]"
          style={{
            background:
              "linear-gradient(180deg, #a6aab3 0%, #7d818a 55%, #5b5f68 100%)",
          }}
        />

        {/* Subtle Rubber Feet */}
        <div className="mx-auto flex w-[84%] justify-between px-[3%]">
          <span className="h-[2px] w-[6.5%] rounded-b-full bg-[#1a1c20]/85" />
          <span className="h-[2px] w-[6.5%] rounded-b-full bg-[#1a1c20]/85" />
        </div>

        {/* Realistic Ground Contact & Ambient Shadow */}
        <div className="pointer-events-none mx-auto -mt-[2px] h-[6px] sm:h-[9px] w-[90%] rounded-full bg-black/25 dark:bg-black/75 blur-[4px]" />
        <div className="pointer-events-none mx-auto -mt-[6px] h-[14px] sm:h-[22px] w-[94%] rounded-full bg-black/[0.12] dark:bg-black/55 blur-xl" />
      </div>
    </div>
  );
}
