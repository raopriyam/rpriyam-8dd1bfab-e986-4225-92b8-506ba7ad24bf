# Application Running Command File

This file lists the commands to run the application and verify localhost availability.

## 1) Install dependencies (one time)
Run this once after cloning or when dependencies change:

```powershell
npm install
```

## 2) Start the backend (API)
Open a terminal and keep it running:

```powershell
npx nx serve api
```

## 3) Start the frontend (UI)
Open a second terminal and keep it running:

```powershell
npx nx serve dashboard
```

## 4) Verify localhost availability
Run these in a separate terminal (API must be running):

```powershell
# API health check
Invoke-RestMethod -Method Get -Uri http://localhost:3333/api
```

Open in browser:
- http://localhost:3333/api
- http://localhost:4200

## 5) Check API endpoints (Option A: CLI)
Use this if you want to verify the API directly without the UI.

```powershell
# Register (new @acme.com user)
$body = @{ email = 'newuser@acme.com'; password = 'password123' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:3333/api/auth/register -ContentType 'application/json' -Body $body

# Login (owner)
$login = @{ email = 'owner@acme.com'; password = 'password123' } | ConvertTo-Json
$token = (Invoke-RestMethod -Method Post -Uri http://localhost:3333/api/auth/login -ContentType 'application/json' -Body $login).accessToken

# Create task
$body = @{ title='API Task'; description='Created via API'; status='TODO'; category='Work' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:3333/api/tasks -ContentType 'application/json' -Headers @{ Authorization = "Bearer $token" } -Body $body

# List tasks
Invoke-RestMethod -Method Get -Uri http://localhost:3333/api/tasks -Headers @{ Authorization = "Bearer $token" }

# Get task by ID
$taskId = (Invoke-RestMethod -Method Get -Uri http://localhost:3333/api/tasks -Headers @{ Authorization = "Bearer $token" }).tasks[0].id
Invoke-RestMethod -Method Get -Uri http://localhost:3333/api/tasks/$taskId -Headers @{ Authorization = "Bearer $token" }

# Update task
$body = @{ status='IN_PROGRESS' } | ConvertTo-Json
Invoke-RestMethod -Method Put -Uri http://localhost:3333/api/tasks/$taskId -ContentType 'application/json' -Headers @{ Authorization = "Bearer $token" } -Body $body

# Delete task
Invoke-RestMethod -Method Delete -Uri http://localhost:3333/api/tasks/$taskId -Headers @{ Authorization = "Bearer $token" }

# Audit logs
Invoke-RestMethod -Method Get -Uri http://localhost:3333/api/audit-log -Headers @{ Authorization = "Bearer $token" }

# Users list (Owner/Admin only)
Invoke-RestMethod -Method Get -Uri http://localhost:3333/api/users -Headers @{ Authorization = "Bearer $token" }
```

## 6) If port 3333 is already in use
Stop any process listening on port 3333:

```powershell
Get-NetTCPConnection -LocalPort 3333 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

Then re-run:

```powershell
npx nx serve api
```

## 7) Credentials
Seeded users:
- owner@acme.com / password123
- admin@acme.com / password123
- viewer@acme.com / password123

Sign-up (new users):
- Use an @acme.com email
- Password must be at least 8 characters and alphanumeric
