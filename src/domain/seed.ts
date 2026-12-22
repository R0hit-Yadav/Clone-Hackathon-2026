import type { Activity, Comment, Issue, IssueType, Priority, StatusId, WorkspaceData } from './types';

const members = [
  { id: 'u_rohit', name: 'Rohit Yadav', initials: 'RY', color: '#1d7afc', role: 'Software Engineer' },
  { id: 'u_krina', name: 'Krina Limbachiya', initials: 'KL', color: '#c9372c', role: 'Project Manager' },
  { id: 'u_dev', name: 'Dev Patel', initials: 'DP', color: '#22a06b', role: 'Senior Blockchain Developer' },
  { id: 'u_khushi', name: 'Khushi Jani', initials: 'KJ', color: '#8f7ee7', role: 'QA Engineer' },
  { id: 'u_yash', name: 'Yash Parekh', initials: 'YP', color: '#e2b203', role: 'DevOps Engineer' },
];

const labels = [
  { id: 'l_frontend', name: 'frontend', color: '#1d7afc' },
  { id: 'l_backend', name: 'backend', color: '#22a06b' },
  { id: 'l_chain', name: 'blockchain', color: '#6cc3e0' },
  { id: 'l_devops', name: 'devops', color: '#8590a2' },
  { id: 'l_learning', name: 'learning', color: '#8f7ee7' },
  { id: 'l_customer', name: 'client-reported', color: '#c9372c' },
];

const epics = [
  { id: 'e_nodes', name: 'Blockchain node setup', color: '#6cc3e0' },
  { id: 'e_payments', name: 'Wallet & UPI payments', color: '#22a06b' },
  { id: 'e_support', name: 'Production support', color: '#e2b203' },
  { id: 'e_training', name: 'Training & KT', color: '#8f7ee7' },
];

// [title, type, status, priority, assignee, reporter, labels, epic, points, description]
type Row = [string, IssueType, StatusId, Priority, string | null, string, string[], string | null, number | null, string];

const rows: Row[] = [
  ['Wallet balance shows 0 MATIC on dashboard when our RPC node is lagging', 'bug', 'in_progress', 1, 'u_rohit', 'u_khushi', ['l_frontend', 'l_chain', 'l_customer'], 'e_payments', 2,
    'Steps to reproduce:\n1. Login on UAT with the test user\n2. Open Wallet > Overview right after the Sunday deployment\n3. Balance shows 0 MATIC for around 20 minutes, then corrects itself\n\nExpected: show the last known balance with a “syncing” note instead of 0.'],
  ['Set up Polygon full node on AWS Mumbai region (ap-south-1)', 'story', 'in_progress', 2, 'u_yash', 'u_krina', ['l_devops', 'l_chain'], 'e_nodes', 8,
    'Client wants their own node instead of the paid RPC provider.\n\nAcceptance criteria\n- Node fully synced and reachable only from our VPC\n- Snapshot restore documented in Confluence\n- Monthly cost estimate shared with Krina before approval'],
  ['Transaction history export to Excel for client finance team', 'story', 'todo', 3, 'u_dev', 'u_krina', ['l_frontend', 'l_backend'], 'e_payments', 5,
    'Finance team does monthly reconciliation manually. Columns: date, txn hash, from, to, amount, gas fee, status. Max 10,000 rows per export.'],
  ['UPI payment marked success in app but still pending in bank statement', 'bug', 'todo', 1, 'u_dev', 'u_khushi', ['l_backend', 'l_customer'], 'e_payments', 3,
    'Reported by client support for 14 users since Monday. App shows success as soon as the intent returns, but the gateway callback has not arrived yet.'],
  ['Learning: Solidity basics and ERC-20 token contract', 'task', 'todo', 3, 'u_rohit', 'u_krina', ['l_learning', 'l_chain'], 'e_training', 5,
    'Complete the internal course before the next sprint. Deploy a sample ERC-20 on Amoy testnet and share the contract address in the team group.'],
  ['Gas fee estimate screen as per new Figma from client', 'story', 'in_review', 3, 'u_rohit', 'u_krina', ['l_frontend'], 'e_payments', 5,
    'Show slow / standard / fast options with time estimate. Refresh every 15 seconds. Figma link is in the sprint planning notes.'],
  ['Node health check cron sends duplicate alerts on Teams channel', 'bug', 'in_progress', 2, 'u_yash', 'u_yash', ['l_devops'], 'e_nodes', 3,
    'Every alert comes twice since the last scaling change. Looks like the cron is running on both pods.'],
  ['Resend OTP button stays disabled after timer ends on Android Chrome', 'bug', 'todo', 2, 'u_rohit', 'u_khushi', ['l_frontend', 'l_customer'], 'e_support', 2,
    'Timer reaches 00:00 but the button does not enable when the tab was in background. Reproducible on Android 13 / 14.'],
  ['Fix SonarQube critical issues before code freeze', 'task', 'done', 3, 'u_rohit', 'u_krina', ['l_frontend'], 'e_support', 1, ''],
  ['VAPT finding: stored XSS in admin remarks field', 'bug', 'done', 1, 'u_dev', 'u_khushi', ['l_backend', 'l_customer'], 'e_support', 2, ''],
  ['Upgrade Geth node from 1.13 to 1.14 on staging', 'task', 'in_progress', 3, 'u_yash', 'u_dev', ['l_devops', 'l_chain'], 'e_nodes', 8,
    'Take EBS snapshot first. Upgrade staging, run the regression suite for 48 hours, then plan production in the Saturday maintenance window.'],
  ['KT session for new joiners on smart contract deployment flow', 'task', 'todo', 3, 'u_dev', 'u_krina', ['l_learning'], 'e_training', 3, ''],
  ['Clean up unused npm packages from admin portal', 'task', 'todo', 5, null, 'u_rohit', ['l_frontend'], null, 3, ''],
  ['Dashboard numbers not matching between web and mobile app', 'bug', 'in_review', 3, 'u_rohit', 'u_khushi', ['l_frontend', 'l_customer'], 'e_support', 1,
    'Web counts transactions in IST, mobile in UTC. Both should use IST as per the client.'],
  ['Prepare sprint demo for client call (Friday 11 AM IST)', 'task', 'done', 4, 'u_krina', 'u_krina', [], null, 1, ''],
  ['Session timeout logs user out while a transaction is in progress', 'bug', 'in_review', 2, 'u_khushi', 'u_khushi', ['l_frontend'], 'e_payments', 1, ''],
  ['Write test cases for wallet transfer flow in TestRail', 'task', 'todo', 3, 'u_khushi', 'u_krina', ['l_backend'], 'e_payments', 3, ''],
  ['Block explorer link opens Etherscan instead of Polygonscan', 'bug', 'todo', 2, 'u_dev', 'u_khushi', ['l_frontend', 'l_customer'], 'e_payments', 2,
    'Chain id check is missing in the explorer URL helper. Client noticed it during the demo.'],
  ['Loader on transaction history list (client feedback)', 'task', 'done', 4, 'u_rohit', 'u_krina', ['l_frontend'], 'e_payments', 1, ''],
  ['Hyperledger Fabric POC for supply chain prospect', 'story', 'todo', 4, null, 'u_krina', ['l_chain', 'l_learning'], 'e_training', 8, ''],
  ['Contract deployment failing on Amoy testnet: nonce too low', 'bug', 'in_progress', 1, 'u_dev', 'u_yash', ['l_chain', 'l_customer'], 'e_nodes', 2, ''],
  ['Reduce admin portal bundle size (Lighthouse score 54)', 'task', 'todo', 3, 'u_rohit', 'u_rohit', ['l_frontend'], null, 5,
    'Main bundle is 1.2 MB. Lazy-load the charts library and the PDF export, remove moment.js.'],
  ['Add Hindi and Gujarati language support in wallet app', 'story', 'done', 3, 'u_rohit', 'u_krina', ['l_frontend'], 'e_payments', 3, ''],
  ['Grafana dashboard for node block height and peer count', 'task', 'done', 3, 'u_yash', 'u_dev', ['l_devops', 'l_chain'], 'e_nodes', 2, ''],
  ['Archive node storage plan: 4 TB EBS vs self-hosted server', 'story', 'todo', 4, null, 'u_krina', ['l_devops'], 'e_nodes', 13, ''],
  ['Rate-limit public RPC endpoint after 10x traffic spike', 'task', 'in_review', 2, 'u_yash', 'u_dev', ['l_devops', 'l_backend'], 'e_nodes', 2, ''],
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
  c('cm_1', 'iss_001', 'u_khushi', 'Reproducible on UAT also. Client raised it in the morning stand-up, they want an ETA by EOD.', 26 * hour);
  c('cm_2', 'iss_001', 'u_rohit', 'Root cause: we read the balance from our own node, which is ~40 blocks behind after the restart. Falling back to the secondary RPC when lag is more than 10 blocks. PR raised, please review.', 5 * hour);
  c('cm_3', 'iss_002', 'u_yash', 'Instance is up (m6i.2xlarge, 2 TB gp3). Snapshot sync is running, should catch up by tomorrow morning.', 3 * day);
  c('cm_4', 'iss_002', 'u_krina', 'Please share the cost estimate before Thursday, I need to take approval from the client side.', 2 * day);
  c('cm_5', 'iss_004', 'u_dev', 'Gateway callback is coming after our 30 sec timeout, so status never gets updated. Adding a reconciliation job every 5 min.', 9 * hour);
  c('cm_6', 'iss_007', 'u_yash', 'Fixed. Cron was running on both pods, moved it to a single Kubernetes CronJob.', 4 * hour);
  c('cm_7', 'iss_021', 'u_dev', 'Two Jenkins jobs were deploying in parallel. Added a lock, will verify on Amoy and update here.', 7 * hour);

  activity.sort((a, b) => a.at - b.at);
  return {
    projectKey: 'SETU',
    projectName: 'ChainSetu Platform',
    currentUserId: 'u_rohit',
    nextNumber: 101 + rows.length,
    issues, members, labels, epics, comments, activity,
  };
}
