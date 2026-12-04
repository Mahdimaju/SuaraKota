import { create } from "zustand";
import {
  DEFAULT_AUDIO_MIX,
  DEFAULT_SCENE,
  clampVolume,
  resolveThemeFromTime,
  type AudioMix,
  type ResolvedTheme,
  type SceneData,
  type TimeMode,
  type TrackId,
} from "@/lib/types";

export type TimerPresetKey = "focus" | "shortBreak" | "longBreak";

export const TIMER_DURATIONS: Record<TimerPresetKey, number> = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

interface SuaraKotaState {
  scene: SceneData;
  tracks: AudioMix;
  lastNonZeroTracks: AudioMix;
  masterVolume: number;
  isMuted: boolean;
  audioReady: boolean;
  audioError: string | null;
  showWelcome: boolean;

  timeMode: TimeMode;
  resolvedTheme: ResolvedTheme;
  powerSaver: boolean;
  zenMode: boolean;
  mixerExpanded: boolean;
  presetModalOpen: boolean;

  hoveredTrack: TrackId | null;
  statusMessage: string | null;

  timerPreset: TimerPresetKey;
  timerSeconds: number;
  timerRunning: boolean;
  muteOnTimerEnd: boolean;

  setScene: (scene: SceneData) => void;
  setTrackVolume: (id: TrackId, volume: number) => void;
  toggleTrack: (id: TrackId) => void;
  applyMix: (mix: AudioMix, timeMode?: TimeMode) => void;
  setMasterVolume: (volume: number) => void;
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  setAudioReady: (ready: boolean, error?: string | null) => void;
  dismissWelcome: () => void;

  setTimeMode: (mode: TimeMode) => void;
  syncClockTheme: () => void;
  togglePowerSaver: () => void;
  toggleZenMode: () => void;
  setMixerExpanded: (expanded: boolean) => void;
  setPresetModalOpen: (open: boolean) => void;
  setHoveredTrack: (id: TrackId | null) => void;
  setStatusMessage: (msg: string | null) => void;

  setTimerPreset: (preset: TimerPresetKey) => void;
  toggleTimerRunning: () => void;
  resetTimer: () => void;
  tickTimer: () => boolean;
  toggleMuteOnTimerEnd: () => void;
}

function getCurrentResolvedTheme(mode: TimeMode): ResolvedTheme {
  const now = new Date();
  return resolveThemeFromTime(mode, now.getHours(), now.getMinutes());
}

export const useSuaraKotaStore = create<SuaraKotaState>((set, get) => ({
  scene: DEFAULT_SCENE,
  tracks: { ...DEFAULT_AUDIO_MIX },
  lastNonZeroTracks: { ...DEFAULT_AUDIO_MIX },
  masterVolume: 0.8,
  isMuted: false,
  audioReady: false,
  audioError: null,
  showWelcome: true,

  timeMode: "auto",
  resolvedTheme: "day",
  powerSaver: false,
  zenMode: false,
  mixerExpanded: true,
  presetModalOpen: false,

  hoveredTrack: null,
  statusMessage: null,

  timerPreset: "focus",
  timerSeconds: TIMER_DURATIONS.focus,
  timerRunning: false,
  muteOnTimerEnd: true,

  setScene: (scene) => set({ scene }),

  setTrackVolume: (id, volume) => {
    const clean = clampVolume(volume, 0);
    set((state) => ({
      tracks: { ...state.tracks, [id]: clean },
      lastNonZeroTracks:
        clean > 0
          ? { ...state.lastNonZeroTracks, [id]: clean }
          : state.lastNonZeroTracks,
    }));
  },

  toggleTrack: (id) => {
    const state = get();
    const current = state.tracks[id];
    const nextVolume =
      current > 0 ? 0 : Math.max(0.4, state.lastNonZeroTracks[id] || 0.5);
    set({
      tracks: { ...state.tracks, [id]: nextVolume },
      lastNonZeroTracks:
        nextVolume > 0
          ? { ...state.lastNonZeroTracks, [id]: nextVolume }
          : state.lastNonZeroTracks,
    });
  },

  applyMix: (mix, timeMode) => {
    set((state) => {
      const nextMode = timeMode ?? state.timeMode;
      const nextLast = { ...state.lastNonZeroTracks };
      (Object.keys(mix) as TrackId[]).forEach((id) => {
        if (mix[id] > 0) nextLast[id] = mix[id];
      });
      return {
        tracks: { ...mix },
        lastNonZeroTracks: nextLast,
        timeMode: nextMode,
        resolvedTheme: getCurrentResolvedTheme(nextMode),
      };
    });
  },

  setMasterVolume: (volume) => {
    const clean = clampVolume(volume, 0.8);
    set({ masterVolume: clean, isMuted: clean === 0 ? true : false });
  },

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  setMuted: (muted) => set({ isMuted: muted }),
  setAudioReady: (ready, error = null) =>
    set({ audioReady: ready, audioError: error }),
  dismissWelcome: () => set({ showWelcome: false }),

  setTimeMode: (mode) =>
    set({
      timeMode: mode,
      resolvedTheme: getCurrentResolvedTheme(mode),
    }),

  syncClockTheme: () => {
    const mode = get().timeMode;
    set({ resolvedTheme: getCurrentResolvedTheme(mode) });
  },

  togglePowerSaver: () =>
    set((state) => ({ powerSaver: !state.powerSaver })),

  toggleZenMode: () =>
    set((state) => ({
      zenMode: !state.zenMode,
      mixerExpanded: state.zenMode ? true : false,
    })),

  setMixerExpanded: (expanded) =>
    set({ mixerExpanded: expanded, zenMode: !expanded ? false : false }),

  setPresetModalOpen: (open) => set({ presetModalOpen: open }),
  setHoveredTrack: (id) => set({ hoveredTrack: id }),
  setStatusMessage: (msg) => set({ statusMessage: msg }),

  setTimerPreset: (preset) =>
    set({
      timerPreset: preset,
      timerSeconds: TIMER_DURATIONS[preset],
      timerRunning: false,
    }),

  toggleTimerRunning: () =>
    set((state) => {
      if (state.timerSeconds <= 0) {
        return {
          timerSeconds: TIMER_DURATIONS[state.timerPreset],
          timerRunning: true,
        };
      }
      return { timerRunning: !state.timerRunning };
    }),

  resetTimer: () =>
    set((state) => ({
      timerSeconds: TIMER_DURATIONS[state.timerPreset],
      timerRunning: false,
    })),

  tickTimer: () => {
    const state = get();
    if (!state.timerRunning) return false;
    if (state.timerSeconds <= 1) {
      set({
        timerSeconds: 0,
        timerRunning: false,
        isMuted: state.muteOnTimerEnd ? true : state.isMuted,
      });
      return true;
    }
    set({ timerSeconds: state.timerSeconds - 1 });
    return false;
  },

  toggleMuteOnTimerEnd: () =>
    set((state) => ({ muteOnTimerEnd: !state.muteOnTimerEnd })),
}));
