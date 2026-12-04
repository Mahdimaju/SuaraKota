-- Skema Database SuaraKota (Supabase PostgreSQL)
-- Jalankan di Supabase SQL Editor untuk mengaktifkan persistensi cloud.

create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  model_url text not null,
  thumbnail_url text,
  default_tracks jsonb not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete cascade,
  title text not null,
  time_mode text check (time_mode in ('auto', 'day', 'sunset', 'night')) default 'auto',
  audio_mix jsonb not null,
  is_public boolean default false,
  share_code text unique not null,
  created_at timestamptz default now()
);

alter table public.scenes enable row level security;
alter table public.presets enable row level security;

create policy "Scenes dapat dibaca publik"
  on public.scenes for select
  using (is_active = true);

create policy "Presets publik atau milik sendiri dapat dibaca"
  on public.presets for select
  using (is_public = true or auth.uid() = user_id);

create policy "Pengguna dapat menyimpan preset sendiri"
  on public.presets for insert
  with check (auth.uid() = user_id);

create policy "Pengguna dapat mengubah preset sendiri"
  on public.presets for update
  using (auth.uid() = user_id);

create policy "Pengguna dapat menghapus preset sendiri"
  on public.presets for delete
  using (auth.uid() = user_id);

insert into public.scenes (slug, name, description, model_url, default_tracks, is_active)
values (
  'tepi-sungai-kafe',
  'Tepi Sungai & Sudut Kafe',
  'Diorama isometrik sudut kafe kayu di tepi sungai dengan jendela hujan, dermaga, pepohonan, dan lampu jalan hangat.',
  'procedural://tepi-sungai-kafe',
  '["rain", "river", "wind", "cafe", "lofi"]'::jsonb,
  true
)
on conflict (slug) do nothing;
