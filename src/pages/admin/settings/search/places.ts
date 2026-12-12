/**
 * Everything the search on the Settings page can find. `card` is the heading of the card it lives on, exactly as
 * shown (the search finds the card on the page by it); `name` is a setting inside that card, when the result is
 * about one setting rather than the whole card. `words` are other words people might search for.
 * tests/settings-search.test.ts checks that each tab and card heading here still exists.
 */
export interface Place {
  tab: string
  card: string
  name?: string
  words: string
}

export const PLACES: Place[] = [
  // General
  { tab: 'general', card: 'Availability', words: 'open closed commissions queue home page status' },
  { tab: 'general', card: 'Time off', words: 'away holiday vacation break pause leave due dates' },
  { tab: 'general', card: 'Slots and waitlist', words: 'slots limit at once full waitlist hold queue' },
  { tab: 'general', card: 'Slots and waitlist', name: 'Waitlist', words: 'waiting list email when open' },
  { tab: 'general', card: 'Deposit, changes and receipts', words: 'deposit upfront revisions rounds receipt' },
  { tab: 'general', card: 'Deposit, changes and receipts', name: 'Tips', words: 'tip gratuity extra pay' },
  {
    tab: 'general',
    card: 'Deposit, changes and receipts',
    name: 'Another way to pay',
    words: 'payment method alternative',
  },
  { tab: 'general', card: 'Calendar link', words: 'calendar due dates google ical ics outlook iphone feed' },

  // What you offer
  {
    tab: 'offers',
    card: 'Commission types',
    words: 'types prices price on request offers products menu examples ship physical',
  },
  { tab: 'offers', card: 'Shared extras', words: 'extras addons add-ons upgrades background character commercial' },
  { tab: 'offers', card: 'Shared questions', words: 'questions request form fields ask brief' },
  { tab: 'offers', card: 'Stages', words: 'stages steps process progress workflow sketch lineart' },
  { tab: 'offers', card: 'Start from a kind of work', words: 'template example vtuber voice acting setup' },

  // Your page
  { tab: 'page', card: 'Your page', words: 'artist name contact heading tagline about profile' },
  { tab: 'page', card: 'Your page', name: 'Terms', words: 'terms of service tos rules conditions' },
  { tab: 'page', card: 'Your page', name: 'Currency', words: 'money euro dollar usd eur gbp' },
  { tab: 'page', card: 'Your page', name: 'PayPal.me username', words: 'paypal me link payment' },
  { tab: 'page', card: 'Your page', name: 'Watermark text', words: 'watermark protect pictures' },
  { tab: 'page', card: 'Where your "about" text goes', words: 'about layout place width panel' },
  {
    tab: 'page',
    card: 'Link buttons',
    words:
      'links socials social media buttons icons logo twitter instagram youtube twitch tiktok bluesky shop tip kofi',
  },
  { tab: 'page', card: 'Example card on your home page', words: 'demo example card stage tag' },
  { tab: 'page', card: 'Usage rights', words: 'licence license rights personal commercial use' },
  { tab: 'page', card: '7TV emotes', words: 'emotes emoji seventv twitch chat suggest' },
  { tab: 'page', card: 'Languages', words: 'language translate translation german english locale' },
  { tab: 'page', card: 'Status badge', words: 'badge open closed image embed link share' },

  // Appearance
  { tab: 'appearance', card: 'Colours', words: 'colors theme themes palette accent' },
  { tab: 'appearance', card: 'Colours', name: 'Light or dark', words: 'dark mode light mode scheme night' },
  { tab: 'appearance', card: 'Colours', name: 'Accent colour', words: 'accent color main colour' },
  { tab: 'appearance', card: 'Colours', name: 'Preview', words: 'preview see look phone computer' },
  { tab: 'appearance', card: 'Shapes', words: 'corners round rounded square buttons panels pill style' },
  { tab: 'appearance', card: 'Fonts', words: 'font typeface typography lettering text headings upload own file' },
  { tab: 'appearance', card: 'Home page', words: 'glow hero top header' },
  { tab: 'appearance', card: 'Background picture', words: 'background backdrop wallpaper image picture' },
  {
    tab: 'appearance',
    card: 'Background picture',
    name: 'Zoom and rotate',
    words: 'zoom rotate turn angle size blur soften frosted panels still',
  },
  { tab: 'appearance', card: 'App icon', words: 'icon favicon logo home screen tab bookmark' },

  // Loyalty card
  {
    tab: 'loyalty',
    card: 'Your cards',
    words: 'several cards card types more cards add a card delete business independent clients standard',
  },
  { tab: 'loyalty', card: 'Loyalty card', words: 'loyalty points stamps stamp card earn collect' },
  { tab: 'loyalty', card: 'Rewards', words: 'reward rewards discount percent off free gift' },
  { tab: 'loyalty', card: 'How it looks', words: 'stamp look design picture card style' },

  // Connections
  { tab: 'connections', card: 'Email', words: 'email mail smtp server sending address inbox' },
  { tab: 'connections', card: 'PayPal payments', words: 'paypal payments pay money sandbox' },
  { tab: 'connections', card: 'Card payments (Stripe)', words: 'stripe card credit apple pay google pay payments' },
  { tab: 'connections', card: 'Spam check', words: 'captcha turnstile cloudflare bots spam' },
  { tab: 'connections', card: 'Discord notifications', words: 'discord webhook channel notify notifications' },

  // Emails
  { tab: 'emails', card: 'Email notifications', words: 'email notify notifications clients updates' },
  { tab: 'emails', card: 'Email texts', words: 'email texts templates wording messages write' },

  // Spam protection
  { tab: 'spam', card: 'Keeping spam from doing harm', words: 'spam slots accept unanswered requests limit flood' },
  { tab: 'spam', card: 'Spam protection', words: 'spam confirm confirmation email captcha' },
  { tab: 'spam', card: 'Spam protection', name: 'Blocked senders', words: 'block blocked ban senders address' },

  // Accounts
  { tab: 'accounts', card: 'Accounts', words: 'accounts users helpers assistant password login team' },
  { tab: 'accounts', card: 'Two-step login', words: '2fa two factor authenticator code security' },
  { tab: 'accounts', card: 'Sessions', words: 'sessions logged in devices sign out log out security' },

  // Your data
  { tab: 'data', card: 'Download your data', words: 'backup export download zip save data' },
  { tab: 'data', card: 'Import commissions', words: 'import csv excel spreadsheet sheets upload' },

  // What's new
  { tab: 'news', card: "What's new", words: 'news update updates version changelog release' },
]
