# Vorie Bot

Bot WhatsApp self-hosting berbasis **Baileys v7** + sistem plugin.  
Brand: **Vorie** — bahasa Indonesia santai.

## Instalasi cepat

```bash
npm install
# edit config.js → owner, ai.token, supabase.url + anonKey
npm start
```

Node.js **≥ 20**. Opsional di server: `ffmpeg`, `yt-dlp`.

## Config penting

| Field | Keterangan |
|-------|------------|
| `owner` | Nomor owner tanpa + |
| `ai.token` | Token VorAI |
| `supabase.url` | Project URL dari Supabase → Settings → API |
| `supabase.anonKey` / `serviceKey` | API key (service_role lebih aman di server) |
| `supabase.tables` | Nama tabel existing kamu |
| `supabase.columns` | **Mapping kolom** — sesuaikan value dengan nama field di tabel kamu |

### Supabase (project sudah ada)

Tidak perlu bikin tabel baru kalau sudah ada. Tinggal:

1. Isi `url` + `anonKey` (atau `serviceKey`)
2. Samakan `tables.orders/products/customers` dengan nama tabel kamu
3. Samakan `columns.*` (kanan = nama kolom di Supabase)

Contoh: kalau kolom telepon di orders kamu namanya `phone` bukan `customer_phone`:

```js
orderPhone: 'phone',
```

Polling pesanan baru otomatis tiap `pollIntervalMs` (default 15 dtk).

## Struktur

```
index.js handler.js config.js
lib/          database, limit, premium, ban, ai, rpg, supabase, jadibot, sticker...
plugins/      main game rpg maker jualan jadibot tools premium owner
session/      auth WA utama
jadibot-sessions/
database/     JSON lokal (users, games, settings)
```

## Perintah cepat

- `.menu` `.premiummenu` `.ping` `.daily` `.profile`
- Game: `.suit` `.slot` `.ojol` `.dungeon` `.werewolf` ...
- Maker: `.sticker` `.aiimage` `.coding` `.tts` `.qr`
- Jualan: `.katalog` `.produk` `.pesanan` `.proses` `.rekap` `.omzet`
- Jadibot: `.jadibot pair 628xxx` `.listbot` `.stopbot`
- Tools: `.vorai` `.cuaca` `.sholat` `.ytmp3` `.tiktok` `.$` (owner)

Hot-reload plugin: `.reload` (owner).

## Lisensi

MIT — Vorie
