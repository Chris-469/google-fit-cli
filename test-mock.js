#!/usr/bin/env node
/**
 * Test script - Shows mock health data without auth
 */

import chalk from 'chalk';
import {
  getSleep,
  getActivity,
  getHeartRate,
  getSummary,
  formatSleepData,
  formatActivityData,
  formatHeartRateData,
  formatSummary
} from './api/google-fit.js';

console.log(chalk.bold.blue('\n🧪 Google Fit Mock Data Test\n'));

async function test() {
  try {
    // Test sleep data
    console.log(chalk.bold('📊 SLEEP DATA (Last 7 Days)'));
    const sleep = await getSleep(7);
    console.log(formatSleepData(sleep));
    
    // Test activity data
    console.log(chalk.bold('\n🏃 ACTIVITY DATA (Last 7 Days)'));
    const activity = await getActivity(7);
    console.log(formatActivityData(activity));
    
    // Test heart rate data
    console.log(chalk.bold('\n❤️ HEART RATE DATA (Last 7 Days)'));
    const hr = await getHeartRate(7);
    console.log(formatHeartRateData(hr));
    
    // Test summary
    console.log(chalk.bold('\n📈 FULL SUMMARY (Last 7 Days)'));
    const summary = await getSummary(7);
    console.log(formatSummary(summary));
    
    console.log(chalk.green('\n✅ All mock data tests passed!\n'));
  } catch (error) {
    console.error(chalk.red('❌ Error:'), error.message);
    process.exit(1);
  }
}

test();
