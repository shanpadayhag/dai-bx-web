type StoredItem = {
  what: string;
  why: string;
  keptFor: string;
  recordedAs: readonly string[];
};

type ServiceProvider = {
  name: string;
  role: string;
  recordedAs: string;
};

type NoticeCookie = {
  name: string;
  purpose: string;
  lasts: string;
};

export const PRIVACY_NOTICE_UPDATED_ON = '5 January 2027';

export const storedItems: readonly StoredItem[] = [
  {
    what: 'Your account number, name and email, copied from Accounts when you sign in',
    why: 'To know whose data this is and to show who is signed in',
    keptFor: 'Until you delete your account',
    recordedAs: ['Account id, name and email, copied from Accounts'],
  },
  {
    what: 'Your settings: colors, working hours, time zone and which notifications you want',
    why: 'To make DaiBX look and work the way you chose',
    keptFor: 'Until you change them or delete your account',
    recordedAs: ['Display and planning settings'],
  },
  {
    what: 'Your tasks, groups and categories: names, dates, estimates and order',
    why: 'To keep your task list',
    keptFor: 'Until you delete them or your account',
    recordedAs: ['Tasks, task groups and categories'],
  },
  {
    what: 'Your boards: lists, cards, notes, properties, archived cards and where each card has been',
    why: 'To keep your board, and to let you undo a move',
    keptFor: 'Until you delete them or your account',
    recordedAs: ['The board'],
  },
  {
    what: 'Your calendar: events, times and repeats, and when you started and finished a task or card',
    why: 'To keep your calendar and show where your time went',
    keptFor: 'Until you delete them or your account',
    recordedAs: ['The calendar', 'Time tracking'],
  },
  {
    what: 'Your activity: what you started, finished, moved and planned, and when',
    why: 'To show your day on Today and Activity',
    keptFor: 'Until you delete your account',
    recordedAs: ['Activity'],
  },
  {
    what: 'Your schedules, what each card does by itself, and a log of each run',
    why: 'To move and create things when you asked for it',
    keptFor: 'Until you delete them or your account',
    recordedAs: ['Card schedules, card triggers and group schedules, with a log of each run'],
  },
  {
    what: 'Devices you turned notifications on for: a name, a time zone, and the address and keys your browser gave us. Also which notification went to which device',
    why: 'To reach that device, once per notification',
    keptFor:
      'Until you turn them off, sign out there, or delete your account. The record of what was sent goes after 2 days',
    recordedAs: ['Notification devices', 'Notification switches and notification deliveries'],
  },
  {
    what: 'Your sign-in session: when it started and was last used, the IP address and browser, and the sign-in proof Accounts gave us',
    why: 'To keep you signed in, and to sign you out properly',
    keptFor:
      'Until you sign out, leave it unused for 7 days, or 30 days pass. Then it is deleted within a day',
    recordedAs: ['Sessions'],
  },
  {
    what: 'A sign-in that isn’t finished, and the numbers of messages Accounts sent us',
    why: 'To check that the sign-in that comes back is the one you started, and to act on each message once',
    keptFor: '10 minutes for a sign-in and a day for a message, then deleted within a day',
    recordedAs: ['Sign-in requests', 'Back-channel message ids from Accounts'],
  },
  {
    what: 'A count of your changes, test notifications and crash reports',
    why: 'To stop someone from overloading DaiBX',
    keptFor: 'About a day after the count ends',
    recordedAs: ['Throttle counters, keyed by account'],
  },
  {
    what: 'A security log: sign-ins, sign-outs, refused sign-ins and deletions, with the time, IP address and browser. It carries a random number instead of your name, email or account number',
    why: 'To notice and look into attacks',
    keptFor: '12 months, even if you delete your account. By then nothing links the number to you',
    recordedAs: ['Security log'],
  },
  {
    what: 'A backup of everything you wrote, every night, encrypted before it is stored. Your sessions, devices and counts aren’t in it',
    why: 'To bring your data back if the database is ever lost',
    keptFor: '14 days, then deleted within a day, even if you delete your account',
    recordedAs: ['Nightly backup'],
  },
  {
    what: 'Technical logs of requests: which part of DaiBX was asked, how long it took and whether it worked. If a page breaks, your browser reports which page and where in our code. That report never holds what you wrote, and we don’t keep whose browser sent it',
    why: 'To find and fix faults',
    keptFor: 'Up to 90 days',
    recordedAs: ['Technical logs', 'Crash reports'],
  },
];

export const serviceProviders: readonly ServiceProvider[] = [
  { name: 'Supabase', role: 'keeps the database, in Singapore', recordedAs: 'Supabase' },
  {
    name: 'Amazon Web Services',
    role: 'runs the server and keeps its logs, in Singapore',
    recordedAs: 'AWS Lambda',
  },
  {
    name: 'Vercel',
    role: 'delivers the pages and passes on your requests, from the location nearest you',
    recordedAs: 'Vercel',
  },
  {
    name: 'Cloudflare',
    role: 'keeps the encrypted backups, in the Asia-Pacific region, and has no key to open them',
    recordedAs: 'Cloudflare R2',
  },
  {
    name: 'GitHub',
    role: 'makes the nightly backup on a machine that is thrown away afterwards, and keeps no copy',
    recordedAs: 'GitHub Actions',
  },
  {
    name: 'Apple, Google, Mozilla or Microsoft',
    role: 'delivers notifications if you turn them on. It depends on your browser, and the text is encrypted so they can’t read it',
    recordedAs: 'Browser push services',
  },
];

export const noticeCookies: readonly NoticeCookie[] = [
  { name: '__Host-daibx_access', purpose: 'It proves you’re signed in', lasts: '15 minutes' },
  {
    name: '__Host-daibx_refresh',
    purpose: 'It renews that proof while you’re signed in',
    lasts: 'up to 30 days',
  },
  {
    name: '__Host-daibx_sign_in',
    purpose: 'It ties your return from Accounts to this browser',
    lasts: '10 minutes',
  },
];
