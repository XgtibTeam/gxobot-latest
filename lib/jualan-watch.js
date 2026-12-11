/**
 * Watcher pesanan baru — polling (andal, tanpa dependency ekstra).
 * Interval dari config.supabase.pollIntervalMs
 */
import config from '../config.js';
import { getNewOrders } from './supabase.js';
import chalk from 'chalk';

let lastCheck = new Date(Date.now() - 60000).toISOString();
let pollingTimer = null;

function ownerJids() {
  return (config.owner || []).map((n) => n.replace(/\D/g, '') + '@s.whatsapp.net');
}

export async function notifyOwnerNewOrder(sock, order) {
  const owners = ownerJids();
  const text =
    `🛒 *PESANAN BARU*\n\n` +
    `Kode: *${order.order_code || order.id}*\n` +
    `Produk: ${order.product_name || '-'}\n` +
    `Qty: ${order.qty || 1}\n` +
    `Total: Rp${Number(order.total || 0).toLocaleString('id-ID')}\n` +
    `Pelanggan: ${order.customer_name || '-'} (${order.customer_phone || '-'})\n` +
    `Catatan: ${order.notes || '-'}\n` +
    `Status: ${order.status}\n\n` +
    `Balas:\n` +
    `.proses ${order.order_code || order.id}\n` +
    `.selesai ${order.order_code || order.id}\n` +
    `.tolak ${order.order_code || order.id}`;

  const buttons = [
    { buttonId: `proses_${order.id}`, buttonText: { displayText: '✅ Proses' }, type: 1 },
    { buttonId: `selesai_${order.id}`, buttonText: { displayText: '📦 Selesai' }, type: 1 },
    { buttonId: `tolak_${order.id}`, buttonText: { displayText: '❌ Tolak' }, type: 1 },
  ];

  for (const ojid of owners) {
    try {
      await sock.sendMessage(ojid, {
        text,
        footer: config.botName || 'Vorie',
        buttons,
        headerType: 1,
      });
    } catch {
      await sock.sendMessage(ojid, { text }).catch(() => {});
    }
  }
}

export async function notifyCustomerStatus(sock, order) {
  if (!order.customer_phone) return;
  const jid = String(order.customer_phone).replace(/\D/g, '') + '@s.whatsapp.net';
  const statusLabel = {
    proses: 'sedang diproses',
    selesai: 'selesai / dikirim',
    tolak: 'ditolak',
  };
  const label = statusLabel[order.status] || order.status;
  const text =
    `📦 *Update Pesanan ${order.order_code || ''}*\n\n` +
    `Produk: ${order.product_name || '-'}\n` +
    `Status: *${label}*\n` +
    (order.status === 'selesai' ? '\nTerima kasih sudah belanja! 🙏' : '') +
    (order.status === 'tolak' ? '\nHubungi admin jika ada pertanyaan.' : '');

  await sock.sendMessage(jid, { text }).catch(() => {});
}

async function pollOnce(sock) {
  try {
    const orders = await getNewOrders(lastCheck);
    if (orders?.length) {
      for (const order of orders) {
        await notifyOwnerNewOrder(sock, order);
        if (order.created_at && order.created_at > lastCheck) {
          lastCheck = order.created_at;
        }
      }
    }
    // geser sedikit ke belakang biar tidak miss
    lastCheck = new Date(Date.now() - 5000).toISOString();
  } catch (e) {
    if (!String(e.message).includes('belum dikonfigurasi')) {
      console.error(chalk.red('[jualan-watch]'), e.message);
    }
  }
}

export function startOrderWatcher(sock, intervalMs) {
  if (pollingTimer) clearInterval(pollingTimer);
  const ms = intervalMs || config.supabase?.pollIntervalMs || 15000;
  console.log(chalk.cyan('[jualan] Order watcher (polling) setiap'), ms / 1000, 'detik');
  pollOnce(sock);
  pollingTimer = setInterval(() => pollOnce(sock), ms);
  return () => {
    if (pollingTimer) clearInterval(pollingTimer);
  };
}
