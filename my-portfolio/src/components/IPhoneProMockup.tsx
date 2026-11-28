"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface IPhoneProMockupProps {
  children: React.ReactNode;
  className?: string;
  screenClassName?: string;
  onFrameClick?: () => void;
  frameClickable?: boolean;
  frameAriaLabel?: string;
}

export default function IPhoneProMockup({
  children,
  className,
  screenClassName,
  onFrameClick,
  frameClickable = false,
  frameAriaLabel = "Expand mobile preview",
}: IPhoneProMockupProps) {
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
        "relative select-none",
        frameClickable && "cursor-pointer",
        className,
      )}
      onClick={
        frameClickable
          ? (e) => {
              e.stopPropagation();
              onFrameClick?.();
            }
          : undefined
      }
      onKeyDown={handleFrameKeyDown}
      role={frameClickable ? "button" : undefined}
      tabIndex={frameClickable ? 0 : undefined}
      aria-label={frameClickable ? frameAriaLabel : undefined}
    >
      {/* Left Side Physical Buttons: Action + Volume Up + Volume Down */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2px] top-[15%] h-[5.5%] w-[2.5px] rounded-l-[2px] bg-gradient-to-b from-[#9da1aa] via-[#c9cdd5] to-[#7c8089] dark:from-[#5d616b] dark:via-[#7a7f8a] dark:to-[#3f424a]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2px] top-[24%] h-[9%] w-[2.5px] rounded-l-[2px] bg-gradient-to-b from-[#9da1aa] via-[#c9cdd5] to-[#7c8089] dark:from-[#5d616b] dark:via-[#7a7f8a] dark:to-[#3f424a]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2px] top-[35%] h-[9%] w-[2.5px] rounded-l-[2px] bg-gradient-to-b from-[#9da1aa] via-[#c9cdd5] to-[#7c8089] dark:from-[#5d616b] dark:via-[#7a7f8a] dark:to-[#3f424a]"
      />

      {/* Right Side Physical Button: Side / Power */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[2px] top-[27%] h-[13%] w-[2.5px] rounded-r-[2px] bg-gradient-to-b from-[#9da1aa] via-[#c9cdd5] to-[#7c8089] dark:from-[#5d616b] dark:via-[#7a7f8a] dark:to-[#3f424a]"
      />

      {/* Brushed Titanium Metallic Chassis */}
      <div
        className="relative rounded-[20px] sm:rounded-[26px] md:rounded-[32px] p-[2px] sm:p-[2.5px] md:p-[3px] shadow-[0_20px_44px_-12px_rgba(0,0,0,0.42),0_6px_16px_-4px_rgba(0,0,0,0.22)] dark:shadow-[0_24px_56px_-10px_rgba(0,0,0,0.88),0_8px_20px_-4px_rgba(0,0,0,0.65)]"
        style={{
          background:
            "linear-gradient(145deg, #d7dae0 0%, #9fa3ac 24%, #e6e8ed 52%, #8e929b 78%, #c7cbd2 100%)",
        }}
      >
        {/* Thin Glossy Obsidian Bezel */}
        <div className="relative rounded-[18px] sm:rounded-[23.5px] md:rounded-[29px] bg-[#09090c] p-[4.2%] ring-1 ring-inset ring-white/[0.08]">
          {/* Decoupled Display Viewport (9:19.5 iPhone Pro proportions) */}
          <div
            className={cn(
              "relative aspect-[9/19.5] w-full overflow-hidden rounded-[14px] sm:rounded-[19px] md:rounded-[24px] bg-[#0d0e13]",
              screenClassName,
            )}
          >
            {/* Dynamic Island */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[2.2%] z-30 flex h-[3.6%] w-[31%] -translate-x-1/2 items-center justify-end rounded-full bg-[#050507] px-[8%] shadow-[0_1px_2px_rgba(0,0,0,0.45)] ring-1 ring-white/[0.06]"
            >
              <span className="h-[46%] aspect-square rounded-full bg-[#1a2230] ring-1 ring-[#304766]/60" />
            </div>

            {/* Screen Content */}
            <div className="relative h-full w-full overflow-hidden">
              {children}
            </div>

            {/* Subtle Home Indicator Bar */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[1.6%] left-1/2 z-30 h-[2.5px] sm:h-[3px] w-[36%] -translate-x-1/2 rounded-full bg-white/40 mix-blend-difference"
            />
          </div>
        </div>
      </div>

      {/* Contact Shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none mx-auto -mt-[2px] h-[6px] sm:h-[8px] w-[82%] rounded-full bg-black/30 dark:bg-black/75 blur-[5px]"
      />
    </div>
  );
}
