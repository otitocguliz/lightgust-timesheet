#!/usr/bin/env node

import http from 'http';

const options = {
  hostname: 'localhost',
  port: 8545,
  path: '/',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 2000,
};

const data = JSON.stringify({
  jsonrpc: '2.0',
  method: 'net_version',
  params: [],
  id: 1,
});

const req = http.request(options, (res) => {
  let body = '';

  res.on('data', (chunk) => {
    body += chunk;
  });

  res.on('end', () => {
    try {
      const json = JSON.parse(body);
      if (json.result !== undefined) {
        console.log('✅ Hardhat node is running on localhost:8545');
        process.exit(0);
      } else {
        console.error('❌ Hardhat node not responding');
        process.exit(1);
      }
    } catch (e) {
      console.error('❌ Invalid response from Hardhat node');
      process.exit(1);
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Cannot connect to Hardhat node on localhost:8545');
  process.exit(1);
});

req.on('timeout', () => {
  console.error('❌ Hardhat node timeout');
  req.destroy();
  process.exit(1);
});

req.write(data);
req.end();

