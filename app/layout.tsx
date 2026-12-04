import type { Metadata, Viewport } from "next";
import "@fontsource/patrick-hand/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SuaraKota | Ruang Fokus Ambient 3D",
  description:
    "Ruang fokus ambient interaktif berbasis diorama 3D isometrik Tepi Sungai & Sudut Kafe dengan mixer suara berlapis, tema adaptif siang-malam, dan timer Pomodoro.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-theme="day" className="h-full antialiased">
      <body className="min-h-full overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
        {children}
        {/* Subtle paper grain texture overlay (Design System 4.2, pointer-events: none) */}
        <svg className="paper-grain" aria-hidden="true">
          <filter id="suarakota-paper-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
          <rect
            width="100%"
            height="100%"
            filter="url(#suarakota-paper-grain)"
          />
        </svg>
      </body>
    </html>
  );
}
