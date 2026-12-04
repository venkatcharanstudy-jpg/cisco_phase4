# NetPulse Capstone Projects

Each `capstone_project_N` is a separate lab with its own source, README and
screenshots. Projects 1-2 use in-memory storage, projects 3-7 use independent
SQLite files, and project 8 is a separate Django application. SQLite does not
require a database username or password. Create a Django admin account
interactively as described in project 8's README; no credentials are stored.

Projects 5, 6 and 7 include pre-seeded demo devices. Project 7 also includes
marked demo alerts and database backups created by its seed script. Browser
verification added an evidence device to projects 6 and 7. These are local lab
databases and are ignored by Git.

The frontend labs use a separate existing backend implementation from the first
four labs. The alert, probe, and request-ID behavior has been restored, but the
underlying repository/service layout is not identical to project 4. Run each
project independently and consult its README for ports and commands.

Screenshots in each project's `screenshots/` directory were captured from the
running application. The optional `capture_evidence.py` runs projects 1-7 in
sequence and creates browser evidence; it requires project 4's Python
dependencies, project 8's Playwright environment, installed frontend npm
dependencies, Chromium, and unused ports 8000, 8001, 5173 and 5174. It registers
clearly named evidence devices in the persistent databases. Pass project numbers
as arguments to capture only selected projects.