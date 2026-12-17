// Counts completed Full Tank Club Founding checkouts in Stripe and writes spots.json.
// Runs in GitHub Actions with a read-only Stripe restricted key (secret STRIPE_SPOTS_KEY).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const KEY = process.env.STRIPE_SPOTS_KEY;
const LINK = 'plink_1Um0AICjWbauo0AYk7BfXEnF'; // $97 Founding payment link
const LIMIT = 100;
if (!KEY) { console.log('STRIPE_SPOTS_KEY secret not added yet, skipping.'); process.exit(0); }

const get = async (path) => {
  const r = await fetch('https://api.stripe.com/v1/' + path, { headers: { Authorization: 'Bearer ' + KEY } });
  if (!r.ok) throw new Error(`Stripe ${r.status} on ${path.split('?')[0]}`);
  return r.json();
};

let taken = 0, after = '';
for (;;) {
  const page = await get(`checkout/sessions?payment_link=${LINK}&status=complete&limit=100${after}`);
  taken += page.data.length;
  if (!page.has_more) break;
  after = '&starting_after=' + page.data.at(-1).id;
}
const link = await get(`payment_links/${LINK}`);
const left = Math.max(0, LIMIT - taken);
const out = { limit: LIMIT, taken, left, open: link.active && left > 0 };

const prev = existsSync('spots.json') ? readFileSync('spots.json', 'utf8') : '';
const next = JSON.stringify(out) + '\n';
if (prev !== next) { writeFileSync('spots.json', next); console.log('Updated:', next.trim()); }
else console.log('No change:', next.trim());
