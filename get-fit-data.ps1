<#
.SYNOPSIS
    Wrapper script for Google Fit CLI - designed for subagent use
.DESCRIPTION
    Fetches Google Fit data (activity, sleep, heart rate) with proper error handling
.PARAMETER Command
    The CLI command to run (get-activity, get-sleep, get-heart-rate, summary)
.PARAMETER Days
    Number of days of data to fetch (default: 1)
.EXAMPLE
    .\get-fit-data.ps1 -Command get-activity -Days 1
.EXAMPLE
    .\get-fit-data.ps1 -Command summary -Days 7
#>

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet('get-activity', 'get-sleep', 'get-heart-rate', 'summary')]
    [string]$Command,
    
    [Parameter(Mandatory=$false)]
    [ValidateRange(1, 365)]
    [int]$Days = 1
)

# Set error handling
$ErrorActionPreference = "Stop"

# Store original location
$originalLocation = Get-Location

try {
    # Change to Google Fit CLI directory
    $cliPath = "C:\Users\chris\.openclaw\workspace\google-fit-api"
    
    if (-not (Test-Path $cliPath)) {
        throw "Google Fit CLI directory not found at: $cliPath"
    }
    
    Set-Location $cliPath
    
    # Load .env file
    $envFile = Join-Path $cliPath ".env"
    if (Test-Path $envFile) {
        $envContent = Get-Content $envFile -Raw
        foreach ($line in $envContent -split "`n") {
            $line = $line.Trim()
            if ($line -and -not $line.StartsWith("#")) {
                $key, $value = $line -split "=", 2
                if ($key -and $value) {
                    [Environment]::SetEnvironmentVariable($key, $value, "Process")
                }
            }
        }
    } else {
        throw ".env file not found at: $envFile"
    }
    
    # Check if cli.js exists
    if (-not (Test-Path ".\cli.js")) {
        throw "cli.js not found in directory"
    }
    
    # Check if tokens exist (authentication check)
    $homeDir = [Environment]::GetFolderPath('UserProfile')
    $tokenPath = Join-Path $homeDir ".google-fit\tokens.json"
    if (-not (Test-Path $tokenPath)) {
        throw "Google Fit not authenticated. Run: node cli.js auth"
    }
    
    # Run the CLI command, suppress warnings to stderr
    $output = node cli.js $Command --days $Days 2>&1
    
    # Just output the result directly - the CLI formats it nicely
    # Filter out pure separator lines and empty lines only
    $result = @()
    foreach ($line in $output) {
        if ($line -and $line -notmatch '^[─]{40,}$') {
            $result += $line
        }
    }
    
    # Return the data
    Write-Output ($result -join "`n")
    
} catch {
    Write-Error "Error fetching Google Fit data: $_"
    exit 1
} finally {
    # Always return to original location
    Set-Location $originalLocation
}
