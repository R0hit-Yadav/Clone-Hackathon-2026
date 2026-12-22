import type { Activity, Comment, Issue, IssueType, Priority, StatusId, WorkspaceData } from './types';

const members = [
  { id: 'u_rohit', name: 'Rohit Yadav', initials: 'RY', color: '#1d7afc', role: 'Frontend Engineer' },
  { id: 'u_priya', name: 'Priya Nair', initials: 'PN', color: '#c9372c', role: 'Product Manager' },
  { id: 'u_daniel', name: 'Daniel Okoye', initials: 'DO', color: '#22a06b', role: 'Backend Engineer' },
  { id: 'u_mei', name: 'Mei Tanaka', initials: 'MT', color: '#8f7ee7', role: 'Product Designer' },
  { id: 'u_lucas', name: 'Lucas Ferreira', initials: 'LF', color: '#e2b203', role: 'QA Engineer' },
  { id: 'u_aisha', name: 'Aisha Rahman', initials: 'AR', color: '#6cc3e0', role: 'Mobile Engineer' },
];

const labels = [
  { id: 'l_frontend', name: 'frontend', color: '#1d7afc' },
  { id: 'l_backend', name: 'backend', color: '#22a06b' },
  { id: 'l_mobile', name: 'mobile', color: '#6cc3e0' },
  { id: 'l_design', name: 'design', color: '#8f7ee7' },
  { id: 'l_debt', name: 'tech-debt', color: '#8590a2' },
  { id: 'l_customer', name: 'customer-reported', color: '#c9372c' },
];

const epics = [
  { id: 'e_checkout', name: 'One-page checkout', color: '#8f7ee7' },
  { id: 'e_payments', name: 'Wallet payments', color: '#22a06b' },
  { id: 'e_tracking', name: 'Order tracking', color: '#e2b203' },
  { id: 'e_a11y', name: 'Accessibility audit', color: '#1d7afc' },
];

// [title, type, status, priority, assignee, reporter, labels, epic, points, description]
type Row = [string, IssueType, StatusId, Priority, string | null, string, string[], string | null, number | null, string];

const rows: Row[] = [
  ['Apple Pay button is cut off on Safari 17 when the cart has a coupon', 'bug', 'in_progress', 1, 'u_rohit', 'u_lucas', ['l_frontend', 'l_customer'], 'e_payments', 2,
    'Steps to reproduce:\n1. Add any item and apply code SPRING10\n2. Open checkout in Safari 17.2 (macOS)\n3. The wallet row wraps and the Apple Pay button is clipped at 280px\n\nExpected: buttons stack below 360px container width.'],
  ['Merge shipping and payment steps into a single page', 'story', 'in_progress', 2, 'u_rohit', 'u_priya', ['l_frontend', 'l_design'], 'e_checkout', 8,
    'As a returning customer I want to enter shipping and payment on one screen so I can finish checkout faster.\n\nAcceptance criteria\n- Address and card sections are visible together on ≥ 1024px\n- Sections collapse to an accordion under 768px\n- Validation runs per section, not on submit only'],
  ['Address autocomplete for the shipping form', 'story', 'todo', 3, 'u_mei', 'u_priya', ['l_frontend'], 'e_checkout', 5,
    'Suggest addresses after 3 characters. Keyboard: ↑/↓ to move, Enter to pick, Esc to close. Manual entry must remain possible.'],
  ['Promo code still accepted after its expiry date', 'bug', 'todo', 1, 'u_daniel', 'u_lucas', ['l_backend', 'l_customer'], 'e_checkout', 3,
    'Code WINTER25 expired on 30 Nov but /api/cart/apply-promo still returns 200. Validate expiry server-side in UTC.'],
  ['Add Google Pay on Android web', 'story', 'todo', 2, 'u_aisha', 'u_priya', ['l_mobile', 'l_frontend'], 'e_payments', 5, ''],
  ['Order status timeline on the order details page', 'story', 'in_review', 3, 'u_mei', 'u_priya', ['l_design', 'l_frontend'], 'e_tracking', 5,
    'Placed → Packed → Shipped → Out for delivery → Delivered, with timestamps. Show carrier link when available.'],
  ['Carrier webhook retries create duplicate tracking events', 'bug', 'in_progress', 2, 'u_daniel', 'u_daniel', ['l_backend'], 'e_tracking', 3,
    'Idempotency key is not persisted when the first attempt times out. Store event id before acknowledging.'],
  ['Card number field does not announce errors to screen readers', 'bug', 'todo', 2, 'u_rohit', 'u_mei', ['l_frontend'], 'e_a11y', 2,
    'Errors appear visually but aria-describedby is missing. VoiceOver reads nothing after an invalid number.'],
  ['Focus is lost after closing the edit-address modal', 'bug', 'done', 3, 'u_rohit', 'u_lucas', ['l_frontend'], 'e_a11y', 1, ''],
  ['Colour contrast of disabled buttons below 3:1', 'task', 'done', 4, 'u_mei', 'u_mei', ['l_design'], 'e_a11y', 1, ''],
  ['Migrate cart service to the v3 pricing API', 'task', 'in_progress', 3, 'u_daniel', 'u_daniel', ['l_backend', 'l_debt'], null, 8,
    'v2 is deprecated on 31 Jan. Feature flag: cart_pricing_v3. Roll out 5% → 50% → 100%.'],
  ['Push notification when the order is out for delivery', 'story', 'todo', 3, 'u_aisha', 'u_priya', ['l_mobile'], 'e_tracking', 3, ''],
  ['Remove legacy jQuery from the cart drawer', 'task', 'todo', 5, null, 'u_rohit', ['l_frontend', 'l_debt'], null, 3, ''],
  ['Saved cards list shows expired cards first', 'bug', 'in_review', 3, 'u_rohit', 'u_lucas', ['l_frontend'], 'e_payments', 1, 'Sort by last used, expired cards last and greyed out.'],
  ['Design empty state for “no orders yet”', 'task', 'done', 4, 'u_mei', 'u_priya', ['l_design'], 'e_tracking', 1, ''],
  ['Keyboard trap inside the coupon tooltip', 'bug', 'in_review', 2, 'u_lucas', 'u_lucas', ['l_frontend'], 'e_a11y', 1, ''],
  ['Write contract tests for the payments gateway', 'task', 'todo', 3, 'u_lucas', 'u_daniel', ['l_backend'], 'e_payments', 3, ''],
  ['Estimated delivery date is off by one day across timezones', 'bug', 'todo', 2, 'u_daniel', 'u_priya', ['l_backend', 'l_customer'], 'e_tracking', 2,
    'Customers in UTC−5 see Thursday instead of Friday. Compute in the warehouse timezone and format on the client.'],
  ['Skeleton loaders for the order history list', 'task', 'done', 4, 'u_rohit', 'u_mei', ['l_frontend'], 'e_tracking', 1, ''],
  ['Guest checkout: offer account creation after purchase', 'story', 'todo', 4, null, 'u_priya', ['l_frontend'], 'e_checkout', 3, ''],
  ['3-D Secure challenge opens behind the iOS keyboard', 'bug', 'in_progress', 1, 'u_aisha', 'u_lucas', ['l_mobile', 'l_customer'], 'e_payments', 2, ''],
  ['Reduce checkout bundle size below 180 kB', 'task', 'todo', 3, 'u_rohit', 'u_rohit', ['l_frontend', 'l_debt'], 'e_checkout', 5, 'Currently 241 kB gzip. Split the address autocomplete and lazy-load wallet SDKs.'],
  ['Add “Reorder” button to past orders', 'story', 'done', 3, 'u_aisha', 'u_priya', ['l_mobile', 'l_frontend'], 'e_tracking', 3, ''],
  ['Audit tab order on the payment step', 'task', 'done', 3, 'u_lucas', 'u_mei', ['l_frontend'], 'e_a11y', 2, ''],
  ['Support split shipping for mixed-availability carts', 'story', 'todo', 4, null, 'u_priya', ['l_backend'], 'e_checkout', 13, ''],
  ['Rate-limit the promo code endpoint', 'task', 'in_review', 2, 'u_daniel', 'u_daniel', ['l_backend'], 'e_checkout', 2, ''],
];

/** Deterministic seed so screenshots and tests are reproducible. */
export function createSeed(now = Date.UTC(2026, 11, 22, 9, 30, 0)): WorkspaceData {
  const issues: Record<string, Issue> = {};
  const activity: Activity[] = [];
  const hour = 3_600_000;
  const day = 24 * hour;
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

  rows.forEach(([title, type, status, priority, assigneeId, reporterId, labelIds, epicId, points, description], i) => {
    const id = `iss_${String(i + 1).padStart(3, '0')}`;
    const createdAt = now - (rows.length - i) * day * 0.6 - (i % 5) * hour;
    const updatedAt = Math.min(now - (i % 7) * hour * 5, createdAt + day * (1 + (i % 4)));
    const due = i % 4 === 1 ? iso(now + (i - 10) * day * 0.5) : null;
    issues[id] = {
      id, number: 101 + i, type, title, description, status, priority, assigneeId, reporterId, labelIds, epicId, points,
      dueDate: due, sortOrder: (i + 1) * 1000, createdAt, updatedAt,
    };
    activity.push({ id: `act_${id}_c`, issueId: id, actorId: reporterId, at: createdAt, kind: 'created' });
    if (status !== 'todo') {
      activity.push({ id: `act_${id}_s`, issueId: id, actorId: assigneeId ?? reporterId, at: updatedAt, kind: 'field', field: 'status', from: 'todo', to: status });
    }
  });

  const comments: Record<string, Comment> = {};
  const c = (id: string, issueId: string, authorId: string, body: string, ago: number) => {
    comments[id] = { id, issueId, authorId, body, createdAt: now - ago, editedAt: null };
  };
  c('cm_1', 'iss_001', 'u_lucas', 'Also reproducible on iPad Safari in split view. Screenshot attached in the QA channel.', 26 * hour);
  c('cm_2', 'iss_001', 'u_rohit', 'Found it: the wallet row has a fixed min-width. Switching to a wrapping flex row with a 360px container query.', 5 * hour);
  c('cm_3', 'iss_002', 'u_mei', 'Final layout is in the design file, page “Checkout v2 / desktop”. Accordion spec is on the mobile page.', 3 * day);
  c('cm_4', 'iss_002', 'u_priya', 'Let’s keep the order summary sticky on desktop — it was the top request in the last survey.', 2 * day);
  c('cm_5', 'iss_004', 'u_daniel', 'Confirmed. Expiry is compared in local server time. Fix is small, picking it up after the pricing migration.', 9 * hour);
  c('cm_6', 'iss_007', 'u_daniel', 'Patch is up. Duplicate rate went from 2.1% to 0 on staging over 24h.', 4 * hour);
  c('cm_7', 'iss_021', 'u_aisha', 'Only happens on iOS 17.1 with the custom keyboard extension. Moving the challenge into a sheet fixes it.', 7 * hour);

  activity.sort((a, b) => a.at - b.at);
  return {
    projectKey: 'HBR',
    projectName: 'Harbor Checkout',
    currentUserId: 'u_rohit',
    nextNumber: 101 + rows.length,
    issues, members, labels, epics, comments, activity,
  };
}
