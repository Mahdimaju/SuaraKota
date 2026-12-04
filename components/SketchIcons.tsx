import type { SVGProps } from "react";
import type { TimeMode, TrackId } from "@/lib/types";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 20): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

export function RainIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M5.5 14.5C3.8 14.3 3 12.8 3.2 11.2C3.5 9.5 5 8.5 6.7 8.7C7.5 6.3 10.1 5 12.7 5.5C15.1 6 16.7 7.8 16.9 9.7C18.8 9.6 20.5 10.9 20.5 12.6C20.5 14 19.3 14.8 17.8 14.7" />
      <path d="M8 17.2L6.8 20.2" />
      <path d="M12.5 17.4L11.3 20.6" />
      <path d="M16.8 17.2L15.6 20.1" />
    </svg>
  );
}

export function RiverIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M2.5 9.2C4.5 7.6 6.8 7.6 8.8 9.2C10.8 10.8 13.1 10.8 15.1 9.2C17.1 7.6 19.4 7.6 21.5 9.2" />
      <path d="M2.5 14.3C4.5 12.8 6.8 12.8 8.8 14.3C10.8 15.8 13.1 15.8 15.1 14.3C17.1 12.8 19.4 12.8 21.5 14.3" />
      <path d="M5 18.8C7.2 17.7 9.4 17.7 11.6 18.8C13.8 19.9 16.2 19.9 18.8 18.7" />
    </svg>
  );
}

export function WindIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M3 9.5H14.5C16.2 9.5 17.4 8.3 17.4 6.8C17.4 5.3 16.1 4.3 14.7 4.6" />
      <path d="M3 13.5H18.8C20.3 13.5 21.3 14.6 21.2 16C21.1 17.3 19.9 18.3 18.5 18.1" />
      <path d="M4.5 17.3H11.8C13 17.3 13.8 18.1 13.7 19.2C13.6 20 12.9 20.6 12 20.6" />
    </svg>
  );
}

export function CafeIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M5 10.2H16.2V15.4C16.2 18.2 14 20 10.6 20C7.2 20 5 18.2 5 15.4V10.2Z" />
      <path d="M16.2 11.4H18.4C19.8 11.4 20.7 12.4 20.6 13.8C20.5 15.1 19.5 16 18.1 16H16.2" />
      <path d="M8.5 7.4C8.2 6.2 9.2 5.3 9 4" />
      <path d="M12.6 7.4C12.3 6.2 13.3 5.3 13.1 4" />
    </svg>
  );
}

export function LofiIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M9.5 17.2V6.6L19 4.8V15.2" />
      <path d="M9.5 10.6L19 8.9" />
      <ellipse cx="7.2" cy="17.5" rx="2.6" ry="2" />
      <ellipse cx="16.7" cy="15.7" rx="2.6" ry="2" />
    </svg>
  );
}

export function TrackIcon({
  id,
  size = 20,
  ...props
}: IconProps & { id: TrackId }) {
  switch (id) {
    case "rain":
      return <RainIcon size={size} {...props} />;
    case "river":
      return <RiverIcon size={size} {...props} />;
    case "wind":
      return <WindIcon size={size} {...props} />;
    case "cafe":
      return <CafeIcon size={size} {...props} />;
    case "lofi":
      return <LofiIcon size={size} {...props} />;
  }
}

export function SunIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="12" cy="12" r="4.1" />
      <path d="M12 3V5.2M12 18.8V21M3 12H5.2M18.8 12H21M5.6 5.6L7.2 7.2M16.8 16.8L18.4 18.4M18.4 5.6L16.8 7.2M7.2 16.8L5.6 18.4" />
    </svg>
  );
}

export function SunsetIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M3 17.5H21" />
      <path d="M6.5 17.5C6.8 13.8 9.2 11.5 12 11.5C14.8 11.5 17.2 13.8 17.5 17.5" />
      <path d="M12 5.2V8.2M6.1 8.8L7.8 10.4M17.9 8.8L16.2 10.4" />
      <path d="M6.5 20.5H17.5" />
    </svg>
  );
}

export function MoonIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M19.2 14.8C17.8 15.6 16.1 15.9 14.3 15.4C10.9 14.5 8.9 11.1 9.8 7.7C10.2 6.2 11 4.9 12.2 4C8.2 4.1 4.8 7.4 4.8 11.6C4.8 15.9 8.3 19.4 12.6 19.4C15.6 19.4 18.2 17.5 19.2 14.8Z" />
    </svg>
  );
}

export function ClockAutoIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.5V12.2L15.2 14" />
    </svg>
  );
}

export function TimeModeIcon({
  mode,
  size = 18,
  ...props
}: IconProps & { mode: TimeMode }) {
  switch (mode) {
    case "auto":
      return <ClockAutoIcon size={size} {...props} />;
    case "day":
      return <SunIcon size={size} {...props} />;
    case "sunset":
      return <SunsetIcon size={size} {...props} />;
    case "night":
      return <MoonIcon size={size} {...props} />;
  }
}

export function VolumeOnIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 10H8L13.5 5.8V18.2L8 14H4V10Z" />
      <path d="M16.8 9.2C18 10.6 18 13.4 16.8 14.8" />
      <path d="M19.4 7C21.3 9.7 21.3 14.3 19.4 17" />
    </svg>
  );
}

export function VolumeOffIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 10H8L13.5 5.8V18.2L8 14H4V10Z" />
      <path d="M16.5 9.5L21 14.5M21 9.5L16.5 14.5" />
    </svg>
  );
}

export function LeafPowerIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M19.5 4.5C13.2 4.7 7.2 7.8 5.5 14.2C5.1 15.8 5.8 17.8 7.5 18.6C12.8 20.2 19.2 14.4 19.5 4.5Z" />
      <path d="M5 19.5C7.6 16.6 10.8 13.5 14.6 10.5" />
    </svg>
  );
}

export function BookmarkIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M6.5 4.2H17.5V20L12 16.2L6.5 20V4.2Z" />
    </svg>
  );
}

export function ShareLinkIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M10.2 13.8L13.8 10.2" />
      <path d="M8.5 15.5L6.7 17.3C5.4 18.6 3.5 18.5 2.6 17.2C1.7 15.9 2.1 14.2 3.3 13L5.6 10.7C6.8 9.5 8.7 9.5 9.9 10.6" />
      <path d="M15.5 8.5L17.3 6.7C18.6 5.4 18.5 3.5 17.2 2.6C15.9 1.7 14.2 2.1 13 3.3L10.7 5.6C9.5 6.8 9.5 8.7 10.6 9.9" />
    </svg>
  );
}

export function ZenEyeIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M3 12C5.5 7.8 8.6 6.2 12 6.2C15.4 6.2 18.5 7.8 21 12C18.5 16.2 15.4 17.8 12 17.8C8.6 17.8 5.5 16.2 3 12Z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}

export function ChevronIcon({
  size = 18,
  direction = "down",
  ...props
}: IconProps & { direction?: "up" | "down" }) {
  return (
    <svg {...base(size)} {...props}>
      {direction === "down" ? (
        <path d="M6 9.5L12 15.2L18 9.5" />
      ) : (
        <path d="M6 14.8L12 9L18 14.8" />
      )}
    </svg>
  );
}

export function ResetIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4.8 11.8A7.2 7.2 0 1 1 7.2 17.4" />
      <path d="M4.5 7.2V12.2H9.5" />
    </svg>
  );
}

export function CloseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M6 6.2L18 18M18 6.2L6 18" />
    </svg>
  );
}

export function TrashIcon({ size = 17, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4.5 7H19.5" />
      <path d="M9 4.5H15" />
      <path d="M6.8 7L7.6 19.2H16.4L17.2 7" />
      <path d="M10.2 10.5V16M13.8 10.5V16" />
    </svg>
  );
}
