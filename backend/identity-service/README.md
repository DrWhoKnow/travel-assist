# Identity service
This microservice is responsible for:
* Onboarding users
* Roles and permissions
* Authentication

## Tech stack
* Build tool: maven >= 3.9.5
* Java: 21
* Framework: Spring boot 3.2.x
* DBMS: MySQL

## Prerequisites
* Java SDK 21
* A MySQL server

## Start application
Set `REACT_APP_GOOGLE_CLIENT_ID` to the same value used by `backend/web-app/.env`, then start the service from this directory:

PowerShell:
```powershell
$env:REACT_APP_GOOGLE_CLIENT_ID = (Get-Content ../web-app/.env | Where-Object { $_ -match '^REACT_APP_GOOGLE_CLIENT_ID=' } | Select-Object -First 1).Split('=', 2)[1]
mvn spring-boot:run
```

The identity service reads this variable as its Google OAuth client ID. `GOOGLE_CLIENT_ID`, when set, takes precedence.

## Build application
`mvn clean package`
