# Changelog

## 1.2.0

- **Settings → What's new** shows the changes in every version and tells you when there is a newer one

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
