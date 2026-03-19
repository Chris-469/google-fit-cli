#!/usr/bin/env node
/**
 * Google Fit CLI - Standalone health data fetcher
 * Usage:
 *   node cli.js auth                      - Authenticate with Google
 *   node cli.js get-sleep --days 7        - Fetch sleep data
 *   node cli.js get-activity --days 7     - Fetch activity data
 *   node cli.js get-heart-rate --days 7   - Fetch heart rate data
 *   node cli.js summary --days 7          - Fetch all metrics
 */

import dotenv from 'dotenv';
import chalk from 'chalk';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env file from the project directory
dotenv.config({ path: `${__dirname}/.env` });
import {
  getAuthUrl,
  startOAuthServer,
  exchangeCodeForTokens,
  maskToken
} from './auth/oauth.js';
import {
  saveTokens,
  loadTokens,
  hasValidTokens,
  clearTokens,
  getTokenPath
} from './storage/token-store.js';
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
import { parseWorkoutDescription, formatWorkout, estimateCalories } from './api/workout-parser.js';
import { createWorkoutSession } from './api/write-session.js';

/**
 * Parse command line arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  const options = {
    days: 7 // default
  };
  
  // Special handling for add-workout - grab the description from first argument
  if (command === 'add-workout' && args[1]) {
    options.workoutDescription = args[1];
  }
  
  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--days' && args[i + 1]) {
      options.days = parseInt(args[i + 1], 10);
      i++;
    }
  }
  
  return { command, options };
}

/**
 * Display help text
 */
function showHelp() {
  console.log(chalk.bold('\n🏥 Google Fit CLI\n'));
  console.log('Usage:');
  console.log('  node cli.js <command> [options]\n');
  console.log('Commands:');
  console.log('  auth                    - Authenticate with Google Fit');
  console.log('  get-sleep               - Fetch sleep data');
  console.log('  get-activity            - Fetch activity data (steps, calories)');
  console.log('  get-heart-rate          - Fetch heart rate data');
  console.log('  summary                 - Fetch all metrics at once');
  console.log('  add-workout "<desc>"    - Add a workout session');
  console.log('  status                  - Check authentication status');
  console.log('  logout                  - Clear stored tokens\n');
  console.log('Options:');
  console.log('  --days <n>              - Number of days to fetch (default: 7)\n');
  console.log('Examples:');
  console.log('  node cli.js auth');
  console.log('  node cli.js get-sleep --days 14');
  console.log('  node cli.js summary --days 30');
  console.log('  node cli.js add-workout "90 min BJJ, intense"');
  console.log('  node cli.js add-workout "30 min run, 5km"\n');
}

/**
 * Handle authentication flow
 */
async function handleAuth() {
  console.log(chalk.bold('\n🔐 Google Fit Authentication\n'));
  
  // Check if already authenticated
  if (hasValidTokens()) {
    const tokens = loadTokens();
    console.log(chalk.green('✓ Already authenticated'));
    console.log(chalk.dim(`  Token: ${maskToken(tokens.access_token)}`));
    console.log(chalk.dim(`  Stored at: ${getTokenPath()}`));
    console.log('\nTo re-authenticate, run: node cli.js logout\n');
    return;
  }
  
  try {
    // Start callback server
    const serverPromise = startOAuthServer();
    
    // Generate auth URL
    const authUrl = getAuthUrl();
    
    console.log(chalk.yellow('📋 Open this URL in your browser:\n'));
    console.log(chalk.cyan(authUrl));
    console.log('\n' + chalk.dim('Waiting for authorization...'));
    
    // Wait for callback
    const code = await serverPromise;
    
    console.log(chalk.green('\n✓ Authorization code received'));
    console.log(chalk.dim(`  Code: ${code.substring(0, 20)}...`));
    
    // Exchange code for tokens
    console.log(chalk.yellow('\n🔄 Exchanging code for tokens...'));
    const tokens = await exchangeCodeForTokens(code);
    
    // Save tokens
    saveTokens(tokens);
    
    console.log(chalk.bold.green('\n✅ Authentication successful!\n'));
    console.log(chalk.dim(`Access token: ${maskToken(tokens.access_token)}`));
    console.log(chalk.dim(`Refresh token: ${maskToken(tokens.refresh_token)}`));
    console.log(chalk.dim(`Expires: ${new Date(tokens.expiry_date).toLocaleString()}\n`));
    
    console.log(chalk.green('You can now fetch health data:\n'));
    console.log('  node cli.js summary');
    console.log('  node cli.js get-sleep --days 7\n');
    
  } catch (error) {
    console.error(chalk.red(`\n❌ Authentication failed: ${error.message}\n`));
    process.exit(1);
  }
}

/**
 * Handle sleep data fetch
 */
async function handleGetSleep(days) {
  console.log(chalk.bold(`\n💤 Fetching sleep data (last ${days} days)...\n`));
  
  if (!hasValidTokens()) {
    console.error(chalk.red('❌ Not authenticated. Run: node cli.js auth\n'));
    process.exit(1);
  }
  
  try {
    const data = await getSleep(days);
    console.log(formatSleepData(data));
  } catch (error) {
    console.error(chalk.red(`\n❌ Failed: ${error.message}\n`));
    process.exit(1);
  }
}

/**
 * Handle activity data fetch
 */
async function handleGetActivity(days) {
  console.log(chalk.bold(`\n🏃 Fetching activity data (last ${days} days)...\n`));
  
  if (!hasValidTokens()) {
    console.error(chalk.red('❌ Not authenticated. Run: node cli.js auth\n'));
    process.exit(1);
  }
  
  try {
    const data = await getActivity(days);
    console.log(formatActivityData(data));
  } catch (error) {
    console.error(chalk.red(`\n❌ Failed: ${error.message}\n`));
    process.exit(1);
  }
}

/**
 * Handle heart rate data fetch
 */
async function handleGetHeartRate(days) {
  console.log(chalk.bold(`\n❤️  Fetching heart rate data (last ${days} days)...\n`));
  
  if (!hasValidTokens()) {
    console.error(chalk.red('❌ Not authenticated. Run: node cli.js auth\n'));
    process.exit(1);
  }
  
  try {
    const data = await getHeartRate(days);
    console.log(formatHeartRateData(data));
  } catch (error) {
    console.error(chalk.red(`\n❌ Failed: ${error.message}\n`));
    process.exit(1);
  }
}

/**
 * Handle summary fetch (all metrics)
 */
async function handleSummary(days) {
  console.log(chalk.bold(`\n📊 Fetching health summary (last ${days} days)...\n`));
  
  if (!hasValidTokens()) {
    console.error(chalk.red('❌ Not authenticated. Run: node cli.js auth\n'));
    process.exit(1);
  }
  
  try {
    const data = await getSummary(days);
    console.log(formatSummary(data));
  } catch (error) {
    console.error(chalk.red(`\n❌ Failed: ${error.message}\n`));
    process.exit(1);
  }
}

/**
 * Handle status check
 */
async function handleStatus() {
  console.log(chalk.bold('\n📊 Authentication Status\n'));
  
  if (!hasValidTokens()) {
    console.log(chalk.yellow('Status: Not authenticated'));
    console.log(chalk.dim('\nRun: node cli.js auth\n'));
    return;
  }
  
  const tokens = loadTokens();
  const now = Date.now();
  const expiresIn = tokens.expiry_date - now;
  const expiresInMinutes = Math.floor(expiresIn / (60 * 1000));
  
  console.log(chalk.green('Status: Authenticated ✓'));
  console.log(`\nToken path: ${chalk.dim(getTokenPath())}`);
  console.log(`Access token: ${chalk.dim(maskToken(tokens.access_token))}`);
  console.log(`Refresh token: ${chalk.dim(maskToken(tokens.refresh_token))}`);
  
  if (expiresIn > 0) {
    console.log(`Expires in: ${chalk.green(`${expiresInMinutes} minutes`)}`);
  } else {
    console.log(`Expires in: ${chalk.yellow('Expired (will auto-refresh)')}`);
  }
  
  console.log();
}

/**
 * Handle logout
 */
async function handleLogout() {
  console.log(chalk.bold('\n🚪 Logging out...\n'));
  
  if (!hasValidTokens()) {
    console.log(chalk.yellow('Not authenticated. Nothing to clear.\n'));
    return;
  }
  
  clearTokens();
  console.log(chalk.green('✓ Logged out successfully\n'));
}

/**
 * Handle adding a workout
 */
async function handleAddWorkout(description) {
  if (!description) {
    console.error(chalk.red('\n❌ Error: Workout description required\n'));
    console.log('Usage: node cli.js add-workout "<description>"\n');
    console.log('Examples:');
    console.log('  node cli.js add-workout "90 min BJJ, intense"');
    console.log('  node cli.js add-workout "30 min run, 5km"');
    console.log('  node cli.js add-workout "45 min gym session"\n');
    process.exit(1);
  }

  console.log(chalk.bold(`\n🏋️ Adding workout: "${description}"\n`));

  try {
    // Parse the workout description
    const parsed = parseWorkoutDescription(description);
    
    // Estimate calories if not provided
    if (!parsed.calories && parsed.durationMinutes) {
      parsed.calories = estimateCalories(parsed.activityTypeId, parsed.durationMinutes);
      console.log(chalk.dim(`📊 Estimated calories: ${parsed.calories}`));
    }
    
    // Display what we parsed
    console.log(chalk.cyan('\nParsed workout:'));
    console.log(formatWorkout(parsed));
    console.log();
    
    // Create the session in Google Fit
    const result = await createWorkoutSession(parsed);
    
    if (result.success) {
      console.log(chalk.bold.green('\n✅ Workout added successfully!\n'));
      console.log(chalk.dim(`Session ID: ${result.sessionId}`));
      console.log(chalk.dim('View in Google Fit app to confirm.\n'));
    }
    
  } catch (error) {
    console.error(chalk.red(`\n❌ Failed to add workout: ${error.message}\n`));
    process.exit(1);
  }
}

/**
 * Main entry point
 */
async function main() {
  const { command, options } = parseArgs();
  
  if (!command || command === 'help' || command === '--help' || command === '-h') {
    showHelp();
    return;
  }
  
  switch (command) {
    case 'auth':
      await handleAuth();
      break;
      
    case 'get-sleep':
      await handleGetSleep(options.days);
      break;
      
    case 'get-activity':
      await handleGetActivity(options.days);
      break;
      
    case 'get-heart-rate':
      await handleGetHeartRate(options.days);
      break;
      
    case 'summary':
      await handleSummary(options.days);
      break;
      
    case 'status':
      await handleStatus();
      break;
      
    case 'logout':
      await handleLogout();
      break;
      
    case 'add-workout':
      await handleAddWorkout(options.workoutDescription);
      break;
      
    default:
      console.error(chalk.red(`\n❌ Unknown command: ${command}\n`));
      showHelp();
      process.exit(1);
  }
}

// Run CLI
main().catch(error => {
  console.error(chalk.red(`\n💥 Fatal error: ${error.message}\n`));
  if (error.stack) {
    console.error(chalk.dim(error.stack));
  }
  process.exit(1);
});
