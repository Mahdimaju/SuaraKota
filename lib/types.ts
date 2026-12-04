export type TrackId = "rain" | "river" | "wind" | "cafe" | "lofi";

export type TimeMode = "auto" | "day" | "sunset" | "night";
export type ResolvedTheme = "day" | "sunset" | "night";

export type AudioMix = Record<TrackId, number>;

export interface TrackDefinition {
  id: TrackId;
  label: string;
  objectLabel: string;
  description: string;
  defaultVolume: number;
  audioUrl?: string;
}

export interface SceneData {
  id: string;
  slug: string;
  name: string;
  location: string;
  description: string;
  model_url: string;
  default_tracks: TrackId[];
  is_active: boolean;
}

export interface PresetRecord {
  id: string;
  scene_id: string;
  title: string;
  time_mode: TimeMode;
  audio_mix: AudioMix;
  is_public: boolean;
  share_code: string;
  created_at: string;
  source?: "supabase" | "local";
}

export const TRACK_IDS: readonly TrackId[] = [
  "rain",
  "river",
  "wind",
  "cafe",
  "lofi",
] as const;

export const TRACK_DEFINITIONS: readonly TrackDefinition[] = [
  {
    id: "rain",
    label: "Hujan",
    objectLabel: "Jendela Kafe",
    description: "Rintik hujan halus di kaca jendela",
    defaultVolume: 0.45,
  },
  {
    id: "river",
    label: "Riak Sungai",
    objectLabel: "Dermaga & Air",
    description: "Aliran sungai tenang di samping kafe",
    defaultVolume: 0.3,
  },
  {
    id: "wind",
    label: "Angin Sore",
    objectLabel: "Pepohonan Tepi",
    description: "Hembusan angin pelan di dedaunan",
    defaultVolume: 0.15,
  },
  {
    id: "cafe",
    label: "Obrolan Kafe",
    objectLabel: "Meja Kopi",
    description: "Suasana percakapan samar dan cangkir",
    defaultVolume: 0.25,
  },
  {
    id: "lofi",
    label: "Musik Lo-Fi",
    objectLabel: "Lampu & Radio Kafe",
    description: "Alunan piano hangat bertempo lambat",
    defaultVolume: 0.35,
  },
] as const;

export const DEFAULT_SCENE: SceneData = {
  id: "00000000-0000-4000-8000-000000000001",
  slug: "tepi-sungai-kafe",
  name: "Tepi Sungai & Sudut Kafe",
  location: "Sudut Kota, 06.91 LS",
  description:
    "Diorama isometrik sudut kafe di tepi sungai dengan jendela hujan, dermaga kayu, pepohonan, dan lampu jalan.",
  model_url: "procedural://tepi-sungai-kafe",
  default_tracks: ["rain", "river", "wind", "cafe", "lofi"],
  is_active: true,
};

export const DEFAULT_AUDIO_MIX: AudioMix = {
  rain: 0.45,
  river: 0.3,
  wind: 0.15,
  cafe: 0.25,
  lofi: 0.35,
};

export function clampVolume(value: unknown, fallback = 0): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(1, Math.max(0, num)) * 100) / 100;
}

export function sanitizeAudioMix(
  raw: Partial<Record<string, unknown>> | null | undefined,
  fallback: AudioMix = DEFAULT_AUDIO_MIX
): AudioMix {
  const next = { ...fallback };
  if (!raw || typeof raw !== "object") return next;
  for (const id of TRACK_IDS) {
    if (id in raw && raw[id] !== undefined && raw[id] !== "") {
      next[id] = clampVolume(raw[id], fallback[id]);
    }
  }
  return next;
}

export function isValidTimeMode(value: unknown): value is TimeMode {
  return (
    value === "auto" ||
    value === "day" ||
    value === "sunset" ||
    value === "night"
  );
}

/**
 * Resolves adaptive theme per PRD 5.3:
 * 05:00 - 15:59 -> day (Pagi/Siang)
 * 16:00 - 18:29 -> sunset (Senja)
 * 18:30 - 04:59 -> night (Malam)
 */
export function resolveThemeFromTime(
  mode: TimeMode,
  hour: number,
  minute = 0
): ResolvedTheme {
  if (mode !== "auto") return mode;
  const totalMinutes = ((hour % 24) + 24) % 24 * 60 + minute;
  if (totalMinutes >= 5 * 60 && totalMinutes < 16 * 60) {
    return "day";
  }
  if (totalMinutes >= 16 * 60 && totalMinutes < 18 * 60 + 30) {
    return "sunset";
  }
  return "night";
}

export function parseMixFromSearchParams(params: URLSearchParams): {
  hasMixParams: boolean;
  mix: AudioMix;
  timeMode?: TimeMode;
  presetCode?: string;
} {
  const presetCode = params.get("preset")?.trim() || undefined;
  const timeParam = params.get("time");
  const timeMode = isValidTimeMode(timeParam) ? timeParam : undefined;

  let hasMixParams = false;
  const mix: AudioMix = {
    rain: 0,
    river: 0,
    wind: 0,
    cafe: 0,
    lofi: 0,
  };

  for (const id of TRACK_IDS) {
    const raw = params.get(id);
    if (raw !== null) {
      hasMixParams = true;
      mix[id] = clampVolume(raw, 0);
    }
  }

  return {
    hasMixParams,
    mix: hasMixParams ? mix : { ...DEFAULT_AUDIO_MIX },
    timeMode,
    presetCode,
  };
}

export function buildShareQuery(
  mix: AudioMix,
  timeMode: TimeMode,
  presetCode?: string
): string {
  const params = new URLSearchParams();
  if (presetCode) {
    params.set("preset", presetCode);
  }
  for (const id of TRACK_IDS) {
    if (mix[id] > 0) {
      params.set(id, mix[id].toFixed(2).replace(/\.?0+$/, ""));
    }
  }
  params.set("time", timeMode);
  return `?${params.toString()}`;
}
