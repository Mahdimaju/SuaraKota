"use client";

import { useSuaraKotaStore, type TimerPresetKey } from "@/lib/store";
import { TRACK_DEFINITIONS, type TrackId } from "@/lib/types";
import {
  ChevronIcon,
  ResetIcon,
  ShareLinkIcon,
  TrackIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from "@/components/SketchIcons";

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface WavySliderProps {
  id: string;
  label: string;
  value: number; // 0 to 1
  onChange: (next: number) => void;
}

function WavySlider({ id, label, value, onChange }: WavySliderProps) {
  const pct = Math.round(value * 100);
  return (
    <div className="relative flex h-11 w-full items-center">
      {/* Hand-drawn wavy SVG track */}
      <svg
        viewBox="0 0 200 18"
        preserveAspectRatio="none"
        className="pointer-events-none h-[18px] w-full overflow-visible"
        aria-hidden="true"
      >
        <path
          d="M 4 9 Q 22 4, 40 9 T 76 9 T 112 9 T 148 9 T 184 9 L 196 9"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />
        <clipPath id={`clip-${id}`}>
          <rect x="0" y="0" width={Math.max(4, (pct / 100) * 200)} height="18" />
        </clipPath>
        <path
          d="M 4 9 Q 22 4, 40 9 T 76 9 T 112 9 T 148 9 T 184 9 L 196 9"
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="3"
          strokeLinecap="round"
          clipPath={`url(#clip-${id})`}
        />
      </svg>

      {/* Hand-drawn asymmetric ink thumb */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 border-2 border-[var(--ink-primary)] bg-[var(--bg-surface)] shadow-[2px_2px_0px_var(--shadow-ink)]"
        style={{
          left: `calc(${pct}% + ${10 - pct * 0.2}px)`,
          borderRadius: "54% 46% 49% 51% / 47% 55% 45% 53%",
          backgroundColor:
            pct > 0 ? "var(--accent-highlight)" : "var(--bg-surface)",
        }}
      />

      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        aria-label={label}
        aria-valuetext={`${pct} persen`}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="wavy-range absolute inset-0 h-full w-full"
      />
    </div>
  );
}

interface AudioMixerProps {
  onVolumeChange: (id: TrackId, volume: number) => void;
  onTrackToggle: (id: TrackId) => void;
  onMasterVolumeChange: (volume: number) => void;
  onMasterMuteToggle: () => void;
  onCopyShareLink: () => void;
}

export function AudioMixer({
  onVolumeChange,
  onTrackToggle,
  onMasterVolumeChange,
  onMasterMuteToggle,
  onCopyShareLink,
}: AudioMixerProps) {
  const tracks = useSuaraKotaStore((s) => s.tracks);
  const masterVolume = useSuaraKotaStore((s) => s.masterVolume);
  const isMuted = useSuaraKotaStore((s) => s.isMuted);
  const hoveredTrack = useSuaraKotaStore((s) => s.hoveredTrack);
  const mixerExpanded = useSuaraKotaStore((s) => s.mixerExpanded);
  const setMixerExpanded = useSuaraKotaStore((s) => s.setMixerExpanded);
  const zenMode = useSuaraKotaStore((s) => s.zenMode);
  const toggleZenMode = useSuaraKotaStore((s) => s.toggleZenMode);

  const timerPreset = useSuaraKotaStore((s) => s.timerPreset);
  const timerSeconds = useSuaraKotaStore((s) => s.timerSeconds);
  const timerRunning = useSuaraKotaStore((s) => s.timerRunning);
  const muteOnTimerEnd = useSuaraKotaStore((s) => s.muteOnTimerEnd);
  const setTimerPreset = useSuaraKotaStore((s) => s.setTimerPreset);
  const toggleTimerRunning = useSuaraKotaStore((s) => s.toggleTimerRunning);
  const resetTimer = useSuaraKotaStore((s) => s.resetTimer);
  const toggleMuteOnTimerEnd = useSuaraKotaStore((s) => s.toggleMuteOnTimerEnd);

  const activeCount = TRACK_DEFINITIONS.filter((t) => tracks[t.id] > 0).length;

  const timerTabs: { key: TimerPresetKey; label: string }[] = [
    { key: "focus", label: "25m" },
    { key: "shortBreak", label: "5m" },
    { key: "longBreak", label: "15m" },
  ];

  if (zenMode) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
        <div className="sketch-box pointer-events-auto flex items-center gap-2 px-3 py-2">
          <button
            type="button"
            onClick={onMasterMuteToggle}
            className="sketch-btn inline-flex min-h-[44px] items-center gap-2 bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)]"
            aria-pressed={isMuted}
          >
            {isMuted ? <VolumeOffIcon size={17} /> : <VolumeOnIcon size={17} />}
            <span>{isMuted ? "Audio Senyap" : `${activeCount} Suara Aktif`}</span>
          </button>
          <span className="font-mono text-sm font-bold tabular-nums text-[var(--ink-primary)]">
            {formatClock(timerSeconds)}
          </span>
          <button
            type="button"
            onClick={toggleZenMode}
            className="sketch-stamp inline-flex min-h-[44px] items-center px-3.5 py-2 text-xs font-bold"
          >
            Buka Mixer
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Panel Mixer Suara dan Timer Fokus"
      className="relative z-30 flex w-full shrink-0 flex-col md:pointer-events-none md:fixed md:inset-x-0 md:bottom-0 md:px-4 md:pb-4 lg:px-6"
    >
      {/* Mobile Torn-Paper Edge (Design System §5) */}
      <div className="relative -mt-3 h-3 w-full overflow-hidden md:hidden" aria-hidden="true">
        <svg
          viewBox="0 0 360 14"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            d="M0 14 L0 7 L14 3 L28 9 L44 4 L58 8 L76 2 L92 9 L110 4 L128 8 L146 3 L164 9 L182 4 L200 8 L218 3 L236 9 L254 4 L272 8 L290 3 L308 9 L326 4 L344 8 L360 4 L360 14 Z"
            fill="var(--bg-surface)"
          />
          <path
            d="M0 7 L14 3 L28 9 L44 4 L58 8 L76 2 L92 9 L110 4 L128 8 L146 3 L164 9 L182 4 L200 8 L218 3 L236 9 L254 4 L272 8 L290 3 L308 9 L326 4 L344 8 L360 4"
            fill="none"
            stroke="var(--ink-primary)"
            strokeWidth="2"
          />
        </svg>
      </div>

      <div className="sketch-drawer mx-auto w-full max-w-6xl bg-[var(--bg-surface)] md:pointer-events-auto md:bg-transparent">
        <div className="sketch-dock px-3.5 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-4 md:py-3">
          {/* Master Control Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onMasterMuteToggle}
                aria-pressed={isMuted}
                className={`sketch-btn inline-flex min-h-[44px] items-center gap-2 px-3.5 py-2 text-xs font-bold sm:text-sm ${
                  isMuted
                    ? "bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
                    : "bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                }`}
              >
                {isMuted ? (
                  <VolumeOffIcon size={18} />
                ) : (
                  <VolumeOnIcon size={18} />
                )}
                <span>{isMuted ? "Nyalakan Audio" : "Senyapkan"}</span>
              </button>

              <div className="flex items-center gap-2 pl-1">
                <label
                  htmlFor="master-volume"
                  className="text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Master
                </label>
                <div className="w-24 sm:w-28">
                  <WavySlider
                    id="master-volume"
                    label="Volume utama semua suara"
                    value={isMuted ? 0 : masterVolume}
                    onChange={onMasterVolumeChange}
                  />
                </div>
                <span className="min-w-[3.2ch] font-mono text-xs font-bold tabular-nums text-[var(--ink-primary)]">
                  {isMuted ? 0 : Math.round(masterVolume * 100)}%
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCopyShareLink}
                className="sketch-btn inline-flex min-h-[44px] items-center gap-1.5 bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)]"
              >
                <ShareLinkIcon size={16} />
                <span>Salin Tautan</span>
              </button>

              <button
                type="button"
                onClick={() => setMixerExpanded(!mixerExpanded)}
                aria-expanded={mixerExpanded}
                aria-controls="bento-mixer-body"
                className="sketch-btn inline-flex min-h-[44px] items-center gap-1.5 bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)]"
              >
                <span>{mixerExpanded ? "Ciutkan" : `Mixer (${activeCount})`}</span>
                <ChevronIcon
                  size={16}
                  direction={mixerExpanded ? "down" : "up"}
                />
              </button>
            </div>
          </div>

          {/* Expandable Bento Mixer Grid + Sticky-Note Focus Timer */}
          {mixerExpanded && (
            <div
              id="bento-mixer-body"
              className="grid grid-cols-1 gap-3 border-t-2 border-dashed border-[var(--ink-secondary)]/45 pt-3 md:grid-cols-12"
            >
              {/* Audio Tracks Bento Area (5 tracks: asymmetric 2 + 3 cadence on desktop) */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:col-span-8 lg:col-span-9 lg:grid-cols-6">
                {TRACK_DEFINITIONS.map((track, idx) => {
                  const vol = tracks[track.id];
                  const pct = Math.round(vol * 100);
                  const isActive = vol > 0 && !isMuted;
                  const isHoveredIn3D = hoveredTrack === track.id;
                  // Balanced Bento cadence: 2+2+full on tablet (sm/md), 2+3 on desktop (lg)
                  const spanClass =
                    idx < 2
                      ? "lg:col-span-3"
                      : idx === 4
                        ? "sm:col-span-2 lg:col-span-2"
                        : "lg:col-span-2";

                  return (
                    <div
                      key={track.id}
                      className={`${
                        idx % 2 === 0 ? "sketch-box" : "sketch-box-alt"
                      } ${spanClass} flex flex-col justify-between p-3 ${
                        isHoveredIn3D
                          ? "ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]"
                          : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onTrackToggle(track.id)}
                          aria-pressed={vol > 0}
                          aria-label={`${
                            vol > 0 ? "Matikan" : "Nyalakan"
                          } suara ${track.label} (${track.objectLabel})`}
                          className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--ink-primary)] transition-colors ${
                              isActive
                                ? "bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                                : "bg-[var(--bg-canvas)] text-[var(--ink-secondary)]"
                            }`}
                          >
                            <TrackIcon id={track.id} size={19} />
                          </span>
                          <span className="min-w-0">
                            <span
                              className={`inline-block text-sm font-bold leading-snug text-[var(--ink-primary)] ${
                                isActive ? "sketch-highlight" : ""
                              }`}
                            >
                              {track.label}
                            </span>
                            <span className="block truncate text-xs text-[var(--ink-secondary)]">
                              {track.objectLabel}
                            </span>
                          </span>
                        </button>

                        <span className="pt-2 font-mono text-xs font-bold tabular-nums text-[var(--ink-primary)]">
                          {pct}%
                        </span>
                      </div>

                      <div className="mt-1">
                        <label
                          htmlFor={`slider-${track.id}`}
                          className="sr-only"
                        >
                          Volume {track.label}
                        </label>
                        <WavySlider
                          id={`slider-${track.id}`}
                          label={`Volume ${track.label}`}
                          value={vol}
                          onChange={(val) => onVolumeChange(track.id, val)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sticky-Note Focus Timer (Design System §6.2: tilted -1deg) */}
              <aside
                aria-label="Timer Fokus Pomodoro"
                className="sketch-sticky relative flex flex-col justify-between p-3.5 md:col-span-4 lg:col-span-3 lg:-rotate-1"
              >
                {/* Decorative sketchbook masking tape strip at top center */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2.5 left-1/2 h-4 w-14 -translate-x-1/2 rotate-1 border border-[var(--ink-primary)]/40 bg-[var(--accent-highlight)]/70"
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-xl leading-tight text-[var(--ink-primary)]">
                      Timer Fokus
                    </h2>
                    <div
                      className="flex items-center gap-1"
                      role="group"
                      aria-label="Durasi timer"
                    >
                      {timerTabs.map((tab) => {
                        const selected = timerPreset === tab.key;
                        return (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setTimerPreset(tab.key)}
                            aria-pressed={selected}
                            className={`min-h-[34px] rounded-md border-2 border-[var(--ink-primary)] px-2 font-mono text-xs font-bold transition-colors ${
                              selected
                                ? "bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                                : "bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <p
                    aria-live="off"
                    className="mt-2 text-center font-mono text-3xl font-bold tracking-tight tabular-nums text-[var(--ink-primary)] sm:text-4xl"
                  >
                    {formatClock(timerSeconds)}
                  </p>
                </div>

                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleTimerRunning}
                      className="sketch-stamp inline-flex min-h-[44px] flex-1 items-center justify-center px-3 py-2 text-sm font-bold"
                    >
                      {timerRunning
                        ? "Jeda"
                        : timerSeconds === 0
                          ? "Ulangi"
                          : "Mulai Fokus"}
                    </button>
                    <button
                      type="button"
                      onClick={resetTimer}
                      aria-label="Atur ulang timer fokus"
                      className="sketch-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                    >
                      <ResetIcon size={18} />
                    </button>
                  </div>

                  <label className="flex min-h-[36px] items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={muteOnTimerEnd}
                      onChange={toggleMuteOnTimerEnd}
                      className="h-4 w-4 accent-[var(--accent-primary)]"
                    />
                    <span>Senyapkan audio saat selesai</span>
                  </label>
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
