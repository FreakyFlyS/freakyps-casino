# GTPS Case Vault (local demo)

A working **demo**, not a production casino or GTPS.cloud integration. No real-money deposits, purchases, or real GTPS item transfers.

## Run
1. Install Node.js 18 or newer.
2. Open a terminal in this folder.
3. Run `node server.js`.
4. Open `http://localhost:3000`.

Create a nickname to receive 50,000 **demo** gems. Each case has published odds. Rewards are selected on the server using cryptographic randomness and stored in `data.json`. Click **Request withdrawal** to move an item from your inventory to a pending request.

## Admin review
Set an admin token before starting the server, for example:

`ADMIN_TOKEN=change_this_to_a_long_random_secret node server.js`

Review requests via `GET /api/admin/withdrawals` with header `X-Admin-Token: <token>`.
Resolve a request via `POST /api/admin/update` with JSON `{"adminToken":"<token>","id":"<request id>","status":"completed"}` or `"rejected"`. Rejection restores the item to website inventory. Completion is only an admin record, **not** an in-game delivery.

## Important before publishing
This is a single-process local prototype. Nickname login is deliberately insecure and lets anyone impersonate any nickname. Do NOT expose this demo publicly as a real service. Replace login with verified authentication, use a transactional database and audit logs, enforce rate limits, use HTTPS and CSRF protection, implement verified GTPS item delivery and reconcile before marking withdrawals completed. Never ask for players' GTPS passwords on this demo site. Remove any potential real-money or cash-value functionality. `data.json` is created automatically and should be backed up and protected.
