## Local network HTTP access (dev)

Enabled app access from other computers on the same LAN in development mode.

Changes:
- `frontend/quasar.config.js`: set `devServer.host = '0.0.0.0'`
- `backend/app.js`: bind Express listener to `0.0.0.0`

Notes:
- Frontend API proxy remains unchanged (`/api` -> `http://localhost:3001`) and still works because proxy runs on the same machine as backend.
- Other devices should open `http://<your-lan-ip>:9000` (or the actual Quasar dev port in terminal).
- Backend direct URL is `http://<your-lan-ip>:3001` (if needed).
- OS firewall/router isolation can still block access and may require allowing these ports.
