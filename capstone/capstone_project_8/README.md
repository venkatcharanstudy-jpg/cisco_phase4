# NetPulse: Django Fundamentals and Admin

Independent implementation of **Capstone Hands-on 8: NetPulse - Django
Fundamentals & Admin**. This folder has its own Django project, virtual
environment, migrations and SQLite database. It does not import or connect to
the earlier FastAPI, React or microservices projects.

## Run Locally

Requires Python 3.10+ and pip. Open this folder as its own VS Code workspace.

Linux/macOS:

```bash
cd /home/venkave7615/Desktop/cisco/capstone/capstone_project_8
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_devices
python manage.py runserver 127.0.0.1:8085
```

Windows PowerShell, from this folder:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_devices
python manage.py runserver 127.0.0.1:8085
```

Routes:

| URL | Purpose |
| --- | --- |
| http://127.0.0.1:8085/ | Overview with database-derived summary and inventory |
| http://127.0.0.1:8085/devices/ | Searchable, filterable device inventory |
| http://127.0.0.1:8085/admin/ | Django Admin login and device CRUD |

No Node.js, frontend build or API server is required.

## Create Your Admin Account

In a second terminal, activate the environment and run this interactively:

```bash
python manage.py createsuperuser
```

Enter your own username, email and password directly in the terminal. No
superuser has been created for the persistent database, and no credentials are
included in the source. Log in at `/admin/`; Devices has Add and Change actions.
From a device's change page, use Save to update it or Delete to remove it.
The dashboard's **Add Device** link reverses the Admin device-creation URL and
redirects unauthenticated visitors to the login page.

## Project and App

- `netpulse_django/`: project settings, root URL routes and WSGI entry point.
- `devices/`: Device model, Admin configuration, views, templates and tests.
- `devices/migrations/`: versioned schema history.
- `devices/management/commands/seed_devices.py`: non-destructive seed command.
- `devices/static/devices/`: plain CSS and locally stored Lucide icons/license.
- `scripts/capture_screenshots.py`: optional isolated browser evidence test.
- `screenshots/`: captured images, seed output and test output.

`Device` contains a unique `device_id` (20 characters), `device_name` (100),
`device_type` (Router/Switch/Server), validated IPv4/IPv6 address, `status`
(Online/Offline, default Online), `location` (100), and automatic `created_at`.
Inventory and Admin order by device ID. Admin searches ID/name/IP and filters
type/status. Dashboard and inventory search ID/name/IP/location, with combined
GET filters and clear controls. Values are preserved and escaped in templates.

## Migrations and Tests

```bash
python manage.py check
python manage.py makemigrations devices
python manage.py migrate
python manage.py makemigrations --check --dry-run
python manage.py showmigrations devices
python manage.py test
```

The 17 application tests cover model validation/defaults/uniqueness, Admin
registration and authenticated CRUD, dynamic counts, inventory, empty states,
search, combined filters, escaping, idempotent seeding and learner-record
preservation. They use a separate temporary database, not your working data.

## Repeatable Seed Data

```bash
python manage.py seed_devices
python manage.py seed_devices
```

For a fresh database:

```text
Created: 15 | Existing: 0 | Current total: 15
Created: 0 | Existing: 15 | Current total: 15
```

There are five Routers, five Switches and five Servers; 11 Online and four
Offline; locations Chennai, Bengaluru, Hyderabad, Coimbatore and Mumbai. All
seed IPs use private address space. The command uses
`get_or_create(device_id=..., defaults=...)` and never updates or deletes existing
records. Existing manual records or edited seeded records can change the totals;
the dashboard always reports the actual database values, even while filtering.

## Django ORM and MTV

Open the shell with `python manage.py shell`:

```python
from devices.models import Device

Device.objects.all()
Device.objects.count()
Device.objects.filter(status="Online")
Device.objects.filter(device_type="Router")
Device.objects.filter(location="Chennai")
Device.objects.filter(device_name__icontains="Core")
```

`all()` builds a SELECT query, `count()` executes SQL COUNT, and `filter()` adds
WHERE predicates. `icontains` expresses a case-insensitive substring lookup.
QuerySets are evaluated when used; the ORM handles SQL parameterization.

The Model-Template-View request flow is:

```text
Browser -> URL route -> view -> Device model / ORM -> independent SQLite
                            -> Django template -> HTML response -> browser
```

The Model represents stored device records, the View queries and prepares data,
and the Template renders it using inheritance, blocks, loops and conditionals.

## Screenshots and Browser Verification

![Seeded NetPulse dashboard](screenshots/02-dashboard-seeded.png)

| Evidence | File |
| --- | --- |
| Empty database and zero totals | [01-empty-dashboard.png](screenshots/01-empty-dashboard.png) |
| Required 15 / 11 / 4 / 5 totals | [02-dashboard-seeded.png](screenshots/02-dashboard-seeded.png) |
| All 15 inventory records | [03-device-inventory.png](screenshots/03-device-inventory.png) |
| Search Chennai: three records | [04-search-chennai.png](screenshots/04-search-chennai.png) |
| Offline + Server: two records | [05-offline-server-filter.png](screenshots/05-offline-server-filter.png) |
| Responsive mobile layout | [06-dashboard-mobile.png](screenshots/06-dashboard-mobile.png) |
| Admin Devices Add/Change actions | [07-admin-devices-and-crud.png](screenshots/07-admin-devices-and-crud.png) |
| Admin inventory and filters | [08-admin-inventory.png](screenshots/08-admin-inventory.png) |
| Dashboard Add Device opens Admin form | [09-add-device-form.png](screenshots/09-add-device-form.png) |
| Successful form submission | [10-add-device-success-test-database.png](screenshots/10-add-device-success-test-database.png) |
| Combined Admin search/type/status filter | [11-admin-search-and-filters.png](screenshots/11-admin-search-and-filters.png) |

All images are actual browser captures from an isolated Django live-server
test. The authenticated Admin images use a temporary staff fixture with device
permissions and an unusable password, not a real superuser. The extra evidence
device exists only inside that disposable test database. Your persistent
database remains at the seeded 15 records, and no user credentials are saved.

Regenerate the screenshots and verify the browser workflow:

```bash
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python manage.py test scripts.capture_screenshots --noinput --verbosity 2
```

This checks summary counts, 15 inventory rows, search/combined filters, mobile
overflow, Admin access, the Add Device link and successful form submission.
The script writes images and `seed-output.txt` into `screenshots/`; the regular
application tests do not require Playwright.

## Limits

Online/Offline are stored inventory values, not ping results or live monitoring.
The public dashboard is read-only and local-development oriented; Admin writes
require authentication, permissions and CSRF validation. Do not expose the
development server publicly. Before production, configure a private
`DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, permitted hosts, HTTPS and static-file
hosting. Google Fonts are optional; local sans-serif fallbacks work offline.