#!/usr/bin/env node
import { getAuthenticatedClient } from './auth/oauth.js';
import { google } from 'googleapis';

const auth = await getAuthenticatedClient();
const fitness = google.fitness({ version: 'v1', auth });

console.log('📋 Available Data Sources in Your Google Fit Account:\n');

try {
  const res = await fitness.users.dataSources.list({ userId: 'me' });
  
  if (!res.data.dataSource || res.data.dataSource.length === 0) {
    console.log('No data sources found.');
    process.exit(0);
  }
  
  res.data.dataSource.forEach(ds => {
    console.log(`${ds.dataType.name}`);
    console.log(`  Device: ${ds.device?.model || 'Unknown'}`);
    console.log(`  App: ${ds.application?.packageName || 'Built-in Google Fit'}`);
    console.log();
  });
} catch (err) {
  console.error('Error:', err.message);
  process.exit(1);
}
