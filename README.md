# Google Fit CLI 🏥

Standalone Node.js CLI for fetching health data from Google Fit (sleep, activity, heart rate).

## Features

- ✅ **Standalone CLI** - No daemon required, perfect for cron jobs
- ✅ **OAuth 2.0** - Secure authentication with automatic token refresh
- ✅ **Read-only scopes** - Minimal permissions (no write access)
- ✅ **Secure storage** - Tokens stored with proper file permissions
- ✅ **Mock data mode** - Test structure before hitting real API
- ✅ **Formatted output** - Clean, colorized display of health metrics
- ✅ **Cron-ready** - Exit codes, logging, error handling

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up Google Cloud credentials:**
   - Follow [SETUP.md](./SETUP.md) for detailed instructions
   - Create OAuth 2.0 credentials in Google Cloud Console
   - Copy `.env.example` to `.env` and add your credentials

3. **Authenticate:**
   ```bash
   node cli.js auth
   ```

4. **Fetch health data:**
   ```bash
   node cli.js summary --days 7
   ```

## Usage

```bash
# Authenticate with Google Fit
node cli.js auth

# Get health summary (all metrics)
node cli.js summary --days 7

# Get sleep data only
node cli.js get-sleep --days 14

# Get activity data only (steps, calories)
node cli.js get-activity --days 30

# Get heart rate data only
node cli.js get-heart-rate --days 7

# Check authentication status
node cli.js status

# Log out (clear tokens)
node cli.js logout
```

## NPM Scripts

```bash
npm run auth           # Authenticate
npm run sleep          # Fetch last 7 days of sleep
npm run activity       # Fetch last 7 days of activity
npm run summary        # Fetch complete summary
```

## Architecture

```
google-fit-api/
├── cli.js                  # Main CLI entry point
├── auth/
│   └── oauth.js            # OAuth 2.0 handler
├── storage/
│   └── token-store.js      # Secure token storage
├── config/
│   └── scopes.js           # Google API scopes
├── api/
│   ├── google-fit.js       # Google Fit API client
│   └── mock-data.js        # Mock data generator
├── package.json
├── .env                    # Your credentials (git-ignored)
└── SETUP.md                # Detailed setup guide
```

## Current Status

**⚠️ MOCK DATA MODE**

This integration currently uses **mock data** to test the structure. No real API calls are made.

To switch to real Google Fit data:
1. Get approval from Chris
2. Open `api/google-fit.js`
3. Change `USE_MOCK_DATA = true` to `false`
4. Test with small date ranges

## Data Fetched

### Sleep
- Total duration
- Sleep stages (REM, light, deep)
- Start/end times

### Activity
- Steps
- Distance (km)
- Calories burned
- Active minutes

### Heart Rate
- Average BPM
- Heart rate variability (HRV)
- Stress estimate (derived from HR data)

## Token Storage

Tokens are stored securely in `~/.google-fit/tokens.json`:
- **Windows**: `C:\Users\[username]\.google-fit\tokens.json`
- **Mac/Linux**: `~/.google-fit/tokens.json` (with 600 permissions)

Tokens are:
- Automatically refreshed when expired
- Masked in all log output
- Never committed to version control

## Cron Integration

Run daily health summary at 8 AM:

```bash
0 8 * * * cd /path/to/google-fit-api && node cli.js summary --days 1 >> ~/google-fit.log 2>&1
```

## Security

✅ **What's secure:**
- Read-only API scopes
- Local token storage with strict permissions
- Client secrets in `.env` (git-ignored)
- Token masking in logs

⚠️ **Protect these files:**
- `.env` (contains client secret)
- `~/.google-fit/tokens.json` (contains access tokens)

## Troubleshooting

**"Not authenticated"**
- Run `node cli.js auth`

**"Token expired"**
- Tokens auto-refresh. If refresh fails, re-run `node cli.js auth`

**"redirect_uri_mismatch"**
- Check Google Cloud Console → Credentials
- Ensure `http://localhost:3000/oauth2callback` is in Authorized Redirect URIs

**"This app hasn't been verified"**
- Normal for apps in Testing mode
- Click "Advanced" → "Go to [App Name] (unsafe)"

See [SETUP.md](./SETUP.md) for detailed troubleshooting.

## License

MIT

## Author

Chris Cocklin

---

**⚠️ Remember**: Currently using MOCK DATA. Ask Chris before enabling real API calls.
