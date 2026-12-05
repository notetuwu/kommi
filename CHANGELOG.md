# Changelog

## 1.3.0

Kommi now fits more than illustration: voice acting, music, VTuber art, writing, crafts and 3D work too.

**For visitors and clients**

- Pay by card with Stripe, next to PayPal or instead of it
- Physical items: the request form asks for a shipping address, and the tracking page shows when it was sent, with its tracking
- Sound and video: in the portfolio, and in the updates on a tracking page
- The portfolio fills its rows edge to edge, and pictures, recordings and videos open in one viewer
- More languages: an artist can add any language by translating the site's texts

**For artists**

- **What do you make?** Setup, and later Settings, can fill in example types, questions, stage names and a heading for your kind of work
- Your own questions on the request form: short or long answers, a pick from options, or a tick box, for all requests or only some types
- Your own names, icons and client texts for the stages, and stages you do not use can be switched off
- Settings -> Connections: card payments with Stripe (only the secret key is needed)
- Types can ship a physical item with a shipping fee; mark a commission as sent with its tracking number or link
- Share a recording or a video in an update (up to 500 MB)
- Showcase: drag pieces into order, add recordings and videos, and star up to three for the top of your home page
- Your page: the main heading, and the example card at the top of the home page with its own stage and words
- Your page -> Languages: download the texts, translate them, and upload them as a new language

**Good to know when updating**

- Your newest three pictures start out starred, so the top of your home page looks as before.
- The main heading moved from Appearance to Your page.

## 1.2.0

**For visitors and clients**

- Posting your site's link in Discord and other chat apps shows a preview card: your name, tagline, whether commissions are open, and your newest gallery picture
- 7TV emotes: emote names typed into texts and messages show as pictures, with suggestions while typing
- Links and highlighted items stay readable whatever colours a site uses

**For artists**

- **Settings → What's new** shows the changes in every version and tells you when there is a newer one
- Appearance: a live preview of your site beside the settings, before you save
- Appearance: save your colours as a theme of your own, and six more ready-made looks
- Appearance: more colours to set per mode (links, quiet text, lines, the glow on the home page), a reset for each mode, accents suggested to go with your page, and a warning when something is hard to read
- Background picture: drag it into place, choose how the column behind your page looks (soft edges, straight, floating or none, with an optional line), and no more gap above the footer
- App icon: move, zoom and round the corners of a new icon before it is stored. A moving GIF stays moving in browsers that show that (Firefox)
- 7TV emotes: connect one or more emote sets under **Settings → Your page**, each for all year or for a season
- Choose where your "about" text goes on the home page, how wide it is, and whether it sits in a panel
- More than one owner: an owner can make other accounts owners too

**Good to know when updating**

- With a background picture, the column behind your page now fades out at its sides. Pick "Straight" under **Settings → Appearance → Background picture** to get the old edges back.

## 1.1.0

The first numbered release.

**For clients**

- Pins: mark spots on a picture and write what should change at each, with zoom
- Ask for extras after the commission has started
- A usage rights page for finished and paid commissions
- The PayPal options open behind a Pay button

**For artists**

- Time off: tells visitors, can close requests and moves due dates back
- A private calendar link with your due dates
- Import of commissions from a spreadsheet saved as CSV
- Usage rights you write yourself and pick on each commission
- Stream layouts for OBS: templates or your own design, with the current piece, progress, queue, QR code, texts and pictures
- A new colour picker and new sliders

**If you installed Kommi before this release,** connect to your server and run this once:

```
cd /opt/kommi && git fetch && git switch release && bash setup.sh
```

From then on, the usual update command only brings finished versions.
