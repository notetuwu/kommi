# Security

- Passwords are stored only as scrypt hashes. Login allows 5 wrong attempts per 15 minutes per address. Optional two-step login with an authenticator app and one-time recovery codes.
- The setup page only works with the one-time setup code, and only until the owner account exists.
- Connection keys are saved in a file only the app can read, outside the database and its backups. They are never sent back to the browser, and only owner accounts can change them. An owner can make other accounts owners too.
- Sessions are random tokens in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie; only their hash is stored. Every write request must be same-origin.
- Strict Content-Security-Policy, HSTS, and no referrer, so tracking links never leak to other sites. Only the site itself may frame its pages (for the preview in Settings).
- Online payments (PayPal, Stripe) are created and checked by the server with the payment provider. What the browser says about an amount or a result is never trusted, and each payment is recorded once.
- Tracking links use a random 12-character code. Clients see only their own commission; contact details, shipping addresses and private notes never reach the public pages, and the public queue shows only an initial.
- The request form is rate-limited and has a spam trap, on top of email confirmation, the spam check and the block list.
- Uploads are decoded to prove they are real images, re-encoded (which strips location data), stored under random names and capped in total. Sound and video are recognised from their first bytes, not their name, and played from the site. Finished files are only ever sent as downloads, and by default only once the commission is paid in full.
- The app runs as an unprivileged user with a read-only filesystem; only Caddy is reachable from the internet.

Keep the server itself up to date: run `apt update && apt upgrade` now and then.
