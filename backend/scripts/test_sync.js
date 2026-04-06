import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

// Now import the service after env is loaded
const { syncProxies } = await import('../src/services/proxySellerService.js');

async function testSync() {
  try {
    console.log('Starting sync test...');
    const result = await syncProxies();
    console.log('Sync successful! Total proxies:', result.length);
    if (result.length > 0) {
      console.log('Sample proxy:', JSON.stringify(result[0], null, 2));
    }
  } catch (error) {
    console.error('Sync failed:', error.message);
    console.error(error.stack);
  }
}

testSync();
