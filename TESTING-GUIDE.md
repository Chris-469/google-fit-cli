# Google Fit CLI Testing Guide

## 🚀 Quick Start

### 1. Re-authenticate with Real Credentials

```bash
# Clear mock tokens
node cli.js logout

# Start OAuth flow
node cli.js auth
```

**What happens:**
1. Local server starts on http://localhost:3000
2. Browser opens with Google OAuth consent screen
3. You authorize the app
4. Real tokens are saved to `~/.google-fit/tokens.json`
5. Ready to fetch data!

### 2. Run Your First Test

```bash
# Get a 7-day summary (all metrics)
node cli.js summary --days 7
```

**Expected output:**
```
📊 Fetching health summary (last 7 days)...

Requesting sleep data: 2026-03-07 to 2026-03-14
✓ Retrieved 7 sleep sessions

Requesting activity data: 2026-03-07 to 2026-03-14
✓ Retrieved 7 daily buckets

Requesting heart rate data: 2026-03-07 to 2026-03-14
✓ Retrieved 168 heart rate readings

📊 Health Summary
═══════════════════════════════════════════════════
Period: Last 7 days

💤 Sleep
  Average: 7.3 hours/night
  Sessions: 7

🏃 Activity
  Average steps: 8,234/day
  Average calories: 329 kcal/day

❤️  Heart Rate & Stress
  Average BPM: 68
  HRV: 12.4
  Stress level: Low (28/100)
```

## 🧪 Test Each Metric Individually

### Sleep Data
```bash
node cli.js get-sleep --days 7
```

**What to expect:**
- List of sleep sessions with start/end times
- Duration in hours for each night
- Note: Sleep stages (REM, deep, light) require additional API call to com.google.sleep.segment dataset

### Activity Data
```bash
node cli.js get-activity --days 7
```

**What to expect:**
- Daily breakdown of:
  - Steps
  - Distance (meters)
  - Calories burned
  - Active minutes

### Heart Rate Data
```bash
node cli.js get-heart-rate --days 7
```

**What to expect:**
- Average BPM
- Min/Max BPM range
- Total number of readings
- Note: Requires heart rate tracking device (watch, band, etc.)

## 🔍 Common Scenarios

### No Data Available
If Google Fit doesn't have data for a metric:
```
No sleep data found for this period
```
Returns empty array, continues execution.

### Permission Issues
If you didn't grant permission during OAuth:
```
❌ Failed to fetch sleep data: Request had insufficient authentication scopes.
Tip: Ensure you have granted sleep data permissions
```
**Solution:** Run `node cli.js logout` then `node cli.js auth` and grant all permissions.

### Token Expired
Tokens auto-refresh! You'll see:
```
🔄 Refreshing access token...
✓ Successfully refreshed token
```

### Token Completely Invalid
If refresh fails:
```
❌ Failed to refresh access token: invalid_grant
```
**Solution:** Re-authenticate with `node cli.js auth`

## 📊 Testing Different Time Windows

```bash
# Last 3 days (quick test)
node cli.js summary --days 3

# Last 14 days
node cli.js summary --days 14

# Last 30 days
node cli.js summary --days 30
```

## 🐛 Debugging Tips

### Check Token Status
```bash
node cli.js status
```

Shows:
- Authentication status
- Token path
- Masked access/refresh tokens
- Time until expiry

### Verbose Output
The CLI already logs:
- Date ranges being requested
- Number of items retrieved
- Error messages with hints

### Common Issues

**Issue:** "No heart rate data found"
- **Cause:** No heart rate tracking device connected to Google Fit
- **Solution:** Normal if you don't use a fitness tracker

**Issue:** "403 Forbidden"
- **Cause:** Missing OAuth scopes
- **Solution:** Re-authenticate and grant all permissions

**Issue:** Empty steps but you walked
- **Cause:** Phone/device didn't sync yet
- **Solution:** Open Google Fit app, wait for sync, try again

## ✅ Success Indicators

You'll know it's working when:
1. Authentication shows real token (not mock_...)
2. API calls return actual data from your account
3. Dates and numbers match your activity
4. No "Real API not implemented yet" errors

## 🔐 Security Notes

- Tokens are stored in `~/.google-fit/tokens.json` (user-only permissions)
- All token logging is masked (only shows 8 + 4 chars)
- OAuth uses localhost:3000 redirect (standard flow)
- Credentials in `.env` are for your personal Google Cloud project

## 📝 What's Been Implemented

### OAuth (auth/oauth.js)
- ✅ Real token exchange (`oauth2Client.getToken`)
- ✅ Real token refresh (`oauth2Client.refreshAccessToken`)
- ✅ Automatic refresh before expiry
- ✅ Token masking in logs

### Google Fit API (api/google-fit.js)
- ✅ `getSleep()` - Real sessions API call
- ✅ `getActivity()` - Real aggregate API call
- ✅ `getHeartRate()` - Real datasets API call
- ✅ `getSummary()` - Combines all three
- ✅ Error handling with helpful messages
- ✅ Empty data defaults
- ✅ Data parsing and formatting

## 🎯 Next Steps After Testing

Once you verify it works:
1. Integrate into your workflows
2. Automate data collection
3. Build visualizations
4. Export to other systems
5. Set up scheduled checks

## 💡 Tips

- Start with small time windows (3-7 days) for faster testing
- Use `summary` for quick overview
- Use individual commands for detailed analysis
- Check `status` if something seems wrong
- Re-authenticate if you see persistent errors

---

**Ready to test?**
```bash
node cli.js logout && node cli.js auth && node cli.js summary --days 7
```
