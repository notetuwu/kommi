# Kommi

Your own commission website: a public page where people request a commission and follow its progress, and a private dashboard where you manage requests, updates, files and payments.

- Clients get a private tracking link with progress, previews, messages and finished files.
- You get a board of everything in progress, payment tracking, a gallery and reviews.
- It runs on a small server that you rent, on your own domain. Nobody takes a cut of your commissions.

This guide takes you from nothing to a working site. You do not need to know how to program. Plan about an hour, most of it waiting.

## What you need

| What | Cost | Where |
| --- | --- | --- |
| A small server | about 4 to 8 € a month | Hetzner, DigitalOcean, Vultr or any other provider |
| A domain (your site's address) | about 5 to 15 € a year | Namecheap, Porkbun, Cloudflare or any other registrar |
| Email, payments, spam check | free | set up later inside your dashboard |

## Step 1: Rent a server

Any provider works as long as the server runs **Ubuntu 24.04** and has at least 1 GB of memory. With Hetzner as the example:

1. Create an account at <https://www.hetzner.com/cloud> and open the Cloud Console.
2. Create a project, then press **Add Server**.
3. Choose a location near you, the image **Ubuntu 24.04**, and the smallest shared plan.
4. Under **SSH keys**, skip it if you do not know what that is. Hetzner then emails you a password for the server.
5. Press **Create**. After a minute the server shows an **IP address** such as `203.0.113.10`. Write it down.

## Step 2: Point your domain at the server

1. Buy a domain at a registrar if you do not have one.
2. Open the domain's **DNS settings** at the registrar.
3. Add a record with these values:
   - Type: `A`
   - Name: `@` to use the whole domain (`yourname.com`), or a word such as `commissions` to use `commissions.yourname.com`
   - Value: the server's IP address from step 1
4. Save. It can take from a few minutes up to an hour until the record works.

## Step 3: Connect to the server

You type a few commands into the server through a terminal window.

1. Open a terminal: on Windows, press Start and open **PowerShell**. On a Mac, open **Terminal**.
2. Type this with your server's IP address and press Enter:
   ```
   ssh root@203.0.113.10
   ```
3. Answer `yes` to the question about the fingerprint, then enter the password from the email. Nothing appears while you type a password; that is normal. The server may ask you to choose a new one.

## Step 4: Install

Paste these three lines into the terminal, one after the other. Replace the address in the first line with the address of your copy of this project.

```
git clone https://github.com/notetuwu/kommi.git /opt/kommi
cd /opt/kommi
bash setup.sh
```

The installer asks for your domain, installs what the server needs, and builds the site. The first time takes 3 to 10 minutes. At the end it prints a link like this:

```
https://commissions.yourname.com/setup/Ab3dE5gH7jK9mN
```

## Step 5: Finish in your browser

1. Open the link from the installer. If the browser warns that the page is not secure, wait two minutes and reload.
2. Choose the username and password for your dashboard. Save them in a password manager.
3. Enter your artist name, currency and accent colour. All of it can be changed later.

You land on your dashboard, at `https://your-domain/admin`. A **Getting started** list there walks you through the rest: adding what you offer, uploading work, and the three connections below.

## Making it yours

**Settings → Appearance** changes how the site looks: ready-made looks, your own colours for light and for dark mode, the shape of corners, buttons and panels, heading style and the main heading of the home page. You can also put a picture behind your public pages, with a separate one for dark mode if you like. The page covers the middle of the screen, so download the template offered there and paint over it: it marks which parts stay visible. The app icon, the small picture in the browser tab and on a phone's home screen, can be replaced with your own there as well.

## How you take commissions

**Settings → General** holds the rules of your shop:

- **Slots and waitlist.** Set how many commissions you take at once, over the whole site or per type. When the slots are taken the site says so and stops taking requests, and opens again by itself as you finish or decline. While you are closed or full, visitors can leave their email address and are told when you open again (this needs the email connection).
- **Extras.** Each one is for all types or only for some. Clients can also ask for extras while you are working (you accept or decline, and it can be switched off), and you can add them yourself. Things clients can add for a set price or a share of the price: an extra character, a background, commercial use. The request form adds them up into an estimate.
- **Terms.** Write them under **Settings → Your page**. Clients must accept them to send a request, and each commission keeps a copy exactly as they read at that moment.
- **Deposit and rounds of changes.** A share of the price that is due before you start, shown on the client's tracking page. When you post an update you can ask the client to approve it; each "ask for changes" counts as one of the included rounds.
- **Receipts and income.** Clients can open a receipt for every payment. The dashboard shows what you received per year and offers every payment as a spreadsheet for your own records.

**Settings → Your page** also has a small status badge ("commissions: open · 2 slots left") to paste into other websites and profiles.

## Step 6: Connections

Open **Settings → Connections** in the dashboard. Each connection shows its own step-by-step instructions and checks your keys before saving them, so this is only an overview.

| Connection | What it gives you | What you need |
| --- | --- | --- |
| Email | You hear about new requests, clients hear about progress, and requests must be confirmed from the sender's inbox (this stops most spam) | A free Brevo account, or a Gmail address, or any other mail service |
| PayPal payments | Clients pay on their tracking page and the payment records itself | A PayPal Business account (free to switch to) |
| Spam check | An invisible check before a request can be sent | A free Cloudflare account |
| Discord notifications | New requests, client messages, approvals, payments and reviews show up in a channel of yours | A Discord server where you can add a webhook |

All four are optional. Without PayPal payments you can still put your PayPal.me name in Settings and record payments by hand.

## Looking after your site

**Updating.** Connect to the server (step 3) and run:

```
cd /opt/kommi && git pull && bash setup.sh
```

**Backups.** In the dashboard, **Settings → Your data** downloads everything as one zip file; do that now and then and keep the file somewhere safe. Everything you and your clients upload lives on the server. The site keeps a daily copy of its database for 14 days, but on the same server. For a real backup, switch on your provider's server backups (at Hetzner: the **Backups** tab of the server, 20% of the server price). To download a copy by hand, run this on the server:

```
cd /opt/kommi && docker compose cp app:/data ./data-backup
```

Your connection keys are stored apart from this data and are not part of the copy. After restoring on a new server, connect email, PayPal and the spam check again.

**Forgot your password, or lost the phone for two-step login?** Connect to the server and run:

```
cd /opt/kommi && docker compose exec app node dist-server/reset-owner.js
```

It prints a one-time link for choosing a new password, and switches two-step login off for your account. Other accounts can be helped from the dashboard under Settings → Accounts.

**Something is not working.**

| Problem | What to do |
| --- | --- |
| The browser says the site is not secure or cannot be reached | The domain does not point at the server yet. Check the record from step 2, wait, and reload. |
| The setup link says the code is not right | Run `grep SETUP_CODE /opt/kommi/.env` on the server and use that code at `https://your-domain/setup`. |
| The test email does not arrive | Check your spam folder. With Gmail or "Other" on a hosting service that blocks mail ports, use Brevo instead. |
| The installer stops | Read its last lines: it says what is missing. Running it again is always safe. |
| Anything else | `cd /opt/kommi && docker compose logs --tail 50 app` shows what the site last reported. |

## Other kinds of hosting

The installer is made for a plain Ubuntu or Debian server, and that is the path this guide has been tested on. The site also runs anywhere that can build the included `Dockerfile` and keep one folder between restarts. These hosts have not been tried end to end, so treat the notes as a starting point:

- Mount a persistent volume at `/data`. Without it, everything is lost on every restart.
- The app listens on the port in the `PORT` variable (8787 if unset).
- The setup code appears in the app's log, in a line starting with `[setup]`. You can also choose it yourself with a `SETUP_CODE` variable.
- Railway mounts volumes for the root user, so it needs the variable `RAILWAY_RUN_UID=0`. Railway and Render block normal email ports on their smaller plans: connect email through Brevo or Resend, which are not affected.
- To recover the owner login without a command line, start the app once with the variable `RESET_OWNER=1` and read the link in the log.

## For developers

```
npm install
npm run dev
```

The app opens on port 5173 or the next free one. A fresh database starts with the setup page; in development the setup code is `dev`. Data lives in `data/`, saved connection keys in `config/`. Delete both to start over.

- `npm run check` runs everything a change has to pass: the typecheck, the linter and the tests.
- `npm test` checks the translation files and runs the tests in `tests/`. They start an empty site inside the test, with no server or network. `npm run test:watch` reruns them as you edit.
- `npm run lint` reports problems; `npm run format` fixes layout and import order. The rules are in `biome.jsonc`, each with its reason. No file may be longer than 200 lines.
- `npm run build` typechecks and builds the front end and the server.
- **Stack:** React and Vite in `src/`, a Hono server with SQLite in `server/`, and what both share in `shared/`. One Node process, with Caddy in front for HTTPS.

### How a feature is put together

The waitlist is the smallest complete example; follow it when adding something new.

1. **Schema** (`shared/schemas/waitlist.ts`): what a form sends, written once with [Zod](https://zod.dev). The form and the server both check against it.
2. **Route** (`server/routes/waitlist.ts`): `validate('json', schema)` checks the request before the route runs. New groups of routes are added to the lists in `server/api-type.ts`.
3. **Client** (`src/api/`): the typed client in `client.ts` knows every route's address, input and answer from the server's own code, so a typo or a renamed field is a compile error. Each call is one line in `public.ts`, `account.ts`, `commissions.ts` or `site.ts`.
4. **Loading and saving**: everything the pages load is listed in `src/api/queries.ts`, and `useQuery(queries.something())` is the only way to load it. Every change goes through `useSave` (`src/api/save.ts`), which calls the server, puts the answer in place and reports problems. Both are built on [TanStack Query](https://tanstack.com/query), and pages never keep their own copy of what the server has.
5. **Form** (`src/pages/home/Waitlist.tsx`): [React Hook Form](https://react-hook-form.com) with the schema as its resolver. For a dialog with numbers and switches, see `src/pages/admin/settings/TypeEditor.tsx`.
6. **Test** (`tests/waitlist.test.ts`): named cases that call the routes through the same typed client.

Every form is in this style; the message boxes (`src/composer.tsx`) are not forms and keep their own text.
- **Languages:** the pages clients see follow the visitor's browser language (English and German so far; the dashboard is English). To add one, copy `src/locales/en`, translate it, and add it to `src/i18n.ts`.
- **Settings in `.env`:** see `.env.example`. Keys set there override the ones saved in the dashboard.

## Security

- Passwords are stored only as scrypt hashes. Login allows 5 wrong attempts per 15 minutes per address. Optional two-step login with an authenticator app and one-time recovery codes.
- The setup page only works with the one-time setup code, and only until the owner account exists.
- Connection keys are saved in a file only the app can read, outside the database and its backups. They are never sent back to the browser, and only the owner account can change them.
- Sessions are random tokens in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie; only their hash is stored. Every write request must be same-origin.
- Strict Content-Security-Policy, HSTS, no framing, and no referrer, so tracking links never leak to other sites.
- Tracking links use a random 12-character code. Clients see only their own commission; contact details and private notes never reach the public pages, and the public queue shows only an initial.
- The request form is rate-limited and has a spam trap, on top of email confirmation, the spam check and the block list.
- Uploads are decoded to prove they are real images, re-encoded (which strips location data), stored under random names and capped in total. Finished files are only ever sent as downloads, and by default only once the commission is paid in full.
- The app runs as an unprivileged user with a read-only filesystem; only Caddy is reachable from the internet.

Keep the server itself up to date: run `apt update && apt upgrade` now and then.

## License

Kommi is free software under the [GNU Affero General Public License v3.0](LICENSE). You can use, change and host it freely; if you run a changed version as a site, you have to make your changes available under the same license.
