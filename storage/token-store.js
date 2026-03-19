/**
 * Secure token storage for OAuth credentials
 * Stores tokens in ~/.google-fit/tokens.json with strict permissions
 */

import fs from 'fs';
import path from 'path';
import os from 'os';
import chalk from 'chalk';

const TOKEN_DIR = path.join(os.homedir(), '.google-fit');
const TOKEN_PATH = path.join(TOKEN_DIR, 'tokens.json');

/**
 * Ensure token directory exists with secure permissions
 */
function ensureTokenDir() {
  if (!fs.existsSync(TOKEN_DIR)) {
    fs.mkdirSync(TOKEN_DIR, { recursive: true, mode: 0o700 });
  }
}

/**
 * Check if file permissions are secure (600 on Unix, skip on Windows)
 */
function validatePermissions() {
  if (process.platform === 'win32') {
    // Windows doesn't use Unix permissions - skip check
    return true;
  }

  if (!fs.existsSync(TOKEN_PATH)) {
    return true; // File doesn't exist yet
  }

  const stats = fs.statSync(TOKEN_PATH);
  const mode = stats.mode & 0o777;
  
  if (mode !== 0o600) {
    console.warn(chalk.yellow(`⚠️  Token file has insecure permissions: ${mode.toString(8)}`));
    console.warn(chalk.yellow(`   Expected: 600 (owner read/write only)`));
    console.warn(chalk.yellow(`   Run: chmod 600 ${TOKEN_PATH}`));
    return false;
  }
  
  return true;
}

/**
 * Save tokens to secure storage
 */
export function saveTokens(tokens) {
  ensureTokenDir();
  
  const data = {
    ...tokens,
    stored_at: new Date().toISOString()
  };
  
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(data, null, 2), { mode: 0o600 });
  console.log(chalk.green(`✓ Tokens saved to ${TOKEN_PATH}`));
}

/**
 * Load tokens from storage
 * Returns null if not found or invalid
 */
export function loadTokens() {
  if (!fs.existsSync(TOKEN_PATH)) {
    return null;
  }
  
  if (!validatePermissions()) {
    console.error(chalk.red('❌ Token file has insecure permissions. Refusing to load.'));
    return null;
  }
  
  try {
    const data = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
    
    // Validate expiry if present
    if (data.expiry_date) {
      const now = Date.now();
      const expiresIn = data.expiry_date - now;
      
      if (expiresIn < 0) {
        console.warn(chalk.yellow('⚠️  Access token expired. Refresh needed.'));
      } else if (expiresIn < 5 * 60 * 1000) {
        console.warn(chalk.yellow(`⚠️  Access token expires in ${Math.floor(expiresIn / 1000)}s`));
      }
    }
    
    return data;
  } catch (err) {
    console.error(chalk.red(`❌ Failed to load tokens: ${err.message}`));
    return null;
  }
}

/**
 * Check if tokens exist and are valid
 */
export function hasValidTokens() {
  const tokens = loadTokens();
  if (!tokens) return false;
  
  // Must have access token or refresh token
  if (!tokens.access_token && !tokens.refresh_token) {
    return false;
  }
  
  return true;
}

/**
 * Clear stored tokens (for logout/reset)
 */
export function clearTokens() {
  if (fs.existsSync(TOKEN_PATH)) {
    fs.unlinkSync(TOKEN_PATH);
    console.log(chalk.green('✓ Tokens cleared'));
  }
}

/**
 * Get token file path (for debugging)
 */
export function getTokenPath() {
  return TOKEN_PATH;
}
