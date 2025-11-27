param(
  [switch] $SkipDb,
  [switch] $SkipSeed,
  # Use -Start to opt into launching dev servers after bootstrapping
  [switch] $Start
)

$ErrorActionPreference = 'Stop'

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location $repoRoot

$pnpmVersion = '9.12.0'

function Write-Step {
  param([string] $Message)
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Ensure-Command {
  param(
    [string] $CommandName,
    [string] $InstallHint
  )

  if (Get-Command $CommandName -ErrorAction SilentlyContinue) {
    return $true
  }

  if ($InstallHint) {
    Write-Error "$CommandName is not available. $InstallHint"
  } else {
    Write-Error "$CommandName is not available."
  }
  exit 1
}

function Try-Run {
  param(
    [string] $FilePath,
    [string[]] $Arguments,
    [string] $Description,
    [switch] $Optional
  )

  try {
    Write-Step $Description
    & $FilePath @Arguments
    $exitCode = $LASTEXITCODE
    if ($null -eq $exitCode) {
      $exitCode = 0
    }
    if ($exitCode -ne 0) {
      if ($Optional) {
        Write-Warning "Command $FilePath $Arguments exited with code $exitCode. Continuing."
        return $false
      }
      throw "Command exited with code $exitCode"
    }
    return $true
  } catch {
    if ($Optional) {
      Write-Warning "Optional step failed: $Description. $_"
      return $false
    }
    throw
  }
}

try {
  $nodeVersionString = & node -p "process.versions.node"
} catch {
  Write-Error "Node.js is not installed or not on PATH. Please install Node.js 18+ before running bootstrap."
  exit 1
}

$nodeMajorVersion = [int]($nodeVersionString.Split('.')[0])
if ($nodeMajorVersion -lt 18) {
  Write-Error "Node.js $nodeVersionString detected. Please upgrade to Node.js 18 or newer (20+ recommended)."
  exit 1
}

if (Get-Command corepack -ErrorAction SilentlyContinue) {
  Try-Run 'corepack' @('enable') 'Enabling Corepack' -Optional
  if (-not (Try-Run 'corepack' @('prepare', "pnpm@$pnpmVersion", '--activate') "Activating pnpm@$pnpmVersion via Corepack" -Optional)) {
    Write-Warning "Falling back to npm to install pnpm@$pnpmVersion globally."
    Try-Run 'npm' @('install', '-g', "pnpm@$pnpmVersion") 'Installing pnpm globally via npm'
  }
} else {
  Write-Warning 'Corepack is not available. Installing pnpm globally via npm.'
  Try-Run 'npm' @('install', '-g', "pnpm@$pnpmVersion") 'Installing pnpm globally via npm'
}

Ensure-Command 'pnpm' "Re-run bootstrap after installing pnpm@$pnpmVersion"

$envGenerator = Join-Path $repoRoot 'scripts/generate-env.mjs'
if (Test-Path $envGenerator) {
  Try-Run 'node' @($envGenerator) 'Generating .env via scripts/generate-env.mjs'
} else {
  $envFile = Join-Path $repoRoot '.env'
  $envExampleFile = Join-Path $repoRoot '.env.example'
  if (-not (Test-Path $envFile) -and (Test-Path $envExampleFile)) {
    Write-Step 'Copying .env.example to .env'
    Copy-Item $envExampleFile $envFile
  }
}

Try-Run 'pnpm' @('install', '--frozen-lockfile') 'Installing workspace dependencies'

if (-not $SkipDb) {
  Try-Run 'pnpm' @('-w', 'prisma', 'db', 'push') 'Pushing Prisma schema'
  if (-not $SkipSeed) {
    Try-Run 'pnpm' @('db:seed') 'Seeding database'
  }
}

if ($Start) {
  Try-Run 'pnpm' @('run', 'dev:all') 'Starting backend and frontend'
} else {
  Write-Host ''
  Write-Host 'Bootstrap complete. The repository is prepared (dependencies installed, schema pushed, seed applied).' -ForegroundColor Green
  Write-Host 'To start the app locally run:  .\scripts\bootstrap.ps1 -Start  OR  pnpm run dev:all' -ForegroundColor Green
  Write-Host ''
}
