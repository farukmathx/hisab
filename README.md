# HISAB

Personal finance and tuition fee management app. No personal records are stored in this repository.

- `app/`: the app (plain scripts, no build step)
- `site-src/`: email login, offline support, notifications and database setup for the website
- `docs/`: the built website, served by GitHub Pages
- `tests/`: accounting and browser tests

Build: `python3 site-src/build.py app docs <supabase url> <publishable key>`
