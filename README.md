# Kommi

A commission website for artists that you host yourself. Clients send requests and follow their commission on a private page. You manage everything from a dashboard.

![The public page of a sample artist](docs/public.png)

![Commission types, each with examples of the work and a starting price](docs/offers.png)

![The request form: contact details and the idea on the left, the chosen type, extras, usage rights and the estimate on the right](docs/request.png)

![A client's tracking page: the stages, a sketch to approve, and what is paid](docs/tracking.png)

![The dashboard: new requests on top, commissions by stage below](docs/dashboard.png)

## Features

**For your clients**

- A request in two steps: pick a type and see examples of it, accept the terms, then write the request
- Request form with priced extras, your own questions (with pictures and answers that cost extra), usage rights to choose from, and an estimate that adds it all up
- Fixed starting prices, or "price on request" for work you agree on together
- Private tracking page for each commission: stages, previews, messages, payments and finished files
- Change requests pinned on the picture: clients mark the spot and write what should change
- Extras that clients can ask for even after you have started
- Pay by card (Stripe) or PayPal right on the tracking page, with a tip if they like
- A waitlist for each full type: everyone hears at once, or the first in line gets the slot held for them
- Your page in their language: English and German built in, more languages by uploading a file
- Made for phones: on a small screen the pages work like an app

**For you**

- Board of all commissions, with due dates and what has been paid
- A page for each commission type with everything that belongs to it: examples, questions, extras and stages
- Stages named after how you work, with a set of their own for each kind of work (drawings and 3D models, say)
- Starting points for illustration, VTuber art, voice acting, music, writing, crafts and 3D
- Slots per type and for the whole site, and time off that closes requests and moves due dates back
- Deposits, rounds of changes, receipts and a yearly income export
- A loyalty card: points for every finished commission or for what is spent, rewards on any point (a discount, or anything you describe), and a card with your own picture that clients pull out on their tracking page
- Physical items with shipping, an address on the request and a tracking number
- Usage rights that clients choose when requesting, free or at a price, and a page that shows what they may do with the finished art
- Calendar link that shows your due dates in your own calendar
- Stream layouts for OBS that you design yourself: current piece, progress, queue and more
- Import of commissions you kept in a spreadsheet
- Portfolio of pictures, recordings and videos, with reviews and up to three highlights at the top of your page; GIFs keep moving
- Your own colours (or ones picked from your background picture), fonts, a background picture with a template made for your layout, icon and 7TV emotes
- Link previews when your page is shared on Discord and elsewhere
- Optional: email, Stripe, PayPal, spam check, Discord notifications

Kommi takes no cut of your commissions. You do not need to code to set it up. Plan about an hour, most of it waiting.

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

Paste these three lines into the terminal, one after the other. They install the latest release.

```
git clone -b release https://github.com/notetuwu/kommi.git /opt/kommi
cd /opt/kommi
bash setup.sh
```

The installer asks for your domain, installs what the server needs, and downloads the site ready to run. The first time takes a few minutes. At the end it prints a link like this:

```
https://commissions.yourname.com/setup/Ab3dE5gH7jK9mN
```

## Step 5: Finish in your browser

1. Open the link. If the browser says the page is not secure, wait two minutes and reload.
2. Choose a username and password.
3. Enter your artist name, currency and accent colour. You can change them later.

Your dashboard is at `https://your-domain/admin`. The **Getting started** list there shows what to do next.

## Step 6: Connections (optional)

Set these up in **Settings → Connections**, which has instructions for each.

| Connection | What it does | What you need |
| --- | --- | --- |
| Email | Tells you about requests and clients about progress. Also needed for the waitlist. | Brevo (free), Gmail or another mail service |
| Stripe | Clients pay by card on their tracking page and the payment is recorded | A Stripe account (free; Stripe takes a fee per payment) |
| PayPal | Clients pay on their tracking page and the payment is recorded | A PayPal Business account (free) |
| Spam check | Blocks bots on the request form | A Cloudflare account (free) |
| Discord | Posts news to your channel | A server where you can add a webhook |

Without Stripe or PayPal connected, you can still show your PayPal.me name and record payments by hand.

## Looking after your site

**Updating.** Connect to the server (step 3) and run:

```
cd /opt/kommi && git pull && bash setup.sh
```

This brings the latest [release](https://github.com/notetuwu/kommi/releases); what changed is in the [changelog](CHANGELOG.md). If you installed Kommi before version 1.1.0, run this once instead:

```
cd /opt/kommi && git fetch && git switch release && bash setup.sh
```

**Backups.** In the dashboard, **Settings → Your data** downloads everything as one zip file; do that now and then and keep the file somewhere safe. Everything you and your clients upload lives on the server. The site keeps a daily copy of its database for 14 days, but on the same server. For a real backup, switch on your provider's server backups (at Hetzner: the **Backups** tab of the server, 20% of the server price). To download a copy by hand, run this on the server:

```
cd /opt/kommi && docker compose cp app:/data ./data-backup
```

Your connection keys are stored apart from this data and are not part of the copy. After restoring on a new server, connect email, Stripe, PayPal and the spam check again.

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

## More

- [What the settings do](docs/settings.md)
- [Other kinds of hosting](docs/hosting.md)
- [Developing](docs/developing.md)
- [Security](docs/security.md)

## Support

If you like it, you can buy me a coffee.

<a href="https://www.buymeacoffee.com/notetwo" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="32"></a>

## License

[AGPL-3.0](LICENSE). If you run a changed version as a site, you have to share your changes under the same license.
