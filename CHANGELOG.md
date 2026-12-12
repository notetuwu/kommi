# Changelog

## 1.10.0

The gallery is a page of its own, and Past work is the front page again.

**For visitors and clients**

- **A Gallery page** with the artist's tabs across the top and each tab's pictures, recordings and videos below. Each tab shows a picture from it, its name and how much is in it, and the row stays in view while scrolling. A tab can be linked to directly. The page is reached from the header and from a button under Past work
- The front page shows Past work without tabs, as it did before 1.8

**For artists**

- **Showcase has a Gallery box** under Past work: add tabs, and upload as much as you like into each. What you add under Past work goes on your front page; what you add to a gallery tab shows only on the Gallery page
- A menu under each piece moves it to the front page or into a gallery tab
- **No limit on how much you add**: pick any number of pictures at once and they are sent a few at a time, and dragging a piece to a new place works however many there are
- Pieces you sorted into tabs since 1.8 are now on the Gallery page, and no longer on the front page. Deleting a tab without its pieces moves them to the front page

## 1.9.0

Several loyalty cards, for different kinds of clients.

**For artists**

- **More than one loyalty card**: under Settings -> Loyalty card, add cards next to your first one, such as one for businesses and one for independent clients. Each has its own name, points, rewards and look, and can be switched on by itself
- **A card per commission**: on a commission, pick the card it counts for. New commissions start on your first card. A client's points are counted for each card separately
- Deleting a card asks first: its commissions go back to your first card

## 1.8.0

Your own fonts, tabs in the gallery, a background picture you can turn, and a search for the settings.

**For artists**

- **Fonts**: under Settings -> Appearance, eight more fonts to choose from, and the text now has a font of its own next to the headings. You can also upload your own font files (TTF, OTF, WOFF or WOFF2, up to 10 MB each, up to eight), such as ones downloaded from DaFont
- **Gallery tabs**: in Showcase, sort your past work into tabs of your own, such as Fanart, Personal work and Commissions. Add, rename, reorder and delete them under **Edit tabs**, pick a tab under each piece, and what you upload while a tab is open goes into it
- **Rotate the background picture**: a slider under the zoom turns it either way. It always reaches into every corner of the screen
- **Search the settings**: a field above the tabs finds a setting by its name or a word for it. The page follows while you type: it opens the right tab and shows the card. Press `/` or Ctrl+K to start typing
- **Link buttons**: under Settings -> Your page, add buttons for your socials, shop or anything else. They show with your "about" text. A link to a well-known site, such as Bluesky, X, Instagram, Linktree or Ko-fi, gets its logo by itself; for anything else pick an icon or upload your own
- Deleting a gallery tab asks first, and can delete the pieces in it along with it

**For visitors and clients**

- The gallery on the home page shows the artist's tabs above it; "All" shows everything
- **"No email? Check your junk folder"** is now a notice of its own wherever someone waits for an email: after a request that has to be confirmed, after joining the waitlist, and when asking for the link to their commissions

## 1.7.0

Points on the loyalty card can be changed by hand, and the card's picture can be dimmed.

**For artists**

- **Change points by hand**: on a commission, add points to the client's loyalty card or take them off, with a note they see on the stamps, such as a welcome bonus or commissions from before your site. Each change can be undone
- **Dim the picture**: a slider under the zoom darkens the card's picture, so stamps and writing stand out on a busy one
- Releases are built faster: only the packages are built separately for each kind of processor

**For clients**

- A point added by hand shows the artist's note and the date when pointed at

## 1.6.1

Installing and updating download the site ready to run, instead of building it on your server.

- **Faster, lighter installs and updates.** Every release is now published ready to run, for servers with an Intel/AMD or an ARM processor. Your server downloads it, which takes a minute or two and needs far less memory than building did, so even the smallest servers stay responsive while updating
- If the download does not work, or the folder holds changes of your own, the site is built on the server as before
- Other kinds of hosting can run the published image directly: `ghcr.io/notetuwu/kommi` (see docs/hosting.md)

## 1.6.0

A loyalty card for returning clients, a request form that says what is still missing, and question pictures that upload again.

**For visitors and clients**

- **A loyalty card** on the tracking page, once a request is accepted: a slim strip with the card peeking out, which slides out in full when tapped. The card leans as you move over it, the circles this commission will fill pulse, and it says how far the next reward is
- Point at or tap a stamp to see which commission it was for; earlier, full cards can be looked at again
- **The request form says what is missing**: under the send button, the first thing still needed, such as a longer idea or an answer to a question, in place of "fill in everything that is required"
- The ways to pay show as small marks (PayPal, cards) next to the send button and on the tracking page, and the pay button reads "Choose how to pay"

**For artists**

- **Settings -> Loyalty card**: points for each finished commission or for what is spent, how many fill a card, and whether a new one follows. Rewards on any point: a percent off, an amount off, or anything you describe in words. Without rewards, the card just counts
- A stamp card with your own picture, zoomed and moved as you like, painted over a template made for your card; or a simple row of points. Stamps are a tick, your icon or a picture of your own
- On a commission: the client's card, and **Use here** for a ready reward. A discount comes off the price at once, and **Take back** puts it back
- **Another way to pay**: the tracking page can ask clients to write to you when none of the ways to pay work for them (Settings -> General)

**Fixed**

- Pictures for questions on the request form could not be uploaded

**Good to know when updating**

- Points are counted from finished commissions under the same email address, including those from before the update, so returning clients start with the points they already earned. The card stays hidden until you switch it on.

## 1.5.0

Requesting a commission is rebuilt from the ground up, each commission type has a page of its own, and the whole site is made for phones.

**For visitors and clients**

- **A request in two steps.** First pick a type, see examples of it and how you can pay, and accept the terms. Then write the request, with what you picked, the extras and the estimate always in view beside the form
- Commission types show an example of the work on the home page and on the request form
- Questions can come with a picture, and answers and tick boxes can cost extra; the estimate adds them up
- An extra can ask for details, such as who the extra characters are
- **Usage rights** can be chosen while requesting, free or at a price
- Contact details are an email address, plus Discord, Twitter, Instagram, Twitch and YouTube if you like
- The terms open in a window of their own, and can be read from the footer of every page
- **Tips**: a tip can be added while requesting, next to the estimate, and when paying by card or PayPal on the tracking page
- **Phones**: the pages work like an app on a small screen, with lists in place of tiles, larger fields and nothing cut off at the edge
- Highlights at the top of the home page open large, and react when you point at them
- A GIF keeps moving everywhere: portfolio, examples, references, updates and the background

**For artists**

- **A page for each commission type** (Settings -> What you offer, click a type): its details, examples, questions, extras and stages in one place, with what is shared between types marked as such
- Example pictures for each type; drag them into order, the first is the preview
- Answers of a question are edited as rows with a price each; a tick box can have a price too
- Extras and questions have simpler dialogs, with the rarely used parts under "More options"
- **Clients confirm before requesting**: your own boxes they have to tick, such as "a request may be declined"
- Usage rights: switch on "Clients choose it when requesting", give it a price or a share of the price, and put them in order
- **Highlights and past work are separate** in Showcase: up to three highlights with their own upload, and they are not repeated in the gallery
- Background picture: a zoom, and a **template made for your layout** that marks what stays visible on a computer and on a phone
- Colours from the picture: the light colours go better with the picture
- Dashboard on a phone: tabs along the bottom, and commissions as a list
- "Are you sure?" questions open in a window of the page, not the browser's
- Clients can add a tip (Settings -> General), on by default
- No more limits on how many questions, answers, extras, examples or sets of stages you have

**Fixed**

- The request and tracking pages had no room above their title on phones
- Several dashboard pages were wider than a phone's screen
- A highlighted row no longer pokes out of the rounded corners of its list

**Good to know when updating**

- **An email address is now required to send a request.** Before, a client could give only a Discord name unless requests were confirmed by email.
- The terms are no longer printed at the bottom of the home page. They are read in the first step of a request and from the "Terms" link in the footer.
- Pieces you had starred in Showcase are your highlights now, and no longer appear in the gallery below. To have one in both, upload it to both.
- Types, extras and questions for a single type are found on that type's page; the boxes on the overview list what several types share.
- GIFs uploaded before this version were stored as a still picture. Upload them again to see them move.

## 1.4.1

- Block a sender from any commission: the block card was only on new requests and on declined or cancelled commissions
- The cards on the board have tick boxes, like the rows of the list, for deleting or blocking several at once
- Fixed: the highlight of the last row in the list poked out of the rounded corners

## 1.4.0

Different kinds of work side by side, a waitlist for each type, and a lot more against spam.

**For visitors and clients**

- A full type has its own waitlist: join it from the home page or the request form, and hear when that one has room
- In a queue, your place in line is shown, and when it is your turn the slot is held for you, with a link in your email
- Types can say "Price on request": you send your request, and the price is agreed before any work begins

**For artists**

- **Stages for each kind of work.** Give some commission types a set of stages of their own (drawings and 3D models, say). Each commission shows its type's stages on the board, the tracking page, in emails and on the stream
- Up to five working stages; the two new ones are off until you switch them on
- **Start from a kind of work** can add a kind next to what you offer, with its own types, stages and questions
- Settings has a **What you offer** tab for types, extras, questions and stages
- **Price on request** for a type: no price is shown, and you set it on the commission once agreed
- **When a slot frees up**, choose first come, first served (everyone waiting is emailed at once) or a queue (the first in line gets the slot held for as many hours as you set)
- **Colours from the picture**: one button makes light and dark colours that go with your background pictures
- Status emails can use `{stage}`, the stage's name as you named it
- Updating cleans up old builds on the server, and logs can no longer fill the disk

**Against spam**

- New requests that look suspicious are marked with the reason, and never take a slot
- A form sent within three seconds of being opened is dropped
- New rules under Settings -> Spam protection: a request takes a slot only once you accept it, a limit of unanswered requests per person, and a guard that makes requests confirm by email for six hours when they pour in
- A place on the waitlist only counts once it is confirmed from the inbox, and the spam check covers the waitlist too
- A slot held in the queue can be passed on to the next in line
- Blocked senders cannot join the waitlist

**Fixed**

- Saving a type with its slots left empty made it show as "Full". Empty means no limit again, and types saved that way are put right when you update

**Good to know when updating**

- Types, extras, questions and stages moved from General to the new What you offer tab.
- Your stages become your one set of stages; nothing changes until you add a second.
- The standard wording of the status emails for the working stages changed. Emails you wrote yourself stay as they are.
- If requests must be confirmed by email on your site, joining the waitlist now needs confirming too. People already on it stay on it.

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
