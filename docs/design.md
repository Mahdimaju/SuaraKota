# Design System: SuaraKota — Hand-Drawn & Tactile UI

**Versi:** 1.0  
**Gaya Visual:** Hand-Drawn / Sketchbook Tactile (*Ink-on-Paper* berpadu dengan Diorama 3D *Low-Poly*)  
**Prinsip Anti-Slop:** Tidak ada gradien ungu-biru neon, tidak ada *glassmorphism* buram yang berlebihan, tidak ada *drop-shadow* halus generik, dan tidak ada sudut serba bulat yang kaku. Semua elemen terasa seperti catatan sketsa tangan di atas kertas bertekstur yang hidup.

---

## 1. Filosofi Desain & Arah Estetika

**SuaraKota** memadukan dua dunia: **ruang diorama 3D isometrik** di tengah layar dan **antarmuka bergaya buku sketsa (*sketchbook*)** di sekelilingnya. 

* **Imperfeksi yang Disengaja:** Garis tepi (*border*) tidak lurus sempurna. Gunakan variasi `border-radius` asimetris atau SVG *wobbly stroke* agar terasa digambar dengan pena tinta.
* **Bayangan Tinta Padat (*Hard Ink Shadow*):** Alih-alih *blur shadow* (`shadow-lg`), gunakan bayangan solid bergeser (`3px 3px 0px`) atau pola arsir (*cross-hatching*) untuk memberi kedalaman fisik seperti potongan kertas (*paper cutout*).
* **Kontras Hangat:** Hindari warna hitam murni (`#000000`) dan putih murni (`#FFFFFF`). Gunakan warna tinta arang (*charcoal ink*) dan kertas krim (*warm paper*) agar mata tidak cepat lelah saat sesi fokus berjam-jam.

---

## 2. Sistem Warna Adaptif (Siang, Senja, Malam)

Palet warna berubah otomatis mengikuti jam lokal pengguna (atau *manual override*), menjaga harmoni antara pencahayaan diorama 3D dan panel UI.

### A. Mode Pagi / Siang (*Sketchbook Paper*)
Nuansa kertas gambar hangat dengan tinta hitam arang dan aksen stabilo lembut.

| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F3E9` | Latar belakang utama & permukaan kertas |
| `--bg-surface` | `#FFFDF7` | Kartu *Bento Mixer* & modal |
| `--ink-primary` | `#23211E` | Teks utama, garis tepi (*stroke*), ikon |
| `--ink-secondary` | `#635E56` | Label sekunder, teks bantu, *placeholder* |
| `--accent-primary` | `#D96B43` | Aksen aktif (terakota / tinta merah bata) |
| `--accent-highlight` | `#F2C94C` | Efek stabilo (*highlighter*) untuk status aktif |
| `--shadow-ink` | `#23211E` | Bayangan solid bergeser (*hard shadow*) |

### B. Mode Senja (*Warm Kraft & Sepia*)
Nuansa kertas cokelat muda yang hangat seperti catatan sore di kedai kopi.

| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#EFE2D0` | Latar belakang utama |
| `--bg-surface` | `#F9EFE1` | Kartu *Bento Mixer* |
| `--ink-primary` | `#2C1E18` | Teks utama & garis tepi |
| `--ink-secondary` | `#7A5C4D` | Label sekunder |
| `--accent-primary` | `#C85A32` | Aksen aktif (jingga senja) |
| `--accent-highlight` | `#E8A85A` | Efek stabilo hangat |
| `--shadow-ink` | `#2C1E18` | Bayangan solid |

### C. Mode Malam (*Chalkboard & Blueprint*)
Bukan *dark mode* abu-abu gelap biasa, melainkan nuansa kertas karbon/papan tulis gelap dengan tinta kapur hangat.

| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#1C1E21` | Latar belakang utama |
| `--bg-surface` | `#25282C` | Kartu *Bento Mixer* |
| `--ink-primary` | `#EBE6DC` | Teks utama & garis tepi (putih kapur hangat) |
| `--ink-secondary` | `#9A948A` | Label sekunder |
| `--accent-primary` | `#E89D58` | Aksen aktif (cahaya lampu jalan hangat) |
| `--accent-highlight` | `#4A5D4E` | Efek stabilo gelap (hijau lumut) |
| `--shadow-ink` | `#101113` | Bayangan solid |

---

## 3. Tipografi

Menggabungkan font tulisan tangan yang tetap sangat mudah dibaca (*legible*) untuk judul, dengan font *monospace* berkarakter mesin tik untuk angka dan kontrol audio.

* **Heading / Display:** `Patrick Hand` atau `Architects Daughter` (Google Fonts) — Memberi kesan judul catatan tangan yang ramah dan organik.
* **Body / UI Labels:** `Plus Jakarta Sans` atau `Nunito` (bobot 500–700) — Menjaga keterbacaan tinggi pada ukuran kecil tanpa terlihat kaku.
* **Numbers / Timer / Audio Values:** `Space Mono` atau `JetBrains Mono` — Cocok untuk angka persentase volume (`75%`), waktu Pomodoro (`25:00`), dan koordinat.

### Skala Tipografi
* **H1 (Brand / Scene Title):** `28px` – `32px`, `line-height: 1.15`, `letter-spacing: -0.01em`
* **H2 (Panel Header):** `20px`, `line-height: 1.2`
* **Body / Track Label:** `14px` – `15px`, `font-weight: 600`
* **Micro / Metadata:** `12px`, `font-family: Mono`

---

## 4. Tekstur, Garis, & Teknik CSS Hand-Drawn

Agar tampilan *hand-drawn* tetap ringan (60 FPS) dan tidak membebani WebGL 3D, gunakan teknik CSS murni dan SVG ringan berikut:

### 4.1. Organic Wobbly Border-Radius
Gunakan variasi 8-nilai `border-radius` untuk meniru kotak yang digambar dengan tangan:
```css
.sketch-box {
  border: 2px solid var(--ink-primary);
  border-radius: 255px 15px 225px 15px / 15px 225px 15px 255px;
  box-shadow: 3px 3px 0px var(--shadow-ink);
  background-color: var(--bg-surface);
  transition: transform 150ms ease, box-shadow 150ms ease;
}

.sketch-box-alt {
  border: 2px solid var(--ink-primary);
  border-radius: 15px 225px 15px 255px / 255px 15px 225px 15px;
  box-shadow: 3px 3px 0px var(--shadow-ink);
}
```

### 4.2. Paper Grain Overlay
Tambahkan tekstur kertas halus menggunakan SVG `feTurbulence` dengan opasitas sangat rendah (`3%–4%`) dan `pointer-events: none` di lapisan paling atas agar seluruh UI terasa menyatu di atas kertas.

### 4.3. Efek Hover & Press Taktil
Saat tombol atau kartu ditekan, elemen "turun" mendekati bayangannya, persis seperti menekan stiker atau tombol fisik:
```css
.sketch-btn:hover {
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0px var(--shadow-ink);
}

.sketch-btn:active {
  transform: translate(2px, 2px);
  box-shadow: 1px 1px 0px var(--shadow-ink);
}
```

---

## 5. Tata Letak (Spatial Layout & Bento Grid)

Diorama 3D adalah bintang utama (*hero canvas*). UI *hand-drawn* mengambang secara harmonis di tepi layar tanpa menutupi titik fokus diorama.

* **Desktop (`>= 1024px`):**
  * **Full-Viewport 3D Canvas (`100vw x 100vh`):** Diorama berada di tengah dengan ruang bernapas yang luas.
  * **Top-Left Floating Pill:** Logo *SuaraKota* (dengan garis bawah coretan pena) + nama lokasi diorama aktif.
  * **Top-Right Utility Bar:** Pemilih Mode Waktu (Pagi / Senja / Malam / Auto) + tombol *Mode Hemat Daya* + tombol *Simpan/Bagikan Preset*.
  * **Bottom / Right Collapsible Bento Mixer:** Panel kartu *sketchbook* yang bisa diperluas atau diciutkan (*minimize*) agar pengguna bisa menikmati tampilan 3D penuh (*Zen Mode*).
* **Mobile (`< 768px`):**
  * **Top 55%:** Kanvas diorama 3D interaktif.
  * **Bottom 45%:** *Bottom Sheet* bergaya sobekan kertas (*torn-paper edge*) berisi *Bento Audio Mixer* dan *Focus Timer* yang dapat digeser naik-turun.

---

## 6. Spesifikasi Komponen Inti

### 6.1. Hand-Drawn Audio Slider (Bento Card)
Setiap *track* audio (Hujan, Riak Air, Obrolan Kafe, Lo-Fi) direpresentasikan sebagai kartu kecil:
* **Ikon:** Ikon bergaya *line-art* (stroke `2px`, `stroke-linecap="round"`, `stroke-linejoin="round"`).
* **Track Slider:** Garis horizontal sedikit bergelombang (SVG) dengan *thumb* berbentuk lingkaran tinta padat yang sedikit tidak simetris.
* **Status Aktif:** Ketika volume `> 0`, latar belakang judul *track* mendapat sapuan warna `--accent-highlight` (seperti digaris stabilo).

### 6.2. Focus Timer (Pomodoro Widget)
* Berbentuk seperti *sticky note* yang sedikit miring (`rotate: -1deg`) di sudut panel *bento*.
* Menampilkan waktu dalam font `Space Mono` besar, dengan tombol **Mulai / Jeda** bergaya stempel tinta.

### 6.3. Interactive 3D Object Tooltip
* Saat kursor diarahkan ke objek 3D (misal: jendela hujan atau lampu jalan), muncul *speech bubble* bergaya komik/sketsa dengan panah kecil menunjuk objek tersebut.
* Contoh teks: *"Klik untuk menyalakan Hujan (0%)"*.

### 6.4. Welcome Overlay (Autoplay Gate)
* Kartu sketsa di tengah layar dengan ilustrasi mini dan satu tombol besar **"Masuk ke Ruang Fokus"**.
* Begitu diklik, kartu meluncur keluar dengan transisi cepat dan *AudioContext* langsung aktif.

---

## 7. Mikro-Interaksi & Motion Guidelines

* **Prinsip Gerakan:** *Snappy & Organic* (cepat, sedikit memantul, seperti membalik halaman buku).
* **Durasi:** `150ms–250ms` untuk interaksi tombol dan *hover*; `400ms` dengan kurva `cubic-bezier(0.34, 1.56, 0.64, 1)` untuk membuka/menutup panel *bento*.
* **Reduced Motion:** Wajib mematikan animasi goyang (*wiggle*) dan transisi berlebihan jika `prefers-reduced-motion: reduce` aktif di sistem pengguna.

---

## 8. Aksesibilitas & Anti-Slop Checklist

Sebelum komponen dianggap selesai (*Definition of Done*), pastikan:
1. **Kontras Teks:** Rasio kontras antara `--ink-primary` dan `--bg-surface` minimal **7:1 (WCAG AAA)** di ketiga mode waktu (Pagi, Senja, Malam).
2. **Focus Ring:** Saat navigasi via keyboard (`Tab`), tampilkan garis putus-putus (*dashed ink outline* `2px dashed var(--accent-primary)` dengan `outline-offset: 3px`).
3. **Konsistensi Stroke:** Semua ikon, *border* kartu, dan garis pemisah menggunakan ketebalan garis yang konsisten (`2px`).
4. **Zero Visual Clutter:** Maksimal 1 aksen warna dominan per mode waktu agar perhatian pengguna tetap tertuju pada diorama 3D dan sesi fokus mereka.