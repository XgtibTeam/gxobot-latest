/**
 * Client Supabase REST + mapping kolom dari config.
 *
 * Project kamu SUDAH ADA — tinggal isi:
 *   config.supabase.url
 *   config.supabase.anonKey  (atau serviceKey)
 * lalu sesuaikan `tables` + `columns` biar cocok dengan schema existing.
 *
 * Tidak perlu bikin tabel baru kalau sudah ada; cukup mapping nama kolom.
 */
import axios from 'axios';
import config from '../config.js';

const cfg = config.supabase || {};
const C = cfg.columns || {};
const T = {
  orders: cfg.tables?.orders || 'orders',
  products: cfg.tables?.products || 'products',
  customers: cfg.tables?.customers || 'customers',
};
const ST = cfg.statusValues || {
  baru: 'baru',
  proses: 'proses',
  selesai: 'selesai',
  tolak: 'tolak',
};

function apiKey() {
  return cfg.serviceKey || cfg.anonKey;
}

function client() {
  if (!cfg.url || String(cfg.url).includes('xxxx') || !apiKey() || String(apiKey()).includes('ISI_')) {
    throw new Error('Supabase belum dikonfigurasi. Isi url & anonKey (atau serviceKey) di config.js');
  }
  return axios.create({
    baseURL: `${cfg.url.replace(/\/$/, '')}/rest/v1`,
    headers: {
      apikey: apiKey(),
      Authorization: `Bearer ${apiKey()}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    timeout: 20000,
  });
}

/** Ambil nama kolom fisik dari mapping */
function col(key, fallback) {
  return C[key] || fallback || key;
}

/** Map row Supabase → bentuk internal bot */
function mapOrder(row) {
  if (!row) return null;
  return {
    id: row[col('orderId', 'id')],
    order_code: row[col('orderCode', 'order_code')],
    customer_phone: row[col('orderPhone', 'customer_phone')],
    customer_name: row[col('orderCustomerName', 'customer_name')],
    product_id: row[col('orderProductId', 'product_id')],
    product_name: row[col('orderProductName', 'product_name')],
    qty: row[col('orderQty', 'qty')],
    total: row[col('orderTotal', 'total')],
    status: row[col('orderStatus', 'status')],
    notes: row[col('orderNotes', 'notes')],
    created_at: row[col('orderCreated', 'created_at')],
    updated_at: row[col('orderUpdated', 'updated_at')],
    _raw: row,
  };
}

function mapProduct(row) {
  if (!row) return null;
  return {
    id: row[col('productId', 'id')],
    name: row[col('productName', 'name')],
    price: row[col('productPrice', 'price')],
    stock: row[col('productStock', 'stock')],
    description: row[col('productDesc', 'description')],
    image_url: row[col('productImage', 'image_url')],
    active: row[col('productActive', 'active')],
    _raw: row,
  };
}

function mapCustomer(row) {
  if (!row) return null;
  return {
    id: row[col('customerId', 'id')],
    phone: row[col('customerPhone', 'phone')],
    name: row[col('customerName', 'name')],
    notes: row[col('customerNotes', 'notes')],
    _raw: row,
  };
}

/** Unmap: internal → kolom fisik untuk insert/update */
function unmapProduct(data) {
  const out = {};
  if (data.id !== undefined) out[col('productId', 'id')] = data.id;
  if (data.name !== undefined) out[col('productName', 'name')] = data.name;
  if (data.price !== undefined) out[col('productPrice', 'price')] = data.price;
  if (data.stock !== undefined) out[col('productStock', 'stock')] = data.stock;
  if (data.description !== undefined) out[col('productDesc', 'description')] = data.description;
  if (data.image_url !== undefined) out[col('productImage', 'image_url')] = data.image_url;
  if (data.active !== undefined) out[col('productActive', 'active')] = data.active;
  return out;
}

function unmapOrder(data) {
  const out = {};
  if (data.order_code !== undefined) out[col('orderCode', 'order_code')] = data.order_code;
  if (data.customer_phone !== undefined) out[col('orderPhone', 'customer_phone')] = data.customer_phone;
  if (data.customer_name !== undefined) out[col('orderCustomerName', 'customer_name')] = data.customer_name;
  if (data.product_id !== undefined) out[col('orderProductId', 'product_id')] = data.product_id;
  if (data.product_name !== undefined) out[col('orderProductName', 'product_name')] = data.product_name;
  if (data.qty !== undefined) out[col('orderQty', 'qty')] = data.qty;
  if (data.total !== undefined) out[col('orderTotal', 'total')] = data.total;
  if (data.status !== undefined) out[col('orderStatus', 'status')] = data.status;
  if (data.notes !== undefined) out[col('orderNotes', 'notes')] = data.notes;
  if (data.updated_at !== undefined) out[col('orderUpdated', 'updated_at')] = data.updated_at;
  return out;
}

function unmapCustomer(data) {
  const out = {};
  if (data.phone !== undefined) out[col('customerPhone', 'phone')] = data.phone;
  if (data.name !== undefined) out[col('customerName', 'name')] = data.name;
  if (data.notes !== undefined) out[col('customerNotes', 'notes')] = data.notes;
  return out;
}

// ---------- REST primitives ----------
export async function sbSelect(table, query = '') {
  const res = await client().get(`/${table}${query}`);
  return res.data;
}

export async function sbInsert(table, row) {
  const res = await client().post(`/${table}`, row);
  return Array.isArray(res.data) ? res.data[0] : res.data;
}

export async function sbUpdate(table, matchQuery, data) {
  const res = await client().patch(`/${table}${matchQuery}`, data);
  return Array.isArray(res.data) ? res.data[0] : res.data;
}

export async function sbDelete(table, matchQuery) {
  const res = await client().delete(`/${table}${matchQuery}`);
  return res.data;
}

// ---------- PRODUCTS ----------
export async function listProducts(activeOnly = true) {
  const activeCol = col('productActive', 'active');
  const nameCol = col('productName', 'name');
  const q = activeOnly
    ? `?${activeCol}=eq.true&order=${nameCol}.asc`
    : `?order=${nameCol}.asc`;
  const rows = await sbSelect(T.products, q);
  return (rows || []).map(mapProduct);
}

export async function getProduct(id) {
  const idCol = col('productId', 'id');
  const rows = await sbSelect(T.products, `?${idCol}=eq.${id}&limit=1`);
  return mapProduct(rows?.[0]);
}

export async function getProductByName(name) {
  const nameCol = col('productName', 'name');
  const rows = await sbSelect(
    T.products,
    `?${nameCol}=ilike.*${encodeURIComponent(name)}*&limit=5`
  );
  return (rows || []).map(mapProduct);
}

export async function upsertProduct(data) {
  if (data.id) {
    const idCol = col('productId', 'id');
    const row = await sbUpdate(T.products, `?${idCol}=eq.${data.id}`, unmapProduct(data));
    return mapProduct(row);
  }
  const row = await sbInsert(T.products, unmapProduct(data));
  return mapProduct(row);
}

export async function setStock(productId, stock) {
  const idCol = col('productId', 'id');
  const stockCol = col('productStock', 'stock');
  const row = await sbUpdate(T.products, `?${idCol}=eq.${productId}`, { [stockCol]: Number(stock) });
  return mapProduct(row);
}

export async function setPrice(productId, price) {
  const idCol = col('productId', 'id');
  const priceCol = col('productPrice', 'price');
  const row = await sbUpdate(T.products, `?${idCol}=eq.${productId}`, { [priceCol]: Number(price) });
  return mapProduct(row);
}

// ---------- ORDERS ----------
export async function listOrders(status = null, limit = 20) {
  const createdCol = col('orderCreated', 'created_at');
  const statusCol = col('orderStatus', 'status');
  let q = `?order=${createdCol}.desc&limit=${limit}`;
  if (status) {
    const sv = ST[status] || status;
    q = `?${statusCol}=eq.${encodeURIComponent(sv)}&order=${createdCol}.desc&limit=${limit}`;
  }
  const rows = await sbSelect(T.orders, q);
  return (rows || []).map(mapOrder);
}

export async function getOrder(idOrCode) {
  const idCol = col('orderId', 'id');
  const codeCol = col('orderCode', 'order_code');
  let rows = await sbSelect(T.orders, `?${idCol}=eq.${idOrCode}&limit=1`);
  if (!rows?.length) {
    rows = await sbSelect(T.orders, `?${codeCol}=eq.${encodeURIComponent(idOrCode)}&limit=1`);
  }
  return mapOrder(rows?.[0]);
}

export async function updateOrderStatus(id, status) {
  const idCol = col('orderId', 'id');
  const statusCol = col('orderStatus', 'status');
  const updatedCol = col('orderUpdated', 'updated_at');
  const sv = ST[status] || status;
  const row = await sbUpdate(T.orders, `?${idCol}=eq.${id}`, {
    [statusCol]: sv,
    [updatedCol]: new Date().toISOString(),
  });
  return mapOrder(row);
}

export async function createOrder(data) {
  const code = data.order_code || `VR${Date.now().toString(36).toUpperCase()}`;
  const payload = unmapOrder({
    ...data,
    order_code: code,
    status: data.status || ST.baru,
  });
  const row = await sbInsert(T.orders, payload);
  return mapOrder(row);
}

/** Pesanan baru sejak timestamp ISO (polling) */
export async function getNewOrders(sinceIso) {
  const statusCol = col('orderStatus', 'status');
  const createdCol = col('orderCreated', 'created_at');
  const rows = await sbSelect(
    T.orders,
    `?${statusCol}=eq.${encodeURIComponent(ST.baru)}&${createdCol}=gte.${sinceIso}&order=${createdCol}.asc`
  );
  return (rows || []).map(mapOrder);
}

// ---------- CUSTOMERS ----------
export async function listCustomers(limit = 50) {
  const phoneCol = col('customerPhone', 'phone');
  // order by phone if created_at may not exist
  const rows = await sbSelect(T.customers, `?order=${phoneCol}.asc&limit=${limit}`);
  return (rows || []).map(mapCustomer);
}

export async function upsertCustomer(phone, name = '', notes = '') {
  const phoneCol = col('customerPhone', 'phone');
  const existing = await sbSelect(T.customers, `?${phoneCol}=eq.${phone}&limit=1`);
  if (existing?.[0]) {
    const row = await sbUpdate(
      T.customers,
      `?${phoneCol}=eq.${phone}`,
      unmapCustomer({ name: name || existing[0][col('customerName', 'name')], notes })
    );
    return mapCustomer(row);
  }
  const row = await sbInsert(T.customers, unmapCustomer({ phone, name, notes }));
  return mapCustomer(row);
}

// ---------- REKAP ----------
export async function rekapHarian(dateStr) {
  const createdCol = col('orderCreated', 'created_at');
  const start = `${dateStr}T00:00:00`;
  const end = `${dateStr}T23:59:59`;
  const rows = await sbSelect(
    T.orders,
    `?${createdCol}=gte.${start}&${createdCol}=lte.${end}&order=${createdCol}.asc`
  );
  const orders = (rows || []).map(mapOrder);
  const selesai = orders.filter((o) => o.status === ST.selesai || o.status === 'selesai');
  const omzet = selesai.reduce((s, o) => s + (Number(o.total) || 0), 0);
  return { orders, selesai, omzet, total: orders.length };
}

export async function omzetTotal() {
  const statusCol = col('orderStatus', 'status');
  const totalCol = col('orderTotal', 'total');
  const rows = await sbSelect(
    T.orders,
    `?${statusCol}=eq.${encodeURIComponent(ST.selesai)}&select=${totalCol}`
  );
  return (rows || []).reduce((s, o) => s + (Number(o[totalCol]) || 0), 0);
}

export { T as TABLE_NAMES, ST as STATUS, C as COLUMNS, mapOrder, mapProduct };
