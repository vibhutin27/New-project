# StockFlow v1 Ubuntu Deployment

This app is a Next.js frontend that talks to Supabase, so the Ubuntu server only needs to run the web app.

## Prerequisites

- Node.js 18+ or 20+
- Git
- An Ubuntu server on your local network
- Supabase project URL and publishable key

## 1) Put the app on the server

```bash
git clone <your-repo-url> stockflow-inventory
cd stockflow-inventory
npm install
```

## 2) Configure environment variables

Create `.env.local` with:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://oawvmbeffimcymkzpsmv.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your_publishable_key>
SUPABASE_SERVICE_ROLE_KEY=<your_service_role_key>
```

Only the public key is needed for normal app use. The service role key is only needed for admin password resets.

## 3) Build the production version

```bash
npm run build
```

## 4) Run the app

```bash
npm run start
```

By default this serves on port `3000`.

## 5) Keep it running after logout

Use `pm2` or `systemd`.

PM2 example:

```bash
npm install -g pm2
pm2 start npm --name stockflow-v1 -- run start
pm2 save
pm2 startup
```

## 6) Optional Nginx reverse proxy

If you want a clean local URL like `http://stockflow.local`, point Nginx at `127.0.0.1:3000`.

Example server block:

```nginx
server {
  listen 80;
  server_name stockflow.local;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## 7) Supabase settings to verify

- Run the SQL files in `supabase/` in order.
- Add the server URL to Supabase Auth redirect URLs if you use password reset links.
- Make sure your admin account exists in Supabase Auth and has the `admin` role in `profiles`.

## Recommended version 1 flow

- `build` on the server
- `start` through PM2 or systemd
- reverse proxy with Nginx if you want a friendly local domain

