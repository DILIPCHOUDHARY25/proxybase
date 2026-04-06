import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const PROXY_SELLER_BASE = 'https://proxy-seller.com/personal/api/v1';

async function testApi() {
  const apiKey = process.env.PROXY_SELLER_API_KEY;
  if (!apiKey) {
    console.error('No PROXY_SELLER_API_KEY found in .env');
    return;
  }

  const url = `${PROXY_SELLER_BASE}/${apiKey}/proxy/list/ipv4`;
  console.log(`Testing URL: ${url}`);

  try {
    const response = await axios.get(url, { timeout: 15000 });
    console.log('Status:', response.status);
    console.log('Data structure:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Error Data:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

testApi();
