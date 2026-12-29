# Keeper

A full-stack notes app with private accounts.

**Live demo:** add your Render link here

**Stack:** React, Vite, Node, Express, MongoDB

## Features
- Sign up and log in; each user sees only their own notes
- Create, edit, delete, pin, colour and search notes
- Dark mode and a responsive layout
- API tests run on every push with GitHub Actions

## Design decisions
- Passwords are hashed with bcrypt and never stored as text
- The login token is in an httpOnly, SameSite cookie, so page scripts cannot read it
- Every note query filters by owner, and tests check this
- Login and sign-up requests are rate limited

## Run locally
Create a `.env` file with `MONGODB_URI` and `JWT_SECRET`, then:

    npm ci
    npm run server   # API on port 3000
    npm run dev      # in a second terminal
