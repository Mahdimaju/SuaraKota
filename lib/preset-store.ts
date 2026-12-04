import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  DEFAULT_SCENE,
  isValidTimeMode,
  sanitizeAudioMix,
  type AudioMix,
  type PresetRecord,
  type SceneData,
  type TimeMode,
} from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), ".data");
const PRESETS_FILE = path.join(DATA_DIR, "presets.json");

const STARTER_PRESETS: PresetRecord[] = [
  {
    id: "preset-hujan-ngoding",
    scene_id: DEFAULT_SCENE.id,
    title: "Hujan Malam Sambil Ngoding",
    time_mode: "night",
    audio_mix: { rain: 0.75, river: 0.2, wind: 0.1, cafe: 0.15, lofi: 0.45 },
    is_public: true,
    share_code: "hujan-malam",
    created_at: "2026-12-01T12:00:00.000Z",
    source: "local",
  },
  {
    id: "preset-kafe-senja",
    scene_id: DEFAULT_SCENE.id,
    title: "Kopi Senja Tepi Sungai",
    time_mode: "sunset",
    audio_mix: { rain: 0, river: 0.55, wind: 0.3, cafe: 0.5, lofi: 0.35 },
    is_public: true,
    share_code: "kafe-senja",
    created_at: "2026-12-02T10:00:00.000Z",
    source: "local",
  },
  {
    id: "preset-pagi-tenang",
    scene_id: DEFAULT_SCENE.id,
    title: "Pagi Cerah Tanpa Musik",
    time_mode: "day",
    audio_mix: { rain: 0, river: 0.45, wind: 0.35, cafe: 0.2, lofi: 0 },
    is_public: true,
    share_code: "pagi-tenang",
    created_at: "2026-12-03T08:00:00.000Z",
    source: "local",
  },
];

// shortcut: falls back to in-memory map if filesystem is read-only (e.g. serverless without Supabase env vars); configure Supabase env vars for durable cloud storage.
let memoryPresets: PresetRecord[] | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

function getSupabaseHeaders(): HeadersInit {
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

async function readLocalPresets(): Promise<PresetRecord[]> {
  if (memoryPresets) return memoryPresets;
  try {
    const raw = await fs.readFile(PRESETS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memoryPresets = parsed;
      return parsed;
    }
  } catch {
    // First run: seed starter presets
  }
  memoryPresets = [...STARTER_PRESETS];
  await writeLocalPresets(memoryPresets);
  return memoryPresets;
}

async function writeLocalPresets(presets: PresetRecord[]): Promise<void> {
  memoryPresets = presets;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(PRESETS_FILE, JSON.stringify(presets, null, 2), "utf8");
  } catch {
    // Keep in-memory state when running on a read-only filesystem
  }
}

export async function listScenes(): Promise<SceneData[]> {
  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/scenes?is_active=eq.true&select=*`,
        { headers: getSupabaseHeaders(), cache: "no-store" }
      );
      if (res.ok) {
        const rows = (await res.json()) as SceneData[];
        if (Array.isArray(rows) && rows.length > 0) return rows;
      }
    } catch {
      // Fallback to built-in active scene when Supabase is unreachable
    }
  }
  return [DEFAULT_SCENE];
}

export async function listPresets(): Promise<{
  presets: PresetRecord[];
  storage: "supabase" | "local";
}> {
  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/presets?select=*&order=created_at.desc`,
        { headers: getSupabaseHeaders(), cache: "no-store" }
      );
      if (res.ok) {
        const rows = (await res.json()) as PresetRecord[];
        return {
          presets: rows.map((row) => ({ ...row, source: "supabase" })),
          storage: "supabase",
        };
      }
    } catch {
      // Fallback cleanly to local storage
    }
  }

  const local = await readLocalPresets();
  return { presets: local, storage: "local" };
}

export async function getPresetByCode(
  code: string
): Promise<PresetRecord | null> {
  const cleanCode = code.trim();
  if (!cleanCode) return null;

  if (isSupabaseConfigured()) {
    try {
      const query = new URLSearchParams({
        select: "*",
        or: `(share_code.eq.${cleanCode},id.eq.${cleanCode})`,
        limit: "1",
      });
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/presets?${query}`,
        { headers: getSupabaseHeaders(), cache: "no-store" }
      );
      if (res.ok) {
        const rows = (await res.json()) as PresetRecord[];
        if (rows[0]) return { ...rows[0], source: "supabase" };
      }
    } catch {
      // Fall through to local lookup
    }
  }

  const local = await readLocalPresets();
  return (
    local.find(
      (item) => item.share_code === cleanCode || item.id === cleanCode
    ) ?? null
  );
}

export interface CreatePresetInput {
  title: string;
  time_mode?: TimeMode;
  audio_mix: Partial<Record<string, unknown>>;
  is_public?: boolean;
  scene_id?: string;
}

export function validateCreatePreset(body: unknown): {
  ok: true;
  data: {
    title: string;
    time_mode: TimeMode;
    audio_mix: AudioMix;
    is_public: boolean;
    scene_id: string;
  };
} | {
  ok: false;
  error: string;
} {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Data preset tidak valid." };
  }
  const input = body as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (title.length < 2 || title.length > 80) {
    return {
      ok: false,
      error: "Nama preset wajib diisi antara 2 sampai 80 karakter.",
    };
  }
  const time_mode: TimeMode = isValidTimeMode(input.time_mode)
    ? input.time_mode
    : "auto";
  const audio_mix = sanitizeAudioMix(
    input.audio_mix as Partial<Record<string, unknown>>,
    { rain: 0, river: 0, wind: 0, cafe: 0, lofi: 0 }
  );
  const hasAnySound = Object.values(audio_mix).some((v) => v > 0);
  if (!hasAnySound) {
    return {
      ok: false,
      error: "Nyalakan minimal satu lapisan suara sebelum menyimpan preset.",
    };
  }
  const is_public = Boolean(input.is_public);
  const scene_id =
    typeof input.scene_id === "string" && input.scene_id.trim()
      ? input.scene_id.trim()
      : DEFAULT_SCENE.id;

  return {
    ok: true,
    data: { title, time_mode, audio_mix, is_public, scene_id },
  };
}

function generateShareCode(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 18);
  const suffix = crypto.randomBytes(3).toString("hex");
  return slug ? `${slug}-${suffix}` : `mix-${suffix}`;
}

export async function createPreset(
  rawBody: unknown
): Promise<
  | { ok: true; preset: PresetRecord }
  | { ok: false; status: number; error: string }
> {
  const checked = validateCreatePreset(rawBody);
  if (!checked.ok) {
    return { ok: false, status: 400, error: checked.error };
  }

  const share_code = generateShareCode(checked.data.title);
  const record: PresetRecord = {
    id: crypto.randomUUID(),
    scene_id: checked.data.scene_id,
    title: checked.data.title,
    time_mode: checked.data.time_mode,
    audio_mix: checked.data.audio_mix,
    is_public: checked.data.is_public,
    share_code,
    created_at: new Date().toISOString(),
    source: "local",
  };

  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/presets`,
        {
          method: "POST",
          headers: {
            ...getSupabaseHeaders(),
            Prefer: "return=representation",
          },
          body: JSON.stringify({
            scene_id: record.scene_id,
            title: record.title,
            time_mode: record.time_mode,
            audio_mix: record.audio_mix,
            is_public: record.is_public,
            share_code: record.share_code,
          }),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as PresetRecord[];
        if (rows[0]) {
          return { ok: true, preset: { ...rows[0], source: "supabase" } };
        }
      }
    } catch {
      // Fallback to local save below
    }
  }

  const existing = await readLocalPresets();
  const next = [record, ...existing];
  await writeLocalPresets(next);
  return { ok: true, preset: record };
}

export async function deletePresetById(
  idOrCode: string
): Promise<{ ok: boolean; deleted: boolean }> {
  const target = idOrCode.trim();
  if (!target) return { ok: false, deleted: false };

  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/presets?id=eq.${encodeURIComponent(target)}`,
        { method: "DELETE", headers: getSupabaseHeaders() }
      );
      if (res.ok) {
        return { ok: true, deleted: true };
      }
    } catch {
      // Fall through to local store
    }
  }

  const existing = await readLocalPresets();
  const next = existing.filter(
    (item) => item.id !== target && item.share_code !== target
  );
  if (next.length === existing.length) {
    return { ok: true, deleted: false };
  }
  await writeLocalPresets(next);
  return { ok: true, deleted: true };
}
