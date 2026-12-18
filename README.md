# Azaboys Alumni 1998–2001 Database Management System — Version 2.0

## Overview
A Python Flask web application using SQLite. It includes:
- Administrator and alumni accounts with role-based access.
- Password hashing and password change/reset functions.
- Online alumni registration with administrator approval.
- Unique membership numbers: `AZB-98-01-00001` etc.
- Alumni profile update requests (re-enter pending approval).
- Dashboard statistics and charts.
- Searchable alumni directory.
- CSV, Excel (.xlsx) and PDF reports (administrator only).
- SQLite backup, download and restore (administrator only).
- Multiple child names; number of children is calculated from child records.
- Optional Work, Wife Name and Child Name(s).

## Requirements
- Python 3.10 or later recommended.
- Install packages:

  `python -m pip install -r requirements.txt`

## First run
1. Extract the project folder.
2. Open a terminal in the folder.
3. Install dependencies.
4. Start the application:

   `python app.py`

5. Open `http://127.0.0.1:5000` in a browser.

### Initial administrator account
Default first-run credentials:
- Username: `admin`
- Password: `ChangeMe!2026`

**Immediately sign in and change this password.** For production, set environment variables before first run:
- `AZABOYS_ADMIN_USER`
- `AZABOYS_ADMIN_PASSWORD`
- `AZABOYS_SECRET_KEY` (a long random secret)

The initial admin is created only when the database has no admin account. Changing environment variables after the first run does not reset an existing admin password.

## Run on a local network
For a trusted private LAN only, set `AZABOYS_HOST=0.0.0.0`, then run with Waitress:

`waitress-serve --listen=0.0.0.0:8080 app:app`

Open `http://COMPUTER-LAN-IP:8080` from devices on the same network. Configure the host firewall to allow access only from trusted devices. Do not expose this app directly to the public internet.

## Public / production deployment
Before public deployment, arrange:
- HTTPS/TLS via a reverse proxy or hosting platform.
- A production WSGI server such as Waitress or Gunicorn.
- Strong unique secrets and administrator credentials.
- CSRF protection, rate limiting, audit logging, session cookie security, security review and regular patching.
- Encrypted off-device backups and tested recovery.
- Hosting and privacy arrangements consistent with applicable Tanzanian data-protection requirements.

This project is a functional baseline, not a security-certified production deployment. It currently uses standard Flask sessions and does not yet include CSRF tokens or login rate limiting. Do not expose it publicly until these controls are added and the deployment is reviewed.

## Data model
- `users`: login accounts, role, activation state, optional linked alumni record.
- `alumni`: biographical, family and residential information, status and membership number.
- `children`: one row per child linked to an alumni record.

## Roles
- Administrator: manage approvals, edit member records, manage accounts, export reports, create/download/restore backups.
- Alumni: register, sign in, view approved directory, and submit profile updates for administrator review.

## Notes
- Registration is open in this baseline. If the association wants controlled invitations, disable public registration and issue accounts through an administrator.
- SQLite is suitable for a modest association deployment on one host. For high concurrency or a larger public service, consider PostgreSQL.
- Protect the database and backup folder: they contain personal information and details about children. Collect only information needed by the association, obtain appropriate consent, limit access, and do not share exports in public groups.
