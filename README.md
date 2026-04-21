# Dailly - Kişisel Daily Standup

Minimal bir kişisel standup uygulaması. Vite + React + Tailwind CSS + Supabase (Auth, Postgres, Storage).

## Özellikler

- E-posta + şifre ile giriş (Supabase Auth)
- Günlük kayıt: Dün, Bugün, Blocker + görsel ekleri
- Ters kronolojik liste, düzenle/sil
- "Sondan kopyala": önceki kaydın "Bugün"ünü yeni kaydın "Dün"üne taşır
- Günde tek kayıt (upsert; `unique(user_id, entry_date)`)
- Cmd/Ctrl + Enter ile hızlı kaydet
- Mobil uyumlu

## Gereksinimler

- Node.js 18+
- Bir Supabase projesi

## 1) Supabase Kurulumu (dashboard tarafı)

1. **Proje:** [supabase.com/dashboard](https://supabase.com/dashboard) → New project → Name: `daily-standup`.
2. **Auth:** Authentication → Providers → Email açık. Hızlı test için Authentication → Settings → "Confirm email" kapat. Site URL: `http://localhost:5173`.
3. **Tablo + RLS:** SQL Editor'de aşağıdaki bloğu çalıştır.

```sql
create table public.standups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  yesterday text default '',
  today text default '',
  blockers text default '',
  image_paths text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

create index on public.standups (user_id, entry_date desc);

alter table public.standups enable row level security;

create policy "own rows select" on public.standups
  for select using (auth.uid() = user_id);
create policy "own rows insert" on public.standups
  for insert with check (auth.uid() = user_id);
create policy "own rows update" on public.standups
  for update using (auth.uid() = user_id);
create policy "own rows delete" on public.standups
  for delete using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger standups_set_updated_at
before update on public.standups
for each row execute function public.set_updated_at();
```

4. **Storage bucket:** Storage → New bucket → Name: `standup-images` → **Public bucket: ON**.
5. **Storage policy'leri:** SQL Editor'de çalıştır.

```sql
create policy "own upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'standup-images'
              and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own update" on storage.objects
  for update to authenticated
  using (bucket_id = 'standup-images'
         and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'standup-images'
         and (storage.foldername(name))[1] = auth.uid()::text);
```

## 2) Ortam Değişkenleri

`.env.local`:

```
VITE_SUPABASE_URL=https://<proje-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-veya-publishable-key>
```

> Not: Yalnızca **publishable (anon) key** kullan. `service_role` / `secret` key asla frontend'e koyma.

## 3) Test Hesabı

Projeye hazır bir test hesabı eklenmiştir:

| Alan | Değer |
|---|---|
| E-posta | `test@dailly.app` |
| Şifre | `dailly123` |

> Bu hesap yalnızca geliştirme/test amaçlıdır.

## 4) Çalıştırma

```bash
npm install
npm run dev
```

Tarayıcıdan `http://localhost:5173` aç (port müsait değilse Vite bir üst portu dener, terminale bak).

## Proje Yapısı

```
src/
  main.jsx
  App.jsx
  index.css
  lib/supabase.js
  hooks/useAuth.js
  components/
    AuthForm.jsx
    TopBar.jsx
    StandupForm.jsx
    StandupList.jsx
    StandupItem.jsx
    ImageUploader.jsx
```
