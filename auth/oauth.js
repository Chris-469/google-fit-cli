/**
 * OAuth 2.0 authentication handler for Google Fit API
 * Handles authorization URL generation, token exchange, and refresh
 */

import { google } from 'googleapis';
import express from 'express';
import chalk from 'chalk';
import { saveTokens, loadTokens } from '../storage/token-store.js';
import { SCOPES } from '../config/scopes.js';

// Load from environment variables
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI || 'http://localhost:3000/oauth2callback';

/**
 * Create OAuth2 client
 */
function createOAuthClient() {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment');
  }
  
  return new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
}

/**
 * Generate authorization URL
 */
export function getAuthUrl() {
  const oauth2Client = createOAuthClient();
  
  return oauth2Client.generateAuthUrl({
    access_type: 'offline', // Get refresh token
    scope: SCOPES,
    prompt: 'consent' // Force consent screen to ensure refresh token
  });
}

/**
 * Exchange authorization code for tokens
 * Returns tokens object or throws error
 */
export async function exchangeCodeForTokens(code) {
  const oauth2Client = createOAuthClient();
  
  console.log(chalk.blue('🔄 Exchanging authorization code for tokens...'));
  console.log(chalk.dim(`    Code: ${code.substring(0, 20)}...`));
  
  try {
    const { tokens } = await oauth2Client.getToken(code);
    console.log(chalk.green('✓ Successfully obtained tokens'));
    console.log(chalk.dim(`    Access token: ${maskToken(tokens.access_token)}`));
    console.log(chalk.dim(`    Refresh token: ${tokens.refresh_token ? maskToken(tokens.refresh_token) : 'N/A'}`));
    
    return tokens;
  } catch (error) {
    console.error(chalk.red('✗ Token exchange failed'));
    throw new Error(`Failed to exchange code for tokens: ${error.message}`);
  }
}

/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken() {
  const tokens = loadTokens();
  
  if (!tokens || !tokens.refresh_token) {
    throw new Error('No refresh token available. Re-authenticate.');
  }
  
  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials(tokens);
  
  console.log(chalk.blue('🔄 Refreshing access token...'));
  
  try {
    const { credentials } = await oauth2Client.refreshAccessToken();
    console.log(chalk.green('✓ Successfully refreshed token'));
    console.log(chalk.dim(`    New access token: ${maskToken(credentials.access_token)}`));
    
    // Merge with existing tokens to preserve refresh_token
    const newTokens = {
      ...tokens,
      ...credentials
    };
    
    return newTokens;
  } catch (error) {
    console.error(chalk.red('✗ Token refresh failed'));
    throw new Error(`Failed to refresh access token: ${error.message}`);
  }
}

/**
 * Get authenticated OAuth2 client
 * Automatically refreshes if token is expired
 */
export async function getAuthenticatedClient() {
  let tokens = loadTokens();
  
  if (!tokens) {
    throw new Error('No tokens found. Run authentication first: node cli.js auth');
  }
  
  // Check if token needs refresh
  const now = Date.now();
  const expiresIn = tokens.expiry_date - now;
  
  if (expiresIn < 5 * 60 * 1000) { // Refresh if < 5 minutes left
    console.log(chalk.yellow('🔄 Refreshing access token...'));
    tokens = await refreshAccessToken();
    saveTokens(tokens);
  }
  
  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials(tokens);
  
  return oauth2Client;
}

/**
 * Start local OAuth callback server
 * Returns promise that resolves with authorization code
 */
export function startOAuthServer() {
  return new Promise((resolve, reject) => {
    const app = express();
    let server;
    
    app.get('/oauth2callback', (req, res) => {
      const code = req.query.code;
      const error = req.query.error;
      
      if (error) {
        res.send(`
          <html>
            <body style="font-family: sans-serif; padding: 2rem;">
              <h1 style="color: red;">❌ Authentication Failed</h1>
              <p>Error: ${error}</p>
              <p>You can close this window.</p>
            </body>
          </html>
        `);
        server.close();
        reject(new Error(`OAuth error: ${error}`));
        return;
      }
      
      if (!code) {
        res.send(`
          <html>
            <body style="font-family: sans-serif; padding: 2rem;">
              <h1 style="color: red;">❌ No Authorization Code</h1>
              <p>You can close this window.</p>
            </body>
          </html>
        `);
        server.close();
        reject(new Error('No authorization code received'));
        return;
      }
      
      res.send(`
        <html>
          <body style="font-family: sans-serif; padding: 2rem;">
            <h1 style="color: green;">✅ Authentication Successful!</h1>
            <p>You can close this window and return to the terminal.</p>
          </body>
        </html>
      `);
      
      server.close();
      resolve(code);
    });
    
    const port = 3000;
    server = app.listen(port, () => {
      console.log(chalk.green(`✓ OAuth callback server listening on port ${port}`));
    });
    
    // Timeout after 5 minutes
    setTimeout(() => {
      server.close();
      reject(new Error('OAuth flow timed out after 5 minutes'));
    }, 5 * 60 * 1000);
  });
}

/**
 * Mask sensitive token data for logging
 */
export function maskToken(token) {
  if (!token || token.length < 10) return '***';
  return token.substring(0, 8) + '...' + token.substring(token.length - 4);
}
