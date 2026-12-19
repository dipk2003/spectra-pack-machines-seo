// Read-only production verification. Never logs credentials, account IDs or lead identities.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { encode } = require('next-auth/jwt');
const { load: loadYaml } = require('js-yaml');
const { followUpDayBounds } = require('../src/lib/follow-up-reminders.ts');

const projectRoot = path.resolve(__dirname, '..');
class VerificationError extends Error {}
const check = (condition, safeMessage) => { if (!condition) throw new VerificationError(safeMessage); };

function parseEnv(source) {
  const text = source.replace(/^\uFEFF/, '').trim();
  if (text.startsWith('{') || text.startsWith('[')) {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return Object.fromEntries(parsed.map(item => item.envVar || item).filter(item => typeof item.key === 'string' && typeof item.value === 'string').map(item => [item.key, item.value]));
    return Object.fromEntries(Object.entries(parsed).filter(([, value]) => typeof value === 'string'));
  }
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z_0-9]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (value.startsWith('"')) {
      const quoted = value.match(/^"((?:\\.|[^"\\])*)"(?:\s*#.*)?$/);
      check(quoted, 'The selected environment file has an invalid quoted value.');
      value = quoted[1].replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    } else if (value.startsWith("'")) {
      const quoted = value.match(/^'([^']*)'(?:\s*#.*)?$/);
      check(quoted, 'The selected environment file has an invalid quoted value.');
      value = quoted[1];
    } else value = value.replace(/\s+#.*$/, '').trim();
    values[match[1]] = value;
  }
  return values;
}

function configuration(args = process.argv.slice(2)) {
  const options = {};
  for (let index = 0; index < args.length; index++) {
    const key = args[index];
    check(['--env', '--origin', '--expected-desktop-version'].includes(key) && args[index + 1], 'Usage: node scripts/verify-followup-live.cjs [--env PATH] [--origin HTTPS_ORIGIN] [--expected-desktop-version VERSION]');
    options[key] = args[++index];
  }
  const workspaceRoot = path.resolve(projectRoot, '..', '..');
  const candidates = options['--env'] ? [path.resolve(options['--env'])] : [
    path.join(process.cwd(), '.tmp', 'render-production.env'),
    path.join(projectRoot, '.tmp', 'render-production.env'),
    path.join(workspaceRoot, '.tmp', 'render-production.env'),
    path.join(process.cwd(), '.tmp', 'render-import.env'),
    path.join(projectRoot, '.tmp', 'render-import.env'),
    path.join(workspaceRoot, '.tmp', 'render-import.env'),
  ];
  const envFile = candidates.find(file => fs.existsSync(file));
  check(!options['--env'] || envFile, 'The explicitly selected environment file does not exist.');
  const env = { ...(envFile ? parseEnv(fs.readFileSync(envFile, 'utf8')) : {}), ...process.env };
  const base = new URL(options['--origin'] || env.CRM_VERIFY_ORIGIN || 'https://spectrapackmachines.com');
  check(base.protocol === 'https:' && !base.username && !base.password && base.pathname === '/' && !base.search && !base.hash, 'Verification requires a plain HTTPS origin.');
  const version = options['--expected-desktop-version'] || env.CRM_EXPECTED_DESKTOP_VERSION || require('../desktop/package.json').version;
  check(/^\d+\.\d+\.\d+$/.test(version), 'Expected desktop version must be a stable semantic version.');
  return { env, origin: base.origin, version, workspaceRoot, envFileFound: Boolean(envFile) };
}

async function request(url, options = {}) {
  try { return await fetch(url, { redirect: 'follow', ...options, signal: AbortSignal.timeout(45_000) }); }
  catch { throw new VerificationError('A verification request timed out or could not connect.'); }
}
async function json(response, safeMessage) {
  try { return await response.json(); }
  catch { throw new VerificationError(safeMessage); }
}
function privateResponse(response) {
  const cache = response.headers.get('cache-control') || '';
  check(/\bprivate\b/i.test(cache) && /\bno-store\b/i.test(cache), 'CRM response is missing private/no-store headers.');
  check(/\bcookie\b/i.test(response.headers.get('vary') || ''), 'CRM response is missing Cookie cache variation.');
  check(/\bnoindex\b/i.test(response.headers.get('x-robots-tag') || ''), 'CRM response is missing noindex.');
}
async function localDigests(file) {
  const sha256 = crypto.createHash('sha256'), sha512 = crypto.createHash('sha512');
  let bytes = 0;
  for await (const chunk of fs.createReadStream(file)) { sha256.update(chunk); sha512.update(chunk); bytes += chunk.length; }
  return { sha256: sha256.digest('hex'), sha512: sha512.digest('base64'), bytes };
}

async function verifyPublic(config, output) {
  const health = await request(`${config.origin}/api/health`);
  check(health.status === 200 && (await json(health, 'Health check did not return JSON.')).status === 'ok', 'Public health check failed.');
  const login = await request(`${config.origin}/admin/login`);
  check(login.status === 200 && /Spectra|sign in|login/i.test(await login.text()), 'Public CRM login page failed.');
  const denied = await request(`${config.origin}/api/crm/follow-ups?mode=startup`, { redirect: 'manual' });
  check(denied.status === 401, 'Anonymous startup follow-up access was not rejected.'); privateResponse(denied);
  output.healthStatus = health.status; output.loginStatus = login.status; output.anonymousStartupStatus = denied.status;

  const manifestResponse = await request(`${config.origin}/downloads/desktop-release.json`);
  check(manifestResponse.status === 200, 'Desktop release manifest is unavailable.');
  const manifest = await json(manifestResponse, 'Desktop release manifest did not return JSON.');
  check(manifest.versionName === config.version, 'Public desktop manifest version differs from the expected release.');
  const setup = `Spectra-CRM-Desktop-${config.version}-x64-Setup.exe`;
  const download = `https://github.com/spectrapackmachines-cloud/Spectrapack-Machines/releases/download/desktop-${config.version}/${setup}`;
  check(manifest.url === download, 'Desktop manifest does not point to the expected organization release installer.');
  check(typeof manifest.sha256 === 'string' && /^[a-f0-9]{64}$/.test(manifest.sha256), 'Desktop manifest SHA-256 is invalid.');
  const feedResponse = await request(`${config.origin}/downloads/desktop/latest.yml`);
  check(feedResponse.status === 200, 'Generic Windows automatic-update feed is unavailable.');
  let feed;
  try { feed = loadYaml(await feedResponse.text()); } catch { throw new VerificationError('Generic Windows update feed is not valid YAML.'); }
  check(feed && feed.version === config.version && feed.path === download, 'Generic update feed version or installer reference differs from the expected release.');
  check(Array.isArray(feed.files) && feed.files.length === 1 && feed.files[0].url === download, 'Generic update feed file reference is invalid.');
  check(typeof feed.sha512 === 'string' && /^[A-Za-z0-9+/]{86}==$/.test(feed.sha512) && Buffer.from(feed.sha512, 'base64').length === 64 && feed.files[0].sha512 === feed.sha512, 'Generic update feed SHA-512 references are invalid.');
  check(Number.isSafeInteger(feed.files[0].size) && feed.files[0].size > 1000, 'Generic update feed installer size is invalid.');
  const installer = await request(download, { method: 'HEAD' });
  check(installer.status === 200, 'Published Windows installer URL is not downloadable.');
  const length = installer.headers.get('content-length');
  if (length) check(Number(length) === feed.files[0].size, 'Published installer size differs from the generic update feed.');
  const blockmap = await request(`${download}.blockmap`, { method: 'HEAD' });
  check(blockmap.status === 200, 'Published Windows installer blockmap URL is unavailable.');
  output.desktopVersion = manifest.versionName; output.genericFeedVersion = feed.version;
  output.installerHeadStatus = installer.status; output.blockmapHeadStatus = blockmap.status;
  output.installerBytes = feed.files[0].size;
  output.sha512MetadataReferencesMatch = true;
  const localSetup = [path.join(projectRoot, 'artifacts', 'desktop', setup), path.join(config.workspaceRoot, 'artifacts', 'desktop', setup)].find(file => fs.existsSync(file));
  output.localInstallerChecksumsVerified = false;
  if (localSetup) {
    const digest = await localDigests(localSetup);
    check(digest.sha256 === manifest.sha256 && digest.sha512 === feed.sha512 && digest.bytes === feed.files[0].size, 'Public release checksums differ from the local built installer.');
    output.localInstallerChecksumsVerified = true;
  } else output.installerChecksumLimitation = 'No local installer found; public metadata and download references checked without downloading the complete installer.';
}

async function expectedFollowUps(db, person, ownerAccess, asOf) {
  const end = new Date(followUpDayBounds(Date.parse(asOf)).end).toISOString();
  const rows = new Map();
  let expected = null, offset = 0;
  for (;;) {
    let query = db.from('leads').select('id,assigned_to,next_follow_up_at,status', { count: 'exact' })
      .not('status', 'in', '(won,lost,spam)').lt('next_follow_up_at', end)
      .order('next_follow_up_at', { ascending: true }).order('id', { ascending: true })
      .range(offset, offset + 499).abortSignal(AbortSignal.timeout(20_000));
    if (!ownerAccess) query = query.eq('assigned_to', person.user_id);
    const { data, error, count } = await query;
    check(!error && Array.isArray(data) && Number.isSafeInteger(count), 'Read-only expected follow-up query failed.');
    check(expected === null || expected === count, 'Follow-up data changed during verification; rerun the read-only check.');
    expected = count;
    for (const row of data) rows.set(row.id, row);
    offset += data.length;
    if (offset >= expected) break;
    check(data.length > 0, 'Read-only expected follow-up query returned an incomplete page.');
  }
  check(rows.size === expected, 'Follow-up data changed during verification; rerun the read-only check.');
  return rows;
}

async function verifyPerson(config, db, person, ownerAccess) {
  const token = await encode({ secret: config.env.NEXTAUTH_SECRET || config.env.AUTH_SECRET, maxAge: 300,
    token: { id: person.user_id, sub: person.user_id, role: person.role, email: person.email || '', name: person.display_name || '' } });
  const response = await request(`${config.origin}/api/crm/follow-ups?mode=startup`, {
    redirect: 'manual', headers: { Cookie: `__Secure-next-auth.session-token=${token}` },
  });
  check(response.status === 200, 'An active CRM account could not read its authenticated startup queue.'); privateResponse(response);
  const value = await json(response, 'Authenticated startup queue did not return JSON.');
  check(value.userId === person.user_id && value.canViewAllLeads === ownerAccess, 'Authenticated startup queue account scope is incorrect.');
  check(value.timeZone === 'Asia/Kolkata' && Number.isFinite(Date.parse(value.asOf)) && Math.abs(Date.parse(value.asOf) - Date.now()) < 600_000, 'Authenticated startup queue server date/time is invalid.');
  check(Array.isArray(value.leads) && value.total === value.leads.length, 'Authenticated startup queue shape/count is invalid.');
  const expected = await expectedFollowUps(db, person, ownerAccess, value.asOf);
  check(value.leads.length === expected.size, 'Authenticated startup queue count differs from the direct permission-scoped database read.');
  const keys = ['assignedTo','assigneeName','company','dueAt','id','machineInterest','name'].sort().join(',');
  const seen = new Set();
  let previousDue = -Infinity, previousId = '', oldOverdue = 0;
  for (const lead of value.leads) {
    check(lead && typeof lead === 'object' && Object.keys(lead).sort().join(',') === keys, 'Authenticated startup response contains unexpected lead fields.');
    check(typeof lead.id === 'string' && !seen.has(lead.id), 'Authenticated startup queue contains invalid/duplicate records.'); seen.add(lead.id);
    const row = expected.get(lead.id), due = Date.parse(lead.dueAt);
    check(row && Number.isFinite(due) && due === Date.parse(row.next_follow_up_at) && lead.assignedTo === (row.assigned_to || ''), 'Authenticated startup queue differs from the current permitted schedule.');
    check(ownerAccess || lead.assignedTo === person.user_id, 'A staff startup queue contains another assignment.');
    check(due > previousDue || due === previousDue && lead.id >= previousId, 'Authenticated startup queue ordering is incorrect.');
    previousDue = due; previousId = lead.id;
    if (due < Date.parse(value.asOf) - 86_400_000) oldOverdue++;
    check(['name','company','machineInterest','assigneeName'].every(key => typeof lead[key] === 'string'), 'Authenticated startup queue display fields are invalid.');
  }
  return { status: response.status, followUps: value.leads.length, overdueMoreThan24Hours: oldOverdue };
}

async function verifyAuthenticated(config, output) {
  const url = config.env.NEXT_PUBLIC_SUPABASE_URL || config.env.SUPABASE_URL;
  const key = config.env.SUPABASE_SECRET_KEY || config.env.SUPABASE_SERVICE_ROLE_KEY || config.env.SUPABASE_SERVICE_KEY || config.env.SUPABASE_SERVICE_ROLE;
  if (!url || !key || !(config.env.NEXTAUTH_SECRET || config.env.AUTH_SECRET)) {
    output.status = 'unverified'; output.reason = 'Server database credentials or auth secret are unavailable.'; return false;
  }
  check(new URL(url).protocol === 'https:', 'The configured database URL must use HTTPS.');
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: people, error } = await db.from('admin_users').select('user_id,role,email,display_name').eq('active', true).abortSignal(AbortSignal.timeout(20_000));
  check(!error && Array.isArray(people), 'Read-only active CRM account lookup failed.');
  const role = person => String(person.role || '').trim().toLowerCase();
  let owner = people.find(person => ['owner','admin','superadmin'].includes(role(person)));
  if (!owner && config.env.ADMIN_EMAIL && config.env.ADMIN_PASSWORD) owner = { user_id: `env-admin:${config.env.ADMIN_EMAIL.trim().toLowerCase()}`, role: 'owner', email: config.env.ADMIN_EMAIL, display_name: config.env.ADMIN_NAME || 'Admin' };
  const staff = people.filter(person => ['staff','sales','employee'].includes(role(person)));
  output.ownersChecked = 0; output.staffChecked = 0; output.staffQueues = [];
  if (owner) { output.ownerQueue = await verifyPerson(config, db, owner, true); output.ownersChecked = 1; }
  for (const person of staff) { output.staffQueues.push(await verifyPerson(config, db, person, false)); output.staffChecked++; }
  if (!owner || !staff.length) {
    output.status = 'unverified'; output.reason = 'Both an active owner/admin and an active staff account are required to verify both scopes.'; return false;
  }
  output.status = 'passed'; output.matchesDirectDatabaseRead = true;
  return true;
}

async function main() {
  const report = { checkedAt: new Date().toISOString(), status: 'running', public: {}, authenticated: {} };
  try {
    const config = configuration(); report.origin = config.origin; report.envFileFound = config.envFileFound;
    await verifyPublic(config, report.public); report.public.status = 'passed';
    const complete = await verifyAuthenticated(config, report.authenticated);
    report.status = complete ? 'passed' : 'incomplete';
    process.exitCode = complete ? 0 : 2;
  } catch (cause) {
    report.status = 'failed';
    report.reason = cause instanceof VerificationError ? cause.message : 'Unexpected verification failure; details omitted to protect credentials and customer data.';
    process.exitCode = 1;
  }
  console.log(JSON.stringify(report, null, 2));
}
if (require.main === module) void main();
module.exports = { parseEnv, configuration };
