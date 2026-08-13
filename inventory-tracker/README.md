# StockFlow inventory tracker

Mobile-first web application for QR-coded Outdoor CPEs, Wi-Fi routers, and IPTV boxes.

## Start locally

```bash
npm install
npm run dev
```

Open the local address shown by Next.js on a phone connected to the same network. Use HTTPS when deploying so the phone browser can use its camera.

## QR data contract

Each QR code needs `serial` and `mac`; `type` is optional. The recommended format is:

```text
serial=CPE-26-000186&mac=A4:7B:9D:21:8C:12&type=Outdoor%20CPE
```

The app blocks duplicate serial numbers and MAC addresses. It detects the device type from `CPE`, `RTR`, and `IPTV` serial prefixes if no `type` is supplied.

## Current prototype scope

- QR/camera-based stock intake with manual QR-data fallback
- Admin, distributor, and engineer workspaces
- Assignment, installation, and faulty-device workflows
- Per-device serial/MAC traceability and a printable daily report

The prototype stores its sample data in the browser while the page is open. The next production step is connecting login, users, and device history to a database/API.
