import React, { useId } from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
}

const DIMENSIONS = {
  sm: 32,
  md: 38,
  lg: 46,
} as const;

export function BrandLogo({
  size = "md",
  showSubtitle = false,
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradBg = `jt-bg-${uid}`;
  const gradSun = `jt-sun-${uid}`;
  const gradStroke = `jt-stroke-${uid}`;
  const px = DIMENSIONS[size];

  return (
    <span className="inline-flex items-center gap-3">
      <svg
        aria-hidden="true"
        width={px}
        height={px}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradBg} x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E1915" />
            <stop offset="100%" stopColor="#0E0C0A" />
          </linearGradient>
          <linearGradient id={gradSun} x1="14" y1="10" x2="30" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF9E2C" />
            <stop offset="100%" stopColor="#FF6B00" />
          </linearGradient>
          <linearGradient id={gradStroke} x1="2" y1="2" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF9E2C" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#FF6B00" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FAF7F5" stopOpacity="0.16" />
          </linearGradient>
        </defs>

        {/* Emblem frame */}
        <rect
          x="1.5"
          y="1.5"
          width="41"
          height="41"
          rx="11.5"
          fill={`url(#${gradBg})`}
          stroke={`url(#${gradStroke})`}
          strokeWidth="1.5"
        />

        {/* Sunset solar arc */}
        <circle cx="22" cy="18.5" r="7.5" fill={`url(#${gradSun})`} />

        {/* Stylized compass / island waypoint needle */}
        <path
          d="M22 7.5L25.4 16.5L22 14.6L18.6 16.5L22 7.5Z"
          fill="#FAF7F5"
        />

        {/* Coastal island ridge silhouette */}
        <path
          d="M8.5 26.5C12.2 21.8 16.4 20.6 20.8 23.2C24.5 25.4 29.2 24.4 35.5 20.5V27.5H8.5V26.5Z"
          fill="#141210"
        />

        {/* Tarakan sea wave layers */}
        <path
          d="M8.5 29.5C13 27.3 17.5 27.3 22 29.5C26.5 31.7 31 31.7 35.5 29.5"
          stroke="#FF9E2C"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M11.5 34.2C15 32.6 18.5 32.6 22 34.2C25.5 35.8 29 35.8 32.5 34.2"
          stroke="#FF6B00"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`font-bold tracking-tight ${
            size === "lg" ? "text-xl" : size === "sm" ? "text-sm" : "text-base"
          }`}
        >
          <span className="text-[#FAF7F5]">Jelajah</span>
          <span className="text-[#FF9E2C]">Tarakan</span>
        </span>
        {showSubtitle ? (
          <span className="mt-1 text-[10px] font-medium tracking-wider text-[#9A938C] uppercase">
            Wisata Lokal Kaltara
          </span>
        ) : null}
      </span>
    </span>
  );
}
