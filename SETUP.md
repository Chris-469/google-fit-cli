# Google Fit API Setup Guide

This guide walks you through setting up OAuth 2.0 credentials and authenticating with Google Fit.

## Prerequisites

- Node.js 18+ installed
- Google account with Google Fit data (from Android phone, wearable, etc.)
- Access to [Google Cloud Console](https://console.cloud.google.com/)

## Step 1: Install Dependencies

```bash
cd google-fit-api
npm install
```

## Step 2: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **"Select a Project"** → **"New Project"**
3. Project name: `google-fit-cli` (or whatever you prefer)
4. Click **"Create"**
5. Wait for project creation, then select it

## Step 3: Enable Google Fit API

1. In your project, go to **"APIs & Services"** → **"Library"**
2. Search for **"Fitness API"**
3. Click on **"Fitness API"**
4. Click **"Enable"**

## Step 4: Configure OAuth Consent Screen

1. Go to **"APIs & Services"** → **"OAuth consent screen"**
2. Choose **"External"** (unless you have a Google Workspace account)
3. Click **"Create"**

Fill in required fields:
- **App name**: `Google Fit CLI` (or your choice)
- **User support email**: Your email
- **Developer contact email**: Your email

4. Click **"Save and Continue"**

### Add Scopes

1. Click **"Add or Remove Scopes"**
2. Search for and add these scopes:
   - `https://www.googleapis.com/auth/fitness.sleep.read`
   - `https://www.googleapis.com/auth/fitness.activity.read`
   - `https://www.googleapis.com/auth/fitness.heart_rate.read`
   - `https://www.googleapis.com/auth/fitness.body.read`
   - `https://www.googleapis.com/auth/fitness.location.read`

3. Click **"Update"** → **"Save and Continue"**

### Add Test Users

Since your app is in "Testing" mode, you need to add yourself:

1. Click **"Add Users"**
2. Enter your Google account email
3. Click **"Add"** → **"Save and Continue"**

⚠️ **Important**: Your app will be in "Testing" mode. You can only authenticate with test users you've added. To make it public (not recommended for personal tools), you'd need to verify your app with Google.

## Step 5: Create OAuth 2.0 Credentials

1. Go to **"APIs & Services"** → **"Credentials"**
2. Click **"Create Credentials"** → **"OAuth client ID"**
3. Application type: **"Web application"**
4. Name: `Google Fit CLI Client` (or your choice)

### Add Authorized Redirect URIs

In **"Authorized redirect URIs"**, click **"Add URI"** and enter:

```
http://localhost:3000/oauth2callback
```

5. Click **"Create"**

### Save Your Credentials

A popup will show your **Client ID** and **Client Secret**. Keep this window open!

## Step 6: Configure Environment Variables

1. In the `google-fit-api` directory, create a `.env` file:

```bash
# Windows
type nul > .env

# Mac/Linux
touch .env
```

2. Edit `.env` and paste your credentials:

```env
GOOGLE_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret_here
REDIRECT_URI=http://localhost:3000/oauth2callback
```

⚠️ **Security**: Never commit `.env` to version control! Add it to `.gitignore`.

## Step 7: Authenticate

Run the authentication flow:

```bash
node cli.js auth
```

This will:
1. Start a local server on port 3000
2. Print an authorization URL
3. Open the URL in your browser (or copy/paste it)
4. Google will ask you to sign in and grant permissions
5. After approval, you'll be redirected to `localhost:3000`
6. The CLI will receive your auth code and exchange it for tokens
7. Tokens are saved to `~/.google-fit/tokens.json`

### Troubleshooting Authentication

**"Error: redirect_uri_mismatch"**
- Make sure `http://localhost:3000/oauth2callback` is added to Authorized Redirect URIs in Google Cloud Console
- Check for typos (no trailing slashes!)
- Wait 5-10 minutes after adding the URI (Google cache)

**"Access blocked: This app's request is invalid"**
- Make sure you enabled the Fitness API
- Verify all scopes are added to OAuth consent screen
- Check that you're logged in as a test user

**"This app hasn't been verified"**
- This is normal for apps in Testing mode
- Click **"Advanced"** → **"Go to [App Name] (unsafe)"**
- This is safe if it's your own app

## Step 8: Test with Mock Data

Fetch your health summary:

```bash
node cli.js summary --days 7
```

You should see mock data with:
- Sleep data (hours, stages)
- Activity data (steps, calories)
- Heart rate data (BPM, stress estimate)

### Other Commands

```bash
# Check authentication status
node cli.js status

# Fetch sleep data only
node cli.js get-sleep --days 14

# Fetch activity data only
node cli.js get-activity --days 30

# Fetch heart rate data only
node cli.js get-heart-rate --days 7

# Log out (clear tokens)
node cli.js logout
```

## Step 9: Switch to Real API (Not Yet Implemented)

**⚠️ STOP! Don't do this yet. This integration currently uses mock data only.**

When ready to use real Google Fit data:

1. Open `api/google-fit.js`
2. Change `const USE_MOCK_DATA = true` to `false`
3. Uncomment the real API implementation code
4. Test with small date ranges first

**Chris should approve this before you proceed.**

## Token Storage

Tokens are stored in:
- **Windows**: `C:\Users\[username]\.google-fit\tokens.json`
- **Mac/Linux**: `~/.google-fit/tokens.json`

Permissions:
- **Windows**: No permission check (Windows ACLs are different)
- **Mac/Linux**: Must be `600` (owner read/write only)

The CLI will warn you if permissions are insecure.

## Token Refresh

Access tokens expire after ~1 hour. The CLI automatically refreshes them using the refresh token. You don't need to re-authenticate unless:
- You run `node cli.js logout`
- You revoke access in [Google Account Settings](https://myaccount.google.com/permissions)
- The refresh token expires (unlikely unless unused for months)

## Cron Integration

Once authentication is complete, you can run the CLI from cron:

```bash
# Fetch daily summary at 8 AM
0 8 * * * cd /path/to/google-fit-api && node cli.js summary --days 1 >> ~/google-fit.log 2>&1
```

The CLI:
- Runs standalone (no daemon required)
- Auto-refreshes tokens
- Exits with proper status codes
- Logs to stdout/stderr (redirect to file)

## Security Notes

✅ **Good practices:**
- Tokens stored with 600 permissions (Unix)
- Client secret in `.env` (never committed)
- Tokens masked in logs
- Read-only scopes (no write access to Google Fit)

⚠️ **Risks:**
- If someone gets your `tokens.json`, they can read your health data
- Keep `~/.google-fit/` secure
- Don't share your `.env` file

## Revoking Access

To revoke this app's access to your Google account:

1. Go to [Google Account Permissions](https://myaccount.google.com/permissions)
2. Find "Google Fit CLI" (or whatever you named it)
3. Click **"Remove Access"**

Then run `node cli.js logout` to clear local tokens.

## Next Steps

1. ✅ Set up Google Cloud project
2. ✅ Authenticate and test mock data
3. ⏳ Verify mock data structure looks correct
4. ⏳ Get approval from Chris to enable real API calls
5. ⏳ Switch to real Google Fit API
6. ⏳ Test with real data
7. ⏳ Set up cron job for daily fetching

## Support

If you run into issues:
- Check `node cli.js status` for auth status
- Look at `~/.google-fit/tokens.json` (are expiry dates valid?)
- Re-run `node cli.js auth` to re-authenticate
- Check Google Cloud Console audit logs for API errors

---

**Remember**: This is currently using MOCK DATA. Ask Chris before switching to real API calls.
