# Google Fit CLI (CLI for Google Fit Data)

A Node.js command-line interface to read and write Google Fit data locally. Features include:
- get-activity: fetch steps and active minutes for a given window
- summary: aggregate health metrics for a period
- add-workout: create a new Google Fit workout session from natural-language input
- Lightweight wrapper scripts to support subagents and OAuth flows

This project is a starting point for integrating Google Fit with your personal tooling and OpenClaw workflows. It’s designed to be extended toward a Go-based gogcli integration later, if desired.

## Why

- Centralize health metrics in a simple CLI you can run locally or from automation.
- Prototyping path toward broader fitness API tooling and curiosity-driven health coaching.

## Features

- OAuth2 flow for Google Fit access
- get-activity --days N: retrieve steps and active minutes for the last N days
- summary --days N: produce a compact health summary for the period
- add-workout "<description>": create a Fit workout session from a natural-language description
- Local token storage (tokens.json) with easy re-auth
- Wrapper script for subagents to fetch data (get-fit-data.ps1)

## Prerequisites

- Node.js (>= 14.x recommended)
- npm or yarn
- Google Cloud project with Fit API enabled
- OAuth 2.0 client credentials (client_id, client_secret)
- Access to Google Fit data you’ve authorized

## Installation

1) Clone or copy this project into your workspace.

2) Install dependencies

- npm install
- or yarn

3) Prepare OAuth credentials

- Create OAuth 2.0 Client ID in Google Cloud Console (Web application)
- Add http://localhost:3000/oauth2callback as Redirect URI
- Save the client_id and client_secret into a .env file or environment variables as needed

4) Environment variables (example)

- GOOG_CLIENT_ID=your-client-id.apps.googleusercontent.com
- GOOG_CLIENT_SECRET=your-client-secret
- REDIRECT_URI=http://localhost:3000/oauth2callback

Note: The project stores tokens locally (e.g., ~/.google-fit/tokens.json). Do not commit secrets.

## Usage

- Get activity for the last N days:
  - node cli.js get-activity --days 7

- Get a health summary for the last N days:
  - node cli.js summary --days 7

- Add a workout from a natural-language description:
  - node cli.js add-workout "90 min BJJ, intense"

- If you use the subagent wrapper:
  - pwsh -NoProfile -ExecutionPolicy Bypass -File "path/to/get-fit-data.ps1" -Command get-activity -Days 7

## Commands Overview

- get-activity
  - days: number of days to look back (default: 1)

- summary
  - days: number of days to summarize (default: 7)

- add-workout
  - description: free-form text describing the workout (e.g., "90 min BJJ, intense")

## Architecture (High Level)

- Node.js CLI entrypoint: google-fit-api/cli.js
- Supporting modules:
  - config/activity-types.js (activity mappings)
  - api/workout-parser.js (parsing natural language into workouts)
  - api/write-session.js (Google Fit write API)
- Wrapper for subagents: get-fit-data.ps1 (PowerShell wrapper)
- OAuth and token management handled locally with standard Google API client libraries

## OAuth Setup

1) Run the CLI to initiate authentication:
   - node cli.js auth
2) Follow the browser-based OAuth flow to grant access to Google Fit.
3) Tokens are stored locally (do not commit).

## Configuration and Customization

- Extend activity mappings in config/activity-types.js
- Extend workout parsing logic in api/workout-parser.js
- Update scopes in config/scopes.js when you add new API capabilities

## Testing

- Unit tests: add tests around parsing results and API call paths
- Manual smoke tests for get-activity, summary, and add-workout against a Google Fit project with data

## Contributing

- Create a feature branch
- Implement, add tests, and run npm test
- Open a PR with a clear description of changes and how to test

## CI / Deployment

- Optional: GitHub Actions workflow for npm install, lint, test
- Do not store secrets in the repository; use repository or organization secrets for CI

## License

- Include a suitable open-source license (e.g., MIT)

## Roadmap (Optional)

- Move toward a Go-based gogcli integration (as described in the project notes)
- Add unit tests for the workout parser and activity calculations
- Implement additional Fitness API endpoints (e.g., sleep, heart rate)

---

If you’d like, I can tailor this README to match your exact repo structure (e.g., add exact file paths, npm/scripts, or a detailed getting-started guide). I can also generate a minimal LICENSE file and a starter package.json if you want.