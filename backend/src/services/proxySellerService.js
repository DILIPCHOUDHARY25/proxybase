import axios from 'axios';
import { encrypt } from '../config/encryption.js';
import supabase from '../config/supabase.js';

const PROXY_SELLER_BASE = 'https://proxy-seller.com/personal/api/v1';

/**
 * Fetch all proxies from proxy-seller.com API and upsert to DB.
 * Tries npm package first, falls back to direct axios call.
 */
export const syncProxies = async () => {
  let proxies = [];
  const apiKey = process.env.PROXY_SELLER_API_KEY;

  try {
    console.log('[proxySellerService] Syncing with direct API fallback...');
    const response = await axios.get(
      `${PROXY_SELLER_BASE}/${apiKey}/proxy/list/ipv4`,
      { timeout: 15000 }
    );
    
    const result = response.data;
    const rawData = result?.data || result;
    
    if (Array.isArray(rawData)) {
      proxies = rawData;
    } else if (rawData && typeof rawData === 'object') {
      if (Array.isArray(rawData.items)) {
        proxies = rawData.items;
      } else if (Array.isArray(rawData.list)) {
        proxies = rawData.list;
      } else {
        // Flatten categories (ipv4, ipv6, etc.)
        proxies = Object.values(rawData).filter(v => Array.isArray(v)).flat();
      }
    }
  } catch (error) {
    console.error('[proxySellerService] API fetch failed:', error.message);
    // Try SDK fallback as last resort
    try {
      const { default: ProxySellerUserApi } = await import('proxy-seller-user-api').catch(() => null);
      if (ProxySellerUserApi) {
        const api = new ProxySellerUserApi({ key: apiKey });
        const sdkResult = await (api.proxyList?.() || api.getProxyList?.() || api.list?.());
        const data = sdkResult?.data || sdkResult?.proxies || sdkResult || [];
        proxies = Array.isArray(data) ? data : (data.items || data.list || []);
      }
    } catch (sdkErr) {
      console.error('[proxySellerService] SDK fallback failed:', sdkErr.message);
    }
  }

  if (!Array.isArray(proxies)) {
    console.error('[proxySellerService] Final proxies state is not an array:', proxies);
    throw new Error('Unexpected proxy list format from proxy-seller API');
  }

  console.log(`[proxySellerService] Syncing ${proxies.length} proxies...`);

  const parseDate = (d) => {
    if (!d) return null;
    const s = String(d);
    const parts = s.split('.');
    if (parts.length === 3) {
      // DD.MM.YYYY -> YYYY-MM-DD
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
    try {
      const date = new Date(s);
      return isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
    } catch { return null; }
  };

  for (const p of proxies) {
    const password = p.password || p.pass || p.login_password || '';
    const passwordEnc = password ? encrypt(password) : '';

    const record = {
      external_id: String(p.id || p.proxy_id || ''),
      ip: p.ip || p.host || p.ip_only || '',
      port: parseInt(p.port_http || p.port || p.port_socks) || 0,
      protocol: (p.protocol || p.type || 'HTTP').toUpperCase(),
      location: p.country || p.location || 'Unknown',
      country_code: p.country_alpha3 || p.country_code || '',
      proxy_username: p.login || p.user || '',
      proxy_password_enc: passwordEnc,
      purchased_on: parseDate(p.date_start),
      due_date: parseDate(p.date_end || p.expires_at),
      price: parseFloat(p.price) || 0
    };

    if (!record.external_id || !record.ip) continue;

    const { error } = await supabase
      .from('proxies')
      .upsert(record, { onConflict: 'external_id' });

    if (error) console.error(`[syncProxies] Error upserting ${record.ip}:`, error.message);
  }

  const { data, error } = await supabase
    .from('proxies')
    .select('*, users(id, name, username)')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data;
};

/**
 * Get all proxies with assigned user info.
 */
export const getAllProxies = async () => {
  const { data, error } = await supabase
    .from('proxies')
    .select('*, users(id, name, username)')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data;
};
