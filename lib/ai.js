/**
 * Adapter AI ke router VorAI (kompatibel OpenAI).
 * Endpoint gambar & musik ditandai // SESUAIKAN.
 */
import axios from 'axios';
import config from '../config.js';

const { baseUrl, token, chatPath, imagePath, musicPath, model, maxTokens } = config.ai;

const client = axios.create({
  baseURL: baseUrl,
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  timeout: 120000,
});

export async function chat(messages, options = {}) {
  const res = await client.post(chatPath, {
    model: options.model || model,
    messages,
    max_tokens: options.maxTokens || maxTokens,
    temperature: options.temperature ?? 0.7,
  });
  return res.data?.choices?.[0]?.message?.content || res.data;
}

export async function generateImage(prompt, options = {}) {
  // SESUAIKAN: body & cara ambil URL/buffer dari response
  const res = await client.post(imagePath, {
    prompt,
    n: 1,
    size: options.size || '1024x1024',
    ...options,
  });
  const url = res.data?.data?.[0]?.url || res.data?.url;
  if (!url) throw new Error('Response gambar tidak dikenali. Cek adapter di lib/ai.js');
  return { url, raw: res.data };
}

export async function generateMusic(prompt, options = {}) {
  // SESUAIKAN
  const res = await client.post(musicPath, {
    prompt,
    ...options,
  });
  const url = res.data?.url || res.data?.audio_url;
  if (!url) throw new Error('Response musik tidak dikenali. Cek adapter di lib/ai.js');
  return { url, raw: res.data };
}

export const VORAI_SYSTEM = `Kamu adalah asisten AI di bot WhatsApp Vorie.
Jawab santai, ramah, dan dalam bahasa Indonesia.
JANGAN mengerjakan permintaan yang seharusnya lewat fitur khusus:
- coding / buat program → arahkan ke .coding
- skripsi / makalah panjang → arahkan ke .skripsi
- buat gambar → arahkan ke .aiimage / .gambar
- buat lagu → arahkan ke .ailagu
- undangan nikah → arahkan ke .undangan
Kalau user minta itu, bilang command yang benar.`;
