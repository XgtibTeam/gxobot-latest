/**
 * Adapter AI ke router VorAI (kompatibel OpenAI).
 * Baca config setiap request biar token/baseUrl selalu fresh dari config.js
 */
import axios from 'axios';
import config from '../config.js';

function getAiConfig() {
  const ai = config.ai || {};
  return {
    baseUrl: (ai.baseUrl || '').replace(/\/$/, ''),
    token: ai.token || '',
    chatPath: ai.chatPath || '/chat/completions',
    imagePath: ai.imagePath || '/images/generations',
    musicPath: ai.musicPath || '/audio/generations',
    model: ai.model || 'gpt-4o-mini',
    maxTokens: ai.maxTokens || 2048,
  };
}

function makeClient() {
  const { baseUrl, token } = getAiConfig();
  if (!token || token === 'ISI_TOKEN_DISINI' || token.includes('ISI_')) {
    throw new Error('config.ai.token belum diisi di config.js');
  }
  if (!baseUrl) {
    throw new Error('config.ai.baseUrl kosong di config.js');
  }
  return axios.create({
    baseURL: baseUrl,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    timeout: 120000,
  });
}

function formatAxiosError(e) {
  const status = e.response?.status;
  const data = e.response?.data;
  const msg =
    data?.error?.message ||
    data?.message ||
    (typeof data === 'string' ? data : null) ||
    e.message;
  if (status === 401 || status === 403) {
    return `Auth gagal (${status}). Cek config.ai.token di config.js — token salah / expired.`;
  }
  if (status === 404) {
    return `Endpoint tidak ketemu (404). Cek config.ai.baseUrl + chatPath/imagePath.`;
  }
  if (status === 429) {
    return `Rate limit AI (429). Coba lagi sebentar.`;
  }
  return status ? `AI error ${status}: ${msg}` : `AI error: ${msg}`;
}

export async function chat(messages, options = {}) {
  const cfg = getAiConfig();
  try {
    const client = makeClient();
    const res = await client.post(cfg.chatPath, {
      model: options.model || cfg.model,
      messages,
      max_tokens: options.maxTokens || cfg.maxTokens,
      temperature: options.temperature ?? 0.7,
    });
    const content =
      res.data?.choices?.[0]?.message?.content ||
      res.data?.choices?.[0]?.text ||
      res.data?.message?.content ||
      res.data?.content ||
      res.data?.result;
    if (content == null) {
      throw new Error(
        'Response chat tidak dikenali. Body: ' +
          JSON.stringify(res.data)?.slice(0, 200)
      );
    }
    return content;
  } catch (e) {
    if (e.response || e.isAxiosError) throw new Error(formatAxiosError(e));
    throw e;
  }
}

export async function generateImage(prompt, options = {}) {
  const cfg = getAiConfig();
  try {
    const client = makeClient();
    const res = await client.post(cfg.imagePath, {
      prompt,
      n: 1,
      size: options.size || '1024x1024',
      ...options,
    });
    const url =
      res.data?.data?.[0]?.url ||
      res.data?.url ||
      res.data?.result?.url ||
      res.data?.image_url;
    if (!url) {
      throw new Error(
        'Response gambar tidak dikenali. Cek imagePath di config.js. Body: ' +
          JSON.stringify(res.data)?.slice(0, 200)
      );
    }
    return { url, raw: res.data };
  } catch (e) {
    if (e.response || e.isAxiosError) throw new Error(formatAxiosError(e));
    throw e;
  }
}

export async function generateMusic(prompt, options = {}) {
  const cfg = getAiConfig();
  try {
    const client = makeClient();
    const res = await client.post(cfg.musicPath, {
      prompt,
      ...options,
    });
    const url =
      res.data?.url ||
      res.data?.audio_url ||
      res.data?.data?.[0]?.url ||
      res.data?.result?.url;
    if (!url) {
      throw new Error(
        'Response musik tidak dikenali. Cek musicPath di config.js. Body: ' +
          JSON.stringify(res.data)?.slice(0, 200)
      );
    }
    return { url, raw: res.data };
  } catch (e) {
    if (e.response || e.isAxiosError) throw new Error(formatAxiosError(e));
    throw e;
  }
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
