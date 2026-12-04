"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audioEngine } from "@/lib/audio-engine";
import { useSuaraKotaStore } from "@/lib/store";
import {
  buildShareQuery,
  parseMixFromSearchParams,
  sanitizeAudioMix,
  TRACK_DEFINITIONS,
  type PresetRecord,
  type SceneData,
  type TimeMode,
  type TrackId,
} from "@/lib/types";
import { DioramaCanvas } from "@/components/DioramaCanvas";
import { AudioMixer } from "@/components/AudioMixer";
import { PresetModal } from "@/components/PresetModal";
import { WelcomeOverlay } from "@/components/WelcomeOverlay";
import {
  BookmarkIcon,
  LeafPowerIcon,
  TimeModeIcon,
  ZenEyeIcon,
} from "@/components/SketchIcons";

const TIME_MODES: { id: TimeMode; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "day", label: "Pagi" },
  { id: "sunset", label: "Senja" },
  { id: "night", label: "Malam" },
];

interface SuaraKotaAppProps {
  initialScene: SceneData;
}

export function SuaraKotaApp({ initialScene }: SuaraKotaAppProps) {
  const scene = useSuaraKotaStore((s) => s.scene);
  const setScene = useSuaraKotaStore((s) => s.setScene);
  const tracks = useSuaraKotaStore((s) => s.tracks);
  const masterVolume = useSuaraKotaStore((s) => s.masterVolume);
  const isMuted = useSuaraKotaStore((s) => s.isMuted);
  const audioReady = useSuaraKotaStore((s) => s.audioReady);
  const audioError = useSuaraKotaStore((s) => s.audioError);
  const showWelcome = useSuaraKotaStore((s) => s.showWelcome);

  const timeMode = useSuaraKotaStore((s) => s.timeMode);
  const resolvedTheme = useSuaraKotaStore((s) => s.resolvedTheme);
  const powerSaver = useSuaraKotaStore((s) => s.powerSaver);
  const zenMode = useSuaraKotaStore((s) => s.zenMode);
  const mixerExpanded = useSuaraKotaStore((s) => s.mixerExpanded);
  const presetModalOpen = useSuaraKotaStore((s) => s.presetModalOpen);
  const statusMessage = useSuaraKotaStore((s) => s.statusMessage);
  const timerRunning = useSuaraKotaStore((s) => s.timerRunning);

  const setTrackVolume = useSuaraKotaStore((s) => s.setTrackVolume);
  const toggleTrack = useSuaraKotaStore((s) => s.toggleTrack);
  const applyMix = useSuaraKotaStore((s) => s.applyMix);
  const setMasterVolume = useSuaraKotaStore((s) => s.setMasterVolume);
  const toggleMute = useSuaraKotaStore((s) => s.toggleMute);
  const setMuted = useSuaraKotaStore((s) => s.setMuted);
  const setAudioReady = useSuaraKotaStore((s) => s.setAudioReady);
  const dismissWelcome = useSuaraKotaStore((s) => s.dismissWelcome);
  const setTimeMode = useSuaraKotaStore((s) => s.setTimeMode);
  const syncClockTheme = useSuaraKotaStore((s) => s.syncClockTheme);
  const togglePowerSaver = useSuaraKotaStore((s) => s.togglePowerSaver);
  const toggleZenMode = useSuaraKotaStore((s) => s.toggleZenMode);
  const setPresetModalOpen = useSuaraKotaStore((s) => s.setPresetModalOpen);
  const setStatusMessage = useSuaraKotaStore((s) => s.setStatusMessage);
  const tickTimer = useSuaraKotaStore((s) => s.tickTimer);

  const [clockLabel, setClockLabel] = useState<string>("");
  const presetOpenerRef = useRef<HTMLButtonElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const announce = useCallback(
    (msg: string) => {
      setStatusMessage(msg);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setStatusMessage(null);
      }, 3200);
    },
    [setStatusMessage]
  );

  // Initialize scene, clock theme, and URL query / preset code on mount
  useEffect(() => {
    setScene(initialScene);
    syncClockTheme();

    const updateClock = () => {
      const now = new Date();
      setClockLabel(
        `${String(now.getHours()).padStart(2, "0")}:${String(
          now.getMinutes()
        ).padStart(2, "0")}`
      );
      syncClockTheme();
    };
    updateClock();
    const clockInterval = setInterval(updateClock, 30_000);

    const parsed = parseMixFromSearchParams(
      new URLSearchParams(window.location.search)
    );
    if (parsed.hasMixParams || parsed.timeMode) {
      applyMix(parsed.mix, parsed.timeMode);
    }

    if (parsed.presetCode) {
      void (async () => {
        try {
          const res = await fetch(
            `/api/presets/${encodeURIComponent(parsed.presetCode!)}`,
            { cache: "no-store" }
          );
          if (!res.ok) {
            announce("Kode preset pada tautan tidak ditemukan.");
            return;
          }
          const data = (await res.json()) as { preset?: PresetRecord };
          if (data.preset) {
            applyMix(
              sanitizeAudioMix(data.preset.audio_mix),
              data.preset.time_mode
            );
            announce(`Preset "${data.preset.title}" dimuat dari tautan.`);
          }
        } catch {
          announce("Gagal memuat preset dari tautan.");
        }
      })();
    }

    return () => {
      clearInterval(clockInterval);
    };
  }, [initialScene, setScene, syncClockTheme, applyMix, announce]);

  // Apply adaptive data-theme attribute to <html>
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  // Sync audio engine whenever audio state changes
  useEffect(() => {
    if (!audioReady) return;
    audioEngine.syncMix(tracks, masterVolume, isMuted);
  }, [audioReady, tracks, masterVolume, isMuted]);

  // Dispose Web Audio cleanly on unmount
  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, []);

  // Ensure audio context is unlocked on any deliberate audio gesture
  const ensureAudioStarted = useCallback(
    async (mutedOverride?: boolean) => {
      const state = useSuaraKotaStore.getState();
      const targetMuted =
        mutedOverride !== undefined ? mutedOverride : state.isMuted;
      try {
        await audioEngine.unlockAndSync(
          state.tracks,
          state.masterVolume,
          targetMuted
        );
        setAudioReady(true, null);
      } catch (err) {
        setAudioReady(
          false,
          err instanceof Error
            ? err.message
            : "Audio browser tidak dapat diaktifkan."
        );
      }
    },
    [setAudioReady]
  );

  // Space shortcut for global mute (only when focus is not on an interactive input/button)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || showWelcome || presetModalOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        tag === "button" ||
        tag === "a" ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      toggleMute();
      const nowMuted = useSuaraKotaStore.getState().isMuted;
      if (!audioReady && !nowMuted) {
        void ensureAudioStarted(false);
      }
      announce(nowMuted ? "Semua audio disenyapkan." : "Audio dinyalakan kembali.");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showWelcome, presetModalOpen, toggleMute, audioReady, ensureAudioStarted, announce]);

  // Focus timer tick loop
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      const finished = tickTimer();
      if (finished) {
        audioEngine.playTimerBell();
        announce("Sesi timer fokus selesai.");
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, tickTimer, announce]);

  const handleEnterWithAudio = useCallback(async () => {
    dismissWelcome();
    setMuted(false);
    await ensureAudioStarted(false);
    announce("Ruang fokus siap. Audio ambient aktif.");
  }, [dismissWelcome, setMuted, ensureAudioStarted, announce]);

  const handleEnterMuted = useCallback(() => {
    dismissWelcome();
    setMuted(true);
    announce("Masuk dalam mode senyap. Klik objek 3D atau geser slider kapan saja.");
  }, [dismissWelcome, setMuted, announce]);

  const handleTrackVolumeChange = useCallback(
    (id: TrackId, volume: number) => {
      setTrackVolume(id, volume);
      if (volume > 0 && isMuted) {
        setMuted(false);
      }
      if (!audioReady && volume > 0) {
        void ensureAudioStarted(false);
      }
    },
    [setTrackVolume, isMuted, setMuted, audioReady, ensureAudioStarted]
  );

  const handleTrackToggle = useCallback(
    (id: TrackId) => {
      toggleTrack(id);
      const nextVol = useSuaraKotaStore.getState().tracks[id];
      const def = TRACK_DEFINITIONS.find((t) => t.id === id);
      if (nextVol > 0) {
        if (isMuted) setMuted(false);
        if (!audioReady) {
          void ensureAudioStarted(false);
        }
        announce(
          `${def?.label ?? id} dinyalakan (${Math.round(nextVol * 100)}%).`
        );
      } else {
        announce(`${def?.label ?? id} dimatikan.`);
      }
    },
    [toggleTrack, isMuted, setMuted, audioReady, ensureAudioStarted, announce]
  );

  const handleMasterVolumeChange = useCallback(
    (volume: number) => {
      setMasterVolume(volume);
      if (!audioReady && volume > 0) {
        void ensureAudioStarted(false);
      }
    },
    [setMasterVolume, audioReady, ensureAudioStarted]
  );

  const handleMasterMuteToggle = useCallback(() => {
    toggleMute();
    const nowMuted = useSuaraKotaStore.getState().isMuted;
    if (!audioReady && !nowMuted) {
      void ensureAudioStarted(false);
    }
    announce(nowMuted ? "Audio disenyapkan." : "Audio dinyalakan.");
  }, [toggleMute, audioReady, ensureAudioStarted, announce]);

  const handleCopyUrl = useCallback(
    async (url: string, label = "Tautan preset disalin ke papan klip.") => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          const area = document.createElement("textarea");
          area.value = url;
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          document.execCommand("copy");
          document.body.removeChild(area);
        }
        announce(label);
      } catch {
        announce("Gagal menyalin otomatis. Salin URL langsung dari jendela Preset.");
      }
    },
    [announce]
  );

  const handleCopyCurrentMix = useCallback(() => {
    const query = buildShareQuery(tracks, timeMode);
    const fullUrl = `${window.location.origin}/${query}`;
    window.history.replaceState(null, "", query);
    void handleCopyUrl(fullUrl, "Tautan racikan suara disalin.");
  }, [tracks, timeMode, handleCopyUrl]);

  const handleApplyPreset = useCallback(
    (preset: PresetRecord) => {
      const cleanMix = sanitizeAudioMix(preset.audio_mix);
      applyMix(cleanMix, preset.time_mode);
      setMuted(false);
      const query = buildShareQuery(
        cleanMix,
        preset.time_mode,
        preset.share_code
      );
      window.history.replaceState(null, "", query);
      if (!audioReady) {
        void ensureAudioStarted(false);
      }
      announce(`Racikan "${preset.title}" diterapkan.`);
    },
    [applyMix, setMuted, audioReady, ensureAudioStarted, announce]
  );

  const cycleMobileTimeMode = () => {
    const idx = TIME_MODES.findIndex((m) => m.id === timeMode);
    const next = TIME_MODES[(idx + 1) % TIME_MODES.length];
    setTimeMode(next.id);
    announce(`Mode waktu diubah ke ${next.label}.`);
  };

  const currentTimeObj =
    TIME_MODES.find((m) => m.id === timeMode) ?? TIME_MODES[0];

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Top Floating Header & Utility Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-2.5 sm:p-4 lg:px-6 lg:pt-5">
        {/* Top-Left Floating Brand Pill (Design System §5) */}
        <div className="sketch-box pointer-events-auto flex min-w-0 shrink flex-col px-3 py-1.5 sm:px-4 sm:py-2.5">
          <div className="flex items-baseline gap-2">
            <h1 className="relative inline-block font-display text-xl leading-none tracking-tight text-[var(--ink-primary)] sm:text-[30px]">
              SuaraKota
              <svg
                viewBox="0 0 120 10"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-1 left-0 h-[6px] w-full sm:h-[7px]"
                aria-hidden="true"
              >
                <path
                  d="M2 6 Q 30 2, 60 6 T 118 5"
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </h1>
            {clockLabel && (
              <span className="hidden font-mono text-xs text-[var(--ink-secondary)] sm:inline">
                {clockLabel}
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-[11px] font-medium text-[var(--ink-secondary)] sm:text-xs">
            {scene.name}
          </p>
        </div>

        {/* Top-Right Utility Navigation */}
        <nav
          aria-label="Pengaturan suasana, daya, dan preset"
          className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2"
        >
          {/* Mobile compact time cycler (< 768px) */}
          <button
            type="button"
            onClick={cycleMobileTimeMode}
            className="sketch-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-bold text-[var(--ink-primary)] md:hidden"
            aria-label={`Ubah mode waktu, saat ini ${currentTimeObj.label}`}
          >
            <TimeModeIcon mode={timeMode} size={17} />
            <span className="hidden min-[400px]:inline">{currentTimeObj.label}</span>
          </button>

          {/* Tablet & Desktop full time-mode selector (>= 768px) */}
          <div
            role="group"
            aria-label="Pilih mode waktu"
            className="sketch-box hidden items-center gap-1 p-1 md:flex"
          >
            {TIME_MODES.map((m) => {
              const active = timeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setTimeMode(m.id);
                    announce(`Mode waktu: ${m.label}.`);
                  }}
                  aria-pressed={active}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-xs font-bold transition-colors ${
                    active
                      ? "border-[var(--ink-primary)] bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                      : "border-transparent bg-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <TimeModeIcon mode={m.id} size={16} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Power Saver Toggle (PRD §10) */}
          <button
            type="button"
            onClick={() => {
              togglePowerSaver();
              const next = useSuaraKotaStore.getState().powerSaver;
              announce(
                next
                  ? "Mode Hemat Daya aktif: partikel dan bayangan dimatikan."
                  : "Mode Hemat Daya dimatikan."
              );
            }}
            aria-pressed={powerSaver}
            aria-label="Mode Hemat Daya"
            title="Mode Hemat Daya (dpr 1x, tanpa bayangan & partikel)"
            className={`sketch-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold ${
              powerSaver
                ? "bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                : "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            }`}
          >
            <LeafPowerIcon size={17} />
            <span className="hidden xl:inline">Hemat Daya</span>
          </button>

          {/* Zen Mode Toggle (Desktop & Tablet) */}
          <button
            type="button"
            onClick={toggleZenMode}
            aria-pressed={zenMode}
            aria-label={zenMode ? "Keluar dari Mode Zen" : "Aktifkan Mode Zen"}
            className={`sketch-btn hidden min-h-[44px] items-center gap-1.5 px-3 py-2 text-xs font-bold md:inline-flex ${
              zenMode
                ? "bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                : "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
            }`}
          >
            <ZenEyeIcon size={17} />
            <span className="hidden lg:inline">Mode Zen</span>
          </button>

          {/* Presets & Share Modal Trigger */}
          <button
            ref={presetOpenerRef}
            type="button"
            onClick={() => setPresetModalOpen(true)}
            aria-label="Buka catatan preset dan tautan"
            className="sketch-stamp inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-bold sm:px-3.5 sm:text-sm"
          >
            <BookmarkIcon size={17} />
            <span>Preset</span>
          </button>
        </nav>
      </header>

      {/* Main Spatial Workspace: 3D Diorama + Collapsible Bento Mixer */}
      <main className="relative flex min-h-0 flex-1 flex-col">
        {/* 3D Diorama Canvas: Top 55% on mobile (expands when collapsed), full viewport on md+ */}
        <div
          className={`relative w-full transition-[flex-basis] duration-300 md:h-full md:flex-1 ${
            !mixerExpanded || zenMode ? "flex-1" : "h-[52%] min-h-[260px] shrink-0 md:h-full"
          }`}
        >
          <DioramaCanvas onObjectToggle={handleTrackToggle} />
        </div>

        {/* Live Status / Audio Error Toast */}
        {(statusMessage || audioError) && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed left-1/2 top-20 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 sm:top-24"
          >
            <div className="sketch-box-alt mx-auto w-fit max-w-full px-4 py-2 text-center text-xs font-semibold text-[var(--ink-primary)]">
              {audioError ?? statusMessage}
            </div>
          </div>
        )}

        {/* Collapsible Bento Audio Mixer & Sticky-Note Timer */}
        <div
          className={`${
            mixerExpanded && !zenMode
              ? "min-h-0 flex-1 overflow-y-auto md:flex-none md:overflow-visible"
              : "shrink-0"
          }`}
        >
          <AudioMixer
            onVolumeChange={handleTrackVolumeChange}
            onTrackToggle={handleTrackToggle}
            onMasterVolumeChange={handleMasterVolumeChange}
            onMasterMuteToggle={handleMasterMuteToggle}
            onCopyShareLink={handleCopyCurrentMix}
          />
        </div>
      </main>

      {/* Subtle accessible footer landmark */}
      <footer className="sr-only">
        SuaraKota: aplikasi ruang fokus ambient interaktif 3D untuk {scene.name}.
      </footer>

      {/* Autoplay Gate Welcome Overlay */}
      <WelcomeOverlay
        open={showWelcome}
        sceneName={scene.name}
        onEnterWithAudio={() => void handleEnterWithAudio()}
        onEnterMuted={handleEnterMuted}
      />

      {/* Preset Save, Load & Share Modal */}
      <PresetModal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        onApplyPreset={handleApplyPreset}
        onCopyUrl={(url, label) => void handleCopyUrl(url, label)}
        openerRef={presetOpenerRef}
      />
    </div>
  );
}
