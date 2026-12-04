"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSuaraKotaStore } from "@/lib/store";
import {
  buildShareQuery,
  TRACK_DEFINITIONS,
  type PresetRecord,
} from "@/lib/types";
import {
  BookmarkIcon,
  CloseIcon,
  ShareLinkIcon,
  TrashIcon,
} from "@/components/SketchIcons";

interface PresetModalProps {
  open: boolean;
  onClose: () => void;
  onApplyPreset: (preset: PresetRecord) => void;
  onCopyUrl: (url: string, label?: string) => void;
  openerRef: React.RefObject<HTMLButtonElement | null>;
}

const TIME_LABEL: Record<string, string> = {
  auto: "Otomatis",
  day: "Pagi",
  sunset: "Senja",
  night: "Malam",
};

export function PresetModal({
  open,
  onClose,
  onApplyPreset,
  onCopyUrl,
  openerRef,
}: PresetModalProps) {
  const tracks = useSuaraKotaStore((s) => s.tracks);
  const timeMode = useSuaraKotaStore((s) => s.timeMode);
  const scene = useSuaraKotaStore((s) => s.scene);

  const [activeTab, setActiveTab] = useState<"presets" | "account">("presets");
  const [presets, setPresets] = useState<PresetRecord[]>([]);
  const [storageMode, setStorageMode] = useState<"local" | "supabase">("local");
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [emailInput, setEmailInput] = useState("");
  const [authFeedback, setAuthFeedback] = useState<string | null>(null);

  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const loadPresets = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/presets", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Gagal memuat preset (HTTP ${res.status}).`);
      }
      const data = (await res.json()) as {
        presets: PresetRecord[];
        storage: "local" | "supabase";
      };
      setPresets(Array.isArray(data.presets) ? data.presets : []);
      setStorageMode(data.storage === "supabase" ? "supabase" : "local");
    } catch (err) {
      setFetchError(
        err instanceof Error
          ? err.message
          : "Tidak dapat memuat daftar preset saat ini."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const openerEl = openerRef.current;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (!cancelled) {
        void loadPresets();
      }
    }, 0);
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      openerEl?.focus();
    };
  }, [open, loadPresets, onClose, openerRef]);

  if (!open) return null;

  const currentShareQuery = buildShareQuery(tracks, timeMode);
  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const currentShareUrl = `${origin}/${currentShareQuery}`;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setFormError("Tulis nama racikan minimal 2 karakter terlebih dahulu.");
      return;
    }

    const activeLayers = Object.values(tracks).some((v) => v > 0);
    if (!activeLayers) {
      setFormError("Nyalakan minimal satu lapisan suara sebelum menyimpan.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/presets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmed,
          time_mode: timeMode,
          audio_mix: tracks,
          is_public: isPublic,
          scene_id: scene.id,
        }),
      });
      const payload = (await res.json()) as {
        preset?: PresetRecord;
        error?: string;
      };
      if (!res.ok || !payload.preset) {
        setFormError(payload.error || "Gagal menyimpan racikan.");
        return;
      }
      setPresets((prev) => [payload.preset!, ...prev]);
      setTitle("");
      setFormSuccess(`Racikan "${payload.preset.title}" berhasil disimpan.`);
    } catch {
      setFormError("Koneksi ke server terputus saat menyimpan racikan.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (preset: PresetRecord) => {
    try {
      const res = await fetch(`/api/presets/${encodeURIComponent(preset.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setFetchError("Gagal menghapus preset. Coba muat ulang daftar.");
        return;
      }
      setPresets((prev) => prev.filter((item) => item.id !== preset.id));
    } catch {
      setFetchError("Koneksi terputus saat menghapus preset.");
    }
  };

  const handleMagicLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !emailInput.includes("@")) {
      setAuthFeedback("Masukkan alamat email yang valid.");
      return;
    }
    if (storageMode === "local") {
      setAuthFeedback(
        "Supabase belum dihubungkan di lingkungan ini. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local lalu jalankan supabase/schema.sql untuk mengaktifkan Magic Link."
      );
      return;
    }
    setAuthFeedback(
      "Konfigurasi Supabase aktif. Hubungkan callback auth pada proyek Supabase kamu untuk mengirim tautan masuk."
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ink-primary)]/45 p-3 sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="preset-modal-title"
        className="sketch-box flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[var(--ink-primary)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookmarkIcon size={20} />
            <h2
              id="preset-modal-title"
              className="font-display text-2xl leading-none text-[var(--ink-primary)]"
            >
              Catatan Preset & Tautan
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela preset"
            className="sketch-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Bagian preset"
          className="flex gap-2 border-b-2 border-dashed border-[var(--ink-secondary)]/45 px-5 py-2.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "presets"}
            onClick={() => setActiveTab("presets")}
            className={`min-h-[44px] rounded-md border-2 border-[var(--ink-primary)] px-4 text-sm font-bold transition-colors ${
              activeTab === "presets"
                ? "bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                : "bg-[var(--bg-canvas)] text-[var(--ink-secondary)]"
            }`}
          >
            Racikan Suara ({presets.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "account"}
            onClick={() => setActiveTab("account")}
            className={`min-h-[44px] rounded-md border-2 border-[var(--ink-primary)] px-4 text-sm font-bold transition-colors ${
              activeTab === "account"
                ? "bg-[var(--accent-highlight)] text-[var(--ink-primary)]"
                : "bg-[var(--bg-canvas)] text-[var(--ink-secondary)]"
            }`}
          >
            Sinkronisasi Akun
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {activeTab === "presets" ? (
            <>
              {/* Quick Shareable URL block */}
              <div className="sketch-note p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--ink-secondary)]">
                  Tautan Racikan Saat Ini
                </p>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <code className="min-w-0 flex-1 overflow-x-auto rounded border border-[var(--ink-secondary)]/50 bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs text-[var(--ink-primary)]">
                    {currentShareUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      onCopyUrl(
                        currentShareUrl,
                        "Tautan racikan saat ini disalin."
                      )
                    }
                    className="sketch-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 bg-[var(--accent-highlight)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
                  >
                    <ShareLinkIcon size={16} />
                    <span>Salin URL</span>
                  </button>
                </div>
              </div>

              {/* Save Current Mix Form */}
              <form onSubmit={handleSave} className="sketch-note space-y-3 p-4">
                <h3 className="font-display text-xl text-[var(--ink-primary)]">
                  Simpan Racikan Baru
                </h3>

                <div>
                  <label
                    htmlFor="preset-title-input"
                    className="block text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    Nama Racikan
                  </label>
                  <input
                    id="preset-title-input"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Misal: Hujan Sore Sambil Membaca"
                    maxLength={80}
                    className="sketch-input mt-1.5 min-h-[44px] w-full px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[var(--ink-primary)]">
                    <input
                      type="checkbox"
                      checked={isPublic}
                      onChange={(e) => setIsPublic(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent-primary)]"
                    />
                    <span>Boleh dibagikan lewat tautan publik</span>
                  </label>

                  <button
                    type="submit"
                    disabled={saving}
                    className="sketch-stamp inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-sm font-bold"
                  >
                    {saving ? "Menyimpan..." : "Simpan Racikan"}
                  </button>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[var(--danger-ink)]"
                  >
                    {formError}
                  </p>
                )}
                {formSuccess && (
                  <p
                    role="status"
                    className="text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    {formSuccess}
                  </p>
                )}
              </form>

              {/* Saved Presets List with Loading, Error, and Empty States (R-27) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl text-[var(--ink-primary)]">
                    Daftar Racikan Tersimpan
                  </h3>
                  <span className="font-mono text-xs text-[var(--ink-secondary)]">
                    Penyimpanan:{" "}
                    {storageMode === "supabase" ? "Supabase Cloud" : "Server Lokal"}
                  </span>
                </div>

                {loading ? (
                  <div
                    role="status"
                    className="sketch-note p-5 text-center text-sm text-[var(--ink-secondary)]"
                  >
                    Memuat daftar racikan dari server...
                  </div>
                ) : fetchError ? (
                  <div
                    role="alert"
                    className="sketch-note flex flex-col items-start gap-2.5 p-4"
                  >
                    <p className="text-sm font-semibold text-[var(--danger-ink)]">
                      {fetchError}
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadPresets()}
                      className="sketch-btn inline-flex min-h-[44px] items-center bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
                    >
                      Coba Muat Ulang
                    </button>
                  </div>
                ) : presets.length === 0 ? (
                  <div className="sketch-note p-5 text-center">
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      Belum ada racikan tersimpan.
                    </p>
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      Atur slider suara favoritmu lalu isi formulir Simpan
                      Racikan di atas agar bisa dibuka kembali kapan saja.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {presets.map((preset) => {
                      const activeSummary = TRACK_DEFINITIONS.filter(
                        (t) => (preset.audio_mix[t.id] ?? 0) > 0
                      )
                        .map(
                          (t) =>
                            `${t.label} ${Math.round(
                              (preset.audio_mix[t.id] ?? 0) * 100
                            )}%`
                        )
                        .join(", ");

                      const presetUrl = `${origin}/?preset=${encodeURIComponent(
                        preset.share_code
                      )}`;

                      return (
                        <li
                          key={preset.id}
                          className="sketch-note flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[var(--ink-primary)]">
                              {preset.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                              Waktu: {TIME_LABEL[preset.time_mode] ?? preset.time_mode}
                              {" · "}
                              {activeSummary || "Semua suara senyap"}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onApplyPreset(preset);
                                onClose();
                              }}
                              className="sketch-stamp inline-flex min-h-[44px] items-center px-3.5 py-2 text-xs font-bold"
                            >
                              Terapkan
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onCopyUrl(
                                  presetUrl,
                                  `Tautan "${preset.title}" disalin.`
                                )
                              }
                              aria-label={`Salin tautan preset ${preset.title}`}
                              className="sketch-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
                            >
                              <ShareLinkIcon size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(preset)}
                              aria-label={`Hapus preset ${preset.title}`}
                              className="sketch-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center bg-[var(--bg-canvas)] text-[var(--danger-ink)]"
                            >
                              <TrashIcon size={16} />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="sketch-note p-4">
                <p className="text-sm font-bold text-[var(--ink-primary)]">
                  Status Penyimpanan:{" "}
                  {storageMode === "supabase"
                    ? "Terhubung ke Supabase"
                    : "Mode Lokal Aktif"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {storageMode === "supabase"
                    ? "Preset kamu disimpan langsung di basis data PostgreSQL Supabase."
                    : "Saat ini preset disimpan secara lokal melalui Route Handler Next.js sehingga kamu bisa langsung menyimpan, memuat, dan berbagi tautan tanpa login. Untuk sinkronisasi lintas perangkat via Supabase Auth, tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local serta jalankan skrip supabase/schema.sql."}
                </p>
              </div>

              <form
                onSubmit={handleMagicLinkSubmit}
                className="sketch-note space-y-3 p-4"
              >
                <h3 className="font-display text-xl text-[var(--ink-primary)]">
                  Masuk dengan Magic Link (Supabase Auth)
                </h3>
                <div>
                  <label
                    htmlFor="auth-email-input"
                    className="block text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    Alamat Email
                  </label>
                  <input
                    id="auth-email-input"
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="email@example.com"
                    className="sketch-input mt-1.5 min-h-[44px] w-full px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="sketch-btn inline-flex min-h-[44px] items-center bg-[var(--bg-canvas)] px-4 py-2 text-sm font-bold text-[var(--ink-primary)]"
                >
                  Kirim Tautan Masuk
                </button>
                {authFeedback && (
                  <p
                    role="status"
                    className="text-xs leading-relaxed text-[var(--ink-secondary)]"
                  >
                    {authFeedback}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
