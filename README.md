# SwiftOps: Logistics Command Center

A full-stack delivery operations dashboard. Independent concept project with sample data.

## Features
- JWT login with hashed passwords and rate limiting
- Role-based access: City Manager (all zones) and Hub Supervisor (one zone), enforced by the API
- Live map with simulated rider movement
- AI Ops Co-Pilot (Groq) that answers from live, role-scoped data; set `GROQ_API_KEY`
- Auto-dispatch to the nearest free rider in the zone, with manual re-assign
- Order assignment; the database prevents two active orders per rider
- Zone surge pricing, analytics charts and CSV export
- Live updates with Socket.io

## AI Ops Co-Pilot
Set `GROQ_API_KEY` on the server (optional `GROQ_MODEL`). Numbers are computed with SQL and the model words the answer. Without a key it shows the raw figures.

## Stack
React, TypeScript, Tailwind, Node.js, Express, PostgreSQL, Socket.io

## Run locally
Requires Node.js 22.

    cd server && npm install && npm start
    cd client && npm install && npm run dev

Open http://localhost:5173. Tests: `cd server && npm test`.

## Deploy
- Build: `cd client && npm install --include=dev && npm run build && cd ../server && npm install`
- Start: `node server/src/server.js`
- Environment: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, optional `DEMO_LOGIN=false`

The build needs development dependencies, so set `NODE_ENV=production` for runtime only or use `npm install --include=dev`.

## Limitations
Rider movement is simulated. Rider GPS needs HTTPS and an open browser tab. Password reset emails need `SMTP_URL`, `MAIL_FROM` and `APP_URL`; locally the link is printed in the server terminal. Demo visitors share and can change the sample data.
