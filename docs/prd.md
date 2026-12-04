# Product Requirements Document (PRD): SuaraKota

**Versi Dokumen:** 1.0  
**Status:** Draft Siap Eksekusi (MVP)  
**Target Platform:** Web (Desktop-first, Responsif untuk Mobile)  
**Tech Stack Utama:** Next.js (App Router), Tailwind CSS, Three.js (React Three Fiber), Web Audio API, Supabase  

---

## 1. Ringkasan Eksekutif & Visi Produk

**SuaraKota** adalah aplikasi web *ambient soundscape* interaktif berbasis diorama 3D minimalis yang dirancang untuk membantu pengguna fokus saat bekerja, belajar, atau bersantai. Berbeda dengan pemutar audio latar konvensional, SuaraKota menghadirkan ruang visual isometrik 3D dari sudut-sudut kota autentik yang hidup dan bereaksi secara *real-time* terhadap racikan suara dan waktu lokal pengguna.

### Tujuan Utama (MVP)
1. Menghadirkan pengalaman fokus yang imersif dengan menggabungkan visual 3D ringan dan *multi-layer audio mixer* langsung di browser.
2. Memungkinkan pengguna menyimpan dan membagikan kombinasi racikan suara (*preset*) melalui tautan singkat.
3. Menyediakan fondasi arsitektur yang siap dikembangkan untuk fitur peta multi-lokasi dan kontribusi audio komunitas.

---

## 2. Target Pengguna & Persona

| Persona | Kebutuhan Utama | Skenario Penggunaan |
| :--- | :--- | :--- |
| **Remote Worker & Developer** | Mengurangi distraksi sekitar tanpa harus memutar musik berlirik yang memecah konsentrasi. | Membuka SuaraKota di tab kedua/monitor tambahan sambil *coding* selama 2–4 jam. |
| **Mahasiswa & Pelajar** | Suasana belajar yang nyaman (seperti di kafe atau saat hujan) untuk menemani sesi belajar malam. | Memilih tema malam, menyalakan suara hujan + *lo-fi* pelan, dan menggunakan timer fokus. |
| **Pecinta Estetika & Audio** | Eksplorasi suasana kota yang autentik dan ingin berbagi racikan *ambient* favorit ke teman. | Meracik volume tiap layer suara, menyimpan preset, lalu membagikan tautan ke media sosial. |

---

## 3. Ruang Lingkup Produk (Scope)

### 3.1. In-Scope (MVP — Fase 1)
* **1 Diorama 3D Interaktif:** Adegan isometrik *low-poly* (misal: *Tepi Sungai / Sudut Kafe Senja*) dengan objek interaktif yang merespons klik/hover.
* **Multi-Layer Audio Mixer (Bento Grid):** 4–6 *track* audio independen (Hujan, Riak Air/Angin, Obrolan Samar, Musik Akustik/Lo-Fi) dengan kontrol volume dan *mute/unmute* berbasis Web Audio API.
* **Tema Adaptif Siang–Malam:** Perubahan pencahayaan 3D (*lighting*, *skybox*, lampu diorama) dan palet UI otomatis mengikuti jam lokal pengguna, dilengkapi tombol *manual override* (Pagi, Senja, Malam).
* **Preset & Shareable URL:** Menyimpan kombinasi volume ke dalam parameter URL (contoh: `?rain=0.8&lofi=0.4&time=night`) serta menyimpan preset ke database untuk pengguna yang login.
* **Focus Timer (Pomodoro Ringan):** Widget timer sederhana di panel *bento* yang terintegrasi dengan audio.

### 3.2. Out-of-Scope (Fase 2 & Selanjutnya)
* Peta interaktif multi-lokasi (berbagai kota di Indonesia/dunia).
* Unggahan *field recording* langsung dari komunitas beserta sistem moderasi dan *voting*.
* Mode *spatial audio* (3D panning mengikuti rotasi kamera) dan integrasi Spotify/YouTube.

---

## 4. User Flows Utama

### Alur 1: Eksplorasi & Fokus Instan (Tanpa Login)
1. Pengguna membuka halaman utama SuaraKota.
2. Sistem mendeteksi jam lokal pengguna dan memuat diorama 3D dengan pencahayaan yang sesuai.
3. Pengguna mengklik tombol **"Mulai Fokus"** (sekaligus mengaktifkan *AudioContext* browser).
4. Pengguna menggeser slider di panel *Bento Mixer* atau mengklik langsung objek di diorama 3D (misal: jendela untuk mengaktifkan suara hujan).
5. Pengguna menyalin tautan preset untuk dibagikan atau disimpan sebagai *bookmark*.

### Alur 2: Menyimpan Preset Favorit (Dengan Login)
1. Pengguna melakukan *Sign In* (Google / Magic Link via Supabase Auth).
2. Pengguna meracik kombinasi suara dan waktu tertentu.
3. Pengguna mengklik **"Simpan Preset"**, memberi nama preset (misal: *"Hujan Deras Sambil Ngoding"*), dan memilih visibilitas (Privat/Publik).
4. Preset tersimpan di database dan muncul di daftar preset pengguna.

---

## 5. Spesifikasi Fitur Fungsional

### 5.1. Diorama 3D Interaktif
* **Kontrol Kamera:** Rotasi terbatas (*orbit controls* dengan batasan sudut agar tidak menembus lantai) dan *zoom* halus.
* **Interaksi Objek (Raycasting):** Mengarahkan kursor ke objek tertentu (lampu, jendela, gelas kopi, air) menampilkan *tooltip* halus; mengklik objek akan menyalakan/mematikan *track* audio terkait.
* **Animasi Ringan:** Partikel hujan (muncul saat volume hujan > 0), riak air, atau cahaya lampu yang berkedip lembut di mode malam.

### 5.2. Multi-Layer Audio Mixer
* Menggunakan **Web Audio API** (`AudioContext`, `GainNode`, `AudioBufferSourceNode`) untuk *seamless looping* tanpa jeda (*gapless*).
* Transisi volume halus menggunakan `linearRampToValueAtTime` agar tidak terdengar bunyi *pop/click* saat slider digeser atau di-*mute*.
* Fitur **Master Volume** dan **Global Mute** (pintasan keyboard: `Space`).

### 5.3. Tema Adaptif Siang–Malam
* **Otomatis:**
  * `05:00 – 15:59`: Mode Pagi/Siang (cahaya hangat terang, langit cerah).
  * `16:00 – 18:29`: Mode Senja (cahaya oranye keemasan, bayangan panjang).
  * `18:30 – 04:59`: Mode Malam (cahaya biru gelap, lampu jalan/kafe menyala).
* **Manual Override:** Pengguna dapat mengunci mode waktu pilihan mereka kapan saja.

---

## 6. Persyaratan Non-Fungsional

* **Performa Visual:** Frame rate stabil di **60 FPS** pada perangkat desktop standar dan minimal **30 FPS** di perangkat mobile. Ukuran aset model 3D (`.glb` terkompresi Draco) maksimal **2 MB**.
* **Performa Audio:** Format audio menggunakan `.ogg` atau `.mp3` (128kbps) yang ringan, dimuat secara *lazy-load* atau *progressive* agar *First Contentful Paint (FCP)* tetap di bawah **1.5 detik**.
* **Aksesibilitas:** Semua kontrol slider dan tombol mendukung navigasi keyboard dan memiliki label `aria-label` yang jelas.
* **Browser Support:** Chrome, Edge, Firefox, dan Safari versi terbaru yang mendukung WebGL 2 dan Web Audio API.

---

## 7. Arsitektur Teknis & Tech Stack

```text
[Client Browser]
 ├── Next.js (App Router, React 19, TypeScript)
 ├── UI Layer: Tailwind CSS + Lucide Icons + Framer Motion
 ├── 3D Engine: Three.js + React Three Fiber (R3F) + Drei
 ├── Audio Engine: Native Web Audio API (Custom React Hook / Zustand Store)
 └── State Management: Zustand (Audio state, Time mode, Camera state)
        │
        ▼ (HTTPS / REST & Auth)
[Backend & Infrastructure]
 ├── Next.js Route Handlers / Server Actions
 ├── Supabase Auth (Google OAuth / Magic Link)
 ├── Supabase PostgreSQL (User profiles, Presets, Scenes)
 └── Supabase Storage / CDN (File audio .mp3/.ogg & model 3D .glb)
```

---

## 8. Desain Skema Database (Supabase PostgreSQL)

### Tabel `scenes`
Menyimpan data diorama 3D yang tersedia (siap untuk ekspansi multi-lokasi).
```sql
create table public.scenes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  model_url text not null,
  thumbnail_url text,
  default_tracks jsonb not null, -- Daftar ID track audio bawaan
  is_active boolean default true,
  created_at timestamptz default now()
);
```

### Tabel `presets`
Menyimpan racikan audio dan mode waktu yang dibuat pengguna.
```sql
create table public.presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete cascade,
  title text not null,
  time_mode text check (time_mode in ('auto', 'day', 'sunset', 'night')) default 'auto',
  audio_mix jsonb not null, -- Contoh: {"rain": 0.7, "river": 0.4, "lofi": 0.3}
  is_public boolean default false,
  share_code text unique not null,
  created_at timestamptz default now()
);
```

### Kebijakan Keamanan (Row Level Security - RLS)
* `scenes`: Dapat dibaca oleh semua orang (`SELECT` publik).
* `presets`: Dapat dibaca jika `is_public = true` atau `auth.uid() = user_id`. Hanya pemilik (`auth.uid() = user_id`) yang dapat melakukan `INSERT`, `UPDATE`, dan `DELETE`.

---

## 9. API Endpoints / Server Actions

| Endpoint / Action | Metode | Deskripsi |
| :--- | :--- | :--- |
| `/api/scenes` | `GET` | Mengambil daftar diorama aktif beserta metadata *track* audio. |
| `/api/presets` | `GET` | Mengambil daftar preset milik pengguna yang sedang login atau preset publik populer. |
| `/api/presets` | `POST` | Menyimpan preset baru dan menghasilkan `share_code` unik. |
| `/api/presets/[share_code]` | `GET` | Mengambil konfigurasi preset berdasarkan kode berbagi untuk dimuat langsung ke mixer. |
| `/api/presets/[id]` | `DELETE` | Menghapus preset milik pengguna. |

---

## 10. Metrik Keberhasilan (KPI) & Mitigasi Risiko

### KPI Utama (30 Hari Pertama)
* **Average Session Duration:** Minimal **20 menit** per sesi aktif.
* **Preset Share Rate:** Minimal **15%** pengguna aktif membagikan atau menyimpan tautan preset.
* **Core Web Vitals:** LCP < 2.5 detik, CLS < 0.1.

### Risiko Teknis & Mitigasi
1. **Autoplay Policy Browser:** Browser memblokir audio sebelum ada interaksi pengguna.  
   *Mitigasi:* Tampilkan *overlay* sambutan minimalis dengan satu tombol **"Masuk ke Ruang Fokus"** untuk memicu `audioContext.resume()`.
2. **Beban GPU pada Perangkat Low-End:** WebGL bisa membuat perangkat panas.  
   *Mitigasi:* Sediakan tombol **"Mode Hemat Daya"** yang menurunkan *pixel ratio* (`dpr={1}`) dan mematikan efek bayangan/partikel dinamis.

---

## 11. Roadmap Pengerjaan MVP (Estimasi 2 Minggu)

* **Hari 1–2 (Setup & Audio Engine):** Inisialisasi Next.js + Tailwind + Zustand, integrasi Web Audio API untuk *multi-layer seamless looping*, dan desain UI *Bento Grid Mixer*.
* **Hari 3–5 (Diorama 3D & Tema Adaptif):** Integrasi React Three Fiber, pembuatan/impor 1 model *low-poly* diorama, implementasi *lighting* dinamis (Pagi/Senja/Malam), dan *raycasting* klik objek.
* **Hari 6–8 (Integrasi Supabase & Preset):** Setup tabel PostgreSQL, Supabase Auth, fitur simpan/muat preset, serta *shareable URL*.
* **Hari 9–10 (Polish & Optimasi):** Penambahan *Focus Timer*, kompresi aset 3D (Draco) & audio, pengujian responsivitas mobile, dan *deployment* ke Vercel.