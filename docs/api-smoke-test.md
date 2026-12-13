# API Manual Smoke Test (PowerShell)

Run the backend dev server first from `backend/`:

```powershell
docker compose up -d
npm run db:seed
npm run dev
```

In a second PowerShell terminal, run these `Invoke-RestMethod` commands step by step:

## 1. Register and log in as a normal user
```powershell
$base = "http://localhost:4000/api"

Invoke-RestMethod -Method Post -Uri "$base/auth/register" `
  -ContentType "application/json" `
  -Body '{"name":"Meet","email":"meet.smoke@example.com","password":"Password123!"}'

$userLogin = Invoke-RestMethod -Method Post -Uri "$base/auth/login" `
  -ContentType "application/json" `
  -Body '{"email":"meet.smoke@example.com","password":"Password123!"}'

$userHeaders = @{ Authorization = "Bearer $($userLogin.token)" }
```

## 2. Log in as the seeded admin and create an event
```powershell
$adminLogin = Invoke-RestMethod -Method Post -Uri "$base/auth/login" `
  -ContentType "application/json" `
  -Body '{"email":"admin@example.com","password":"AdminPass!2026"}'

$adminHeaders = @{ Authorization = "Bearer $($adminLogin.token)" }

$createdEvent = Invoke-RestMethod -Method Post -Uri "$base/events" `
  -Headers $adminHeaders `
  -ContentType "application/json" `
  -Body '{"code":"SMOKE-001","name":"Smoke Concert","venue":"City Arena","category":"CONCERT","startsAt":"2026-12-28T18:00:00.000Z","priceMinor":150000,"totalSeats":50}'

$eventId = $createdEvent.event.id
$createdEvent.event
```

## 3. List upcoming events and book 2 tickets as the user
```powershell
(Invoke-RestMethod -Method Get -Uri "$base/events" -Headers $userHeaders).events

$booked = Invoke-RestMethod -Method Post -Uri "$base/events/$eventId/book" `
  -Headers $userHeaders `
  -ContentType "application/json" `
  -Body '{"tickets":2}'

$bookingId = $booked.booking.id
$booked.booking
```

## 4. List My Bookings and cancel the booking
```powershell
(Invoke-RestMethod -Method Get -Uri "$base/bookings/me" -Headers $userHeaders).bookings

$cancelled = Invoke-RestMethod -Method Post -Uri "$base/bookings/$bookingId/cancel" `
  -Headers $userHeaders

$cancelled.booking
```

## 5. Confirm seats were restored (48 -> 50)
```powershell
(Invoke-RestMethod -Method Get -Uri "$base/events" -Headers $userHeaders).events |
  Where-Object { $_.id -eq $eventId }
```
