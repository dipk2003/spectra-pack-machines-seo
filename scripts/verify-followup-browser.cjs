/**
 * Real Chrome regression coverage for the actual FollowUpAlerts component and hook.
 * Dependencies: npm install --prefix .tmp/followup-browser-tools --no-save playwright-core@1.66.1
 * Run from the repository root: node scripts/verify-followup-browser.cjs
 * This serves a synthetic loopback fixture; it never loads credentials or CRM data.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const esbuild = require('esbuild');
const { chromium } = require(path.resolve('.tmp/followup-browser-tools/node_modules/playwright-core'));

const root = process.cwd();
const output = path.resolve('.tmp/followup-browser-evidence');
const now = Date.parse('2026-12-19T04:30:00.000Z');
const userId = 'fixture-staff';
const overdue = { id: 'fixture-overdue', name: 'Synthetic overdue customer', company: 'Fixture Packaging', machineInterest: 'Web sealer', dueAt: new Date(now - 3 * 86400000).toISOString(), assignedTo: userId, assigneeName: 'Synthetic staff' };
const later = { id: 'fixture-today', name: 'Synthetic afternoon customer', company: 'Fixture Industries', machineInterest: 'L-sealer', dueAt: new Date(now + 3600000).toISOString(), assignedTo: userId, assigneeName: 'Synthetic staff' };

async function bundle() {
  await fs.mkdir(output, { recursive: true });
  await esbuild.build({
    stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import FollowUpAlerts from './src/components/admin/FollowUpAlerts'; import FollowUpWorkspace from './src/components/admin/FollowUpWorkspace'; import MobileAppSettings from './src/components/admin/MobileAppSettings'; import './src/app/globals.css'; const content=location.pathname==='/__settings'?React.createElement(MobileAppSettings):React.createElement(React.Fragment,null,React.createElement(FollowUpAlerts),location.pathname==='/admin/follow-ups'?React.createElement(FollowUpWorkspace,{canManageTeam:window.__fixtureTeam}):null);createRoot(document.getElementById('root')).render(React.createElement(React.StrictMode,null,content));`, resolveDir: root, loader: 'jsx' },
    bundle: true, outfile: path.join(output, 'fixture.js'), platform: 'browser', format: 'iife', jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"development"' },
    loader: { '.module.css': 'local-css', '.woff2': 'dataurl', '.woff': 'dataurl', '.ttf': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl' },
    plugins: [{ name: 'isolated-next-fixture', setup(build) {
      build.onResolve({ filter: /^(next-auth\/react|next\/navigation|next\/link)$/ }, args => ({ path: args.path, namespace: 'next-fixture' }));
      build.onLoad({ filter: /.*/, namespace: 'next-fixture' }, args => ({ loader: 'js', resolveDir: root, contents:
        args.path === 'next-auth/react' ? `export function useSession(){return window.__fixtureSession;}` :
        args.path === 'next/navigation' ? `import {useSyncExternalStore} from 'react';const subscribe=callback=>{window.addEventListener('popstate',callback);return()=>window.removeEventListener('popstate',callback);};const current=()=>location.href;export function usePathname(){return new URL(useSyncExternalStore(subscribe,current)).pathname;}export function useSearchParams(){return new URL(useSyncExternalStore(subscribe,current)).searchParams;}const router={replace(href){history.replaceState({},'',href);window.dispatchEvent(new PopStateEvent('popstate'));}};export function useRouter(){return router;}` :
        `import React from 'react'; export default function Link(props){return React.createElement('a',props);}`
      }));
    } }],
  });
}

async function main() {
  await bundle();
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Isolated CRM follow-up verification</title><link rel="stylesheet" href="/fixture.css"></head><body><main style="padding:24px"><h1>CRM follow-up verification</h1><p>Synthetic records only</p><button type="button" id="background-action">Background action</button></main><div id="root"></div><script src="/fixture.js"></script></body></html>`;
  const server = http.createServer(async (req, res) => {
    if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
    const filename = req.url === '/fixture.js' ? 'fixture.js' : req.url === '/fixture.css' ? 'fixture.css' : null;
    res.writeHead(200, { 'Content-Type': filename ? filename.endsWith('.css') ? 'text/css' : 'application/javascript' : 'text/html' });
    res.end(filename ? await fs.readFile(path.join(output, filename)) : html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const executablePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch({ executablePath, headless: true });
  const findings = [], failures = [], pageErrors = [], consoleErrors = [], consoleWarnings = [];
  let currentScenario = '';
  async function scenario(name, run) {
    if (process.env.FOLLOWUP_BROWSER_FILTER && !name.includes(process.env.FOLLOWUP_BROWSER_FILTER)) return;
    currentScenario = name;
    try { await run(); findings.push({ name, status: 'passed' }); console.log('PASS ' + name); }
    catch (error) { failures.push({ name, message: error.message }); console.error('FAIL ' + name + ': ' + error.message); }
  }
  async function fixture({ width = 1024, team = false, leads = [overdue, later], route = '/admin/mobile', paused = false, native = false, storageBlocked = false, audioBlocked = false, update, nativeVersion = '1.3.0' } = {}) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, timezoneId: 'America/Los_Angeles' });
    const toFullLead = row => ({ ...row, attribution: {}, email: 'synthetic@example.test', phone: '+910000000000', productId: '', categoryId: '', message: 'Synthetic test record', source: 'staff-phone', origin: 'manual', read: true, status: 'new', priority: 'medium', createdBy: userId, creatorName: 'Synthetic staff', nextFollowUpAt: row.dueAt, quotationSentAt: null, assignedAt: new Date(now - 5 * 86400000).toISOString(), firstContactedAt: null, lastContactedAt: null, lastActivityAt: null, estimatedValue: null, createdAt: new Date(now - 5 * 86400000).toISOString(), updatedAt: new Date(now).toISOString() });
    const state = { leads, now, team, status: 200, detailStatus: 200, mismatch: false, offline: false, requests: 0, revision: 'a'.repeat(64), fullRequests: 0, records: new Map(leads.map(row => [row.id, toFullLead(row)])), mutations: [] };
    await context.addInitScript(({ userId, paused, native, storageBlocked, audioBlocked, update, nativeVersion, team }) => {
      window.__fixtureSession = { status: 'authenticated', data: { user: { id: userId, role: 'staff' } } };
      window.__fixtureTeam = team;
      window.__fixtureVisibility = false;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__fixtureVisibility });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__fixtureVisibility ? 'hidden' : 'visible' });
      window.__fixtureAudio = { starts: 0, stops: 0, resumes: 0, suspends: 0 };
      window.__fixtureBlockAudio = audioBlocked;
      window.AudioContext = class {
        state = 'suspended'; currentTime = 0; destination = {};
        resume() { window.__fixtureAudio.resumes++; if(window.__fixtureBlockAudio)return Promise.reject(new DOMException('Synthetic browser autoplay policy', 'NotAllowedError')); this.state = 'running'; return Promise.resolve(); }
        suspend() { this.state = 'suspended'; window.__fixtureAudio.suspends++; return Promise.resolve(); }
        close() { this.state = 'closed'; return Promise.resolve(); }
        createOscillator() { return { frequency: { value: 0 }, connect() {}, disconnect() {}, start() { window.__fixtureAudio.starts++; }, stop() { window.__fixtureAudio.stops++; } }; }
        createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
      };
      if (paused) localStorage.setItem(`spm-follow-up-sound-v1:${userId}`, 'paused');
      if (storageBlocked) { Storage.prototype.getItem = () => { throw new DOMException('Fixture blocked storage', 'SecurityError'); }; Storage.prototype.setItem = () => { throw new DOMException('Fixture blocked storage', 'SecurityError'); }; }
      window.__fixtureNativeRequests = [];
      if (native) window.SpectraCRM = { state: { deviceId: 'synthetic-device', version: nativeVersion, foreground: true, notifications: true, platform: 'desktop', location: 'off', ...(update ? { update } : {}) }, request: async input => { window.__fixtureNativeRequests.push(input.type); return { enabled: true }; } };
    }, { userId, paused, native, storageBlocked, audioBlocked, update, nativeVersion, team });
    await context.route('**/*', async request => {
      const url = new URL(request.request().url());
      if (url.origin !== origin) return request.abort('blockedbyclient');
      if (url.pathname === '/downloads/android-release.json') return request.fulfill({ json: {versionName: '1.5.1', url: 'https://spectrapackmachines.com/downloads/Spectra-CRM-1.5.1.apk'} });
      if (url.pathname === '/downloads/desktop-release.json') return request.fulfill({ json: {versionName: '1.3.0', url: 'https://github.com/spectrapackmachines-cloud/Spectrapack-Machines/releases/download/desktop-1.3.0/Spectra-CRM-Desktop-1.3.0-x64-Setup.exe'} });
      if (url.pathname.startsWith('/api/')) {
        state.requests++;
        if (state.offline) return request.abort('internetdisconnected');
        if (url.pathname.startsWith('/api/crm/leads/')) {
          const id = decodeURIComponent(url.pathname.split('/')[4]);
          if (state.detailStatus !== 200) return request.fulfill({ status:state.detailStatus, json:{error:'Synthetic lead access denied'} });
          const record = state.records.get(id);
          if (!record) return request.fulfill({status:404,json:{error:'Synthetic lead no longer accessible'}});
          const method = request.request().method();
          if (method === 'PATCH') {
            const input = request.request().postDataJSON(); state.mutations.push({method,id,input});
            Object.assign(record,input);
            state.leads = [...state.records.values()].filter(row => row.nextFollowUpAt && Date.parse(row.nextFollowUpAt) < Date.parse('2026-12-19T18:30:00.000Z')).map(row => ({id:row.id,name:row.name,company:row.company,machineInterest:row.machineInterest,dueAt:row.nextFollowUpAt,assignedTo:row.assignedTo,assigneeName:row.assigneeName}));
            state.revision = 'c'.repeat(64);
          } else if (method === 'POST' && url.pathname.endsWith('/activities')) {
            const input = request.request().postDataJSON();state.mutations.push({method,id,input});
            return request.fulfill({json:{activity:{id:'synthetic-activity',leadId:id,body:input.body}}});
          } else assert.equal(method,'GET','Only expected synthetic loopback mutations are allowed');
          return request.fulfill({json:{lead:record}});
        }
        assert.equal(request.request().method(), 'GET', 'Only synthetic lead routes permit mutations');
        assert(['/api/crm/follow-ups', '/api/crm/revision'].includes(url.pathname));
        if (url.pathname === '/api/crm/revision') return request.fulfill({ status: state.status, json: state.status === 200 ? { userId: state.mismatch ? 'fixture-other-account' : userId, revision: state.revision } : { error: 'Fixture access denied' } });
        state.fullRequests++;
        const base = {userId: state.mismatch ? 'fixture-other-account' : userId, asOf: new Date(state.now).toISOString(), canViewAllLeads: state.team};
        const payload = url.searchParams.get('mode') === 'startup' ? {...base,leads:state.leads} : {...base,overdue:state.leads.filter(row=>Date.parse(row.dueAt)<state.now),upcoming:state.leads.filter(row=>Date.parse(row.dueAt)>=state.now),missing:[]};
        return request.fulfill({ status: state.status, json: state.status === 200 ? payload : { error: 'Fixture access denied' } });
      }
      return request.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('console', event => {
      if (event.type() === 'error' && !event.text().includes('Failed to load resource')) consoleErrors.push(event.text());
      if (event.type() === 'warning') consoleWarnings.push(event.text());
    });
    await page.clock.install({ time: new Date(now) });
    await page.goto(origin + route);
    await page.waitForFunction(() => document.querySelector('[aria-label="Follow-up reminders"], [aria-label="Windows app settings"]'));
    const dialog = page.getByRole('dialog', { name: 'Follow-ups to take today' });
    const open = async () => { await dialog.waitFor({ state: 'visible' }); };
    const closed = async () => { await dialog.waitFor({ state: 'hidden' }); };
    const tick = async milliseconds => { state.now += milliseconds; await page.clock.runFor(milliseconds); await page.waitForTimeout(10); };
    const nativeState = async foreground => { await page.evaluate(value => { window.SpectraCRM.state.foreground = value; window.dispatchEvent(new Event('spectra-native-state')); }, foreground); };
    return { page, context, state, dialog, open, closed, tick, nativeState };
  }
  async function withFixture(options, run) {
    const f = await fixture(options);
    try { await run(f); }
    catch(error) { await f.page.screenshot({path:path.join(output,'failed-'+currentScenario.replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.png'),fullPage:true});console.error('Fixture at failure: '+JSON.stringify({url:f.page.url(),body:await f.page.locator('body').innerText(),mutations:f.state.mutations}));throw error; }
    finally { await f.context.close(); }
  }

  try {
    for (const width of [320, 768, 1024, 1440]) await scenario(`startup and responsive dialog ${width}px`, () => withFixture({ width }, async f => {
      await f.open();
      assert.equal(await f.dialog.getByRole('heading', { level: 3 }).count(), 2);
      assert.match(await f.dialog.innerText(), /Your scheduled leads appear first/);
      assert.match(await f.dialog.innerText(), /1 overdue/);
      assert.match(await f.dialog.innerText(), /1 still due today/);
      assert.equal(await f.dialog.getByText(/Assigned to:/).count(), 0);
      assert.equal(await f.page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
      assert.equal(await f.dialog.evaluate(element => element.scrollWidth > element.clientWidth + 1), false);
      const box = await f.dialog.boundingBox(); assert(box && box.x >= 0 && box.x + box.width <= width + 1);
      assert(Math.abs(box.x - (width - box.width) / 2) <= 1, 'Dialog must remain horizontally centered despite global CSS resets');
      assert(await f.page.evaluate(() => window.__fixtureAudio.starts) > 0, 'Opening should attempt the alarm automatically');
      await f.page.screenshot({ path: path.join(output, `startup-${width}.png`), fullPage: true });
    }));

    await scenario('admin queue shows team ownership', () => withFixture({ team: true }, async f => {
      await f.open(); assert.match(await f.dialog.innerText(), /Your team's scheduled/);
      assert.equal(await f.dialog.getByText('Assigned to: Synthetic staff').count(), 2);
    }));

    await scenario('keyboard keeps background inert and Escape dismisses', () => withFixture({}, async f => {
      await f.open();
      for (let i = 0; i < 15; i++) {
        await f.page.keyboard.press('Tab');
        const focus = await f.dialog.evaluate(element => ({ inside: element.contains(document.activeElement), browserBoundary: document.activeElement === document.body, name: document.activeElement?.outerHTML.slice(0,250) }));
        assert(focus.inside || focus.browserBoundary, 'Tab reached a background control: ' + focus.name);
      }
      await f.page.keyboard.press('Escape'); await f.closed();
      await f.page.getByRole('button', { name: 'Follow-ups (2)', exact: true }).click(); await f.open();
    }));

    await scenario('deep link preserved and explicit queue remains available', () => withFixture({ route: '/admin/mobile?lead=fixture-overdue' }, async f => {
      await f.page.waitForFunction(() => document.querySelector('[aria-label="Follow-up reminders"]').textContent.includes('(2)'));
      assert.equal(await f.dialog.isVisible(), false);
      assert.equal(new URL(f.page.url()).searchParams.get('lead'), 'fixture-overdue');
      await f.page.getByRole('button', { name: 'Follow-ups (2)', exact: true }).click(); await f.open();
    }));

    await scenario('newly due follow-up reopens from cached schedule during a working session', () => withFixture({ leads: [{ ...later, dueAt: new Date(now + 20000).toISOString() }] }, async f => {
      await f.open(); await f.page.keyboard.press('Escape'); await f.closed();
      await f.tick(30001); await f.open();
      assert.match(await f.dialog.innerText(), /Synthetic afternoon customer/);
      assert.equal(f.state.fullRequests, 1, 'Unchanged polling must reuse the minimal startup feed');
    }));

    await scenario('snooze suppresses opening for ten minutes', () => withFixture({}, async f => {
      await f.open(); await f.dialog.getByRole('button', { name: 'Snooze 10 min' }).click(); await f.closed();
      await f.tick(9 * 60000); assert.equal(await f.dialog.isVisible(), false);
      await f.tick(90000); await f.open();
    }));

    await scenario('dismissed opening queue does not interrupt every poll', () => withFixture({}, async f => {
      await f.open(); await f.page.keyboard.press('Escape'); await f.closed();
      await f.tick(90000); assert.equal(await f.dialog.isVisible(), false);
    }));

    await scenario('changed server revision removes completed or reassigned work', () => withFixture({}, async f => {
      await f.open(); f.state.leads = []; f.state.revision = 'b'.repeat(64);
      await f.tick(30001); await f.closed();
      assert.equal(await f.page.getByRole('heading', { name: overdue.name }).count(), 0);
      assert.equal(f.state.fullRequests, 2, 'Changed revision must refresh the minimal queue');
    }));

    await scenario('returning browser visibility reopens pending work', () => withFixture({}, async f => {
      await f.open(); await f.page.keyboard.press('Escape'); await f.closed();
      await f.page.evaluate(() => { window.__fixtureVisibility = true; document.dispatchEvent(new Event('visibilitychange')); });
      await f.tick(3001);
      await f.page.evaluate(() => { window.__fixtureVisibility = false; document.dispatchEvent(new Event('visibilitychange')); });
      await f.open();
    }));

    await scenario('returning native foreground reopens pending work', () => withFixture({ native: true }, async f => {
      await f.open(); await f.page.keyboard.press('Escape'); await f.closed();
      await f.nativeState(false); await f.tick(3001); await f.nativeState(true); await f.open();
    }));

    await scenario('paused sound keeps startup list available', () => withFixture({ paused: true }, async f => {
      await f.open(); assert.equal(await f.page.evaluate(() => window.__fixtureAudio.starts), 0);
      await f.dialog.getByRole('button', { name: 'Enable alarm sound' }).click();
      assert(await f.page.evaluate(() => window.__fixtureAudio.starts) > 0);
    }));

    await scenario('browser autoplay restriction keeps list and one-click sound recovery', () => withFixture({ audioBlocked: true }, async f => {
      await f.open(); await f.dialog.getByText(/Tap Enable alarm sound once/).waitFor();
      assert.equal(await f.page.evaluate(() => window.__fixtureAudio.starts), 0);
      await f.page.evaluate(() => { window.__fixtureBlockAudio = false; });
      await f.dialog.getByRole('button', { name: 'Enable alarm sound' }).click();
      assert(await f.page.evaluate(() => window.__fixtureAudio.starts) > 0);
    }));

    for (const failure of ['403', 'network', 'changed-account']) await scenario(`${failure} clears stale customer details`, () => withFixture({}, async f => {
      await f.open();
      if (failure === '403') f.state.status = 403;
      else if (failure === 'network') f.state.offline = true;
      else f.state.mismatch = true;
      await f.tick(30001); await f.closed();
      assert.equal(await f.page.getByRole('heading', { name: overdue.name }).count(), 0);
      assert.equal(await f.page.locator('body').innerText().then(text => text.includes(overdue.name)), false);
      assert.match(await f.page.getByRole('status').innerText(), /[Ss]ign in|connection|access changed|Failed to fetch|CRM change check failed/);
    }));

    await scenario('blocked browser storage never hides the startup list', () => withFixture({ storageBlocked: true }, async f => { await f.open(); assert.equal(await f.dialog.getByRole('heading', { level: 3 }).count(), 2); }));

    await scenario('empty queue leaves CRM usable', () => withFixture({ leads: [] }, async f => {
      await f.page.waitForTimeout(20); assert.equal(await f.dialog.isVisible(), false);
      await f.page.getByRole('button', { name: 'Background action' }).click();
      assert.equal(await f.page.evaluate(() => window.__fixtureAudio.starts), 0);
    }));

    await scenario('take-follow-up opens actionable details and selection updates the URL', () => withFixture({width:768}, async f => {
      await f.open(); await f.dialog.getByRole('link',{name:'Take follow-up'}).first().click();
      await f.page.waitForURL(url => url.pathname === '/admin/follow-ups' && url.searchParams.get('lead') === overdue.id);
      const detail=f.page.getByRole('region',{name:'Follow-up details'});
      await detail.getByRole('heading',{name:overdue.name,exact:true}).waitFor();
      assert.equal(await f.page.getByRole('button',{name:'Today & overdue (2)',exact:true}).getAttribute('aria-pressed'),'true');
      assert.equal(await f.dialog.isVisible(),false,'Opening a lead must preserve its deep link');
      await f.page.getByRole('button',{name:new RegExp('^'+later.name)}).click();
      await detail.getByRole('heading',{name:later.name,exact:true}).waitFor();
      assert.equal(new URL(f.page.url()).searchParams.get('lead'),later.id);
      assert.equal(await detail.getByRole('link',{name:'Full lead workspace'}).getAttribute('href'),'/admin/leads?lead='+later.id);
      await detail.locator('textarea').fill('Synthetic unfinished conversation note');
      await f.tick(60001);
      assert.equal(await detail.locator('textarea').inputValue(),'Synthetic unfinished conversation note','Unchanged queue polling must preserve the employee draft');
      await detail.getByLabel('Date and time (IST)').fill('2026-12-20T14:45');
      await detail.getByRole('button',{name:'Save next follow-up',exact:true}).click();
      await f.page.getByText('Next follow-up saved in IST.',{exact:true}).waitFor();
      assert.deepEqual(f.state.mutations.find(value=>value.method==='PATCH'),{method:'PATCH',id:later.id,input:{nextFollowUpAt:'2026-12-20T09:15:00.000Z'}});
      await f.page.getByRole('button',{name:new RegExp('^'+later.name)}).waitFor({state:'hidden'});
      assert.equal(await detail.locator('textarea').inputValue(),'Synthetic unfinished conversation note');
      await detail.locator('select').selectOption('completed');
      await detail.getByRole('button',{name:'Save call outcome',exact:true}).click();
      await f.page.getByText('Call outcome saved in lead history. Set the next follow-up below.',{exact:true}).waitFor();
      assert.deepEqual(f.state.mutations.find(value=>value.method==='POST'),{method:'POST',id:later.id,input:{activityType:'call',contactStatus:'completed',body:'Synthetic unfinished conversation note',outcome:'Conversation completed'}});
      assert.equal(await detail.locator('textarea').inputValue(),'');
      assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
      await f.page.screenshot({path:path.join(output,'workspace-selected-768.png'),fullPage:true});
    }));

    await scenario('admin Today and overdue queue includes team assignments on mobile', () => withFixture({team:true,width:320,route:'/admin/follow-ups?lead='+overdue.id}, async f => {
      const workspace=f.page.getByRole('main').filter({has:f.page.getByRole('heading',{name:'Follow-ups come first.',exact:true})});
      await workspace.getByRole('heading',{name:overdue.name,exact:true}).waitFor();
      assert.equal(await workspace.getByRole('button',{name:'Today & overdue (2)',exact:true}).getAttribute('aria-pressed'),'true');
      assert.match(await workspace.innerText(),/team.s accessible leads/);
      assert.equal(await workspace.getByText('Assigned to: Synthetic staff',{exact:true}).count(),2);
      assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
      await f.page.screenshot({path:path.join(output,'workspace-team-320.png'),fullPage:true});
    }));

    await scenario('selected lead access denial clears details and unsaved note', () => withFixture({route:'/admin/follow-ups?lead='+overdue.id}, async f => {
      const detail=f.page.getByRole('region',{name:'Follow-up details'});
      await detail.getByRole('heading',{name:overdue.name,exact:true}).waitFor();
      await detail.locator('textarea').fill('Synthetic private draft');
      f.state.detailStatus=403;
      await f.tick(60001);
      await detail.getByRole('heading',{name:overdue.name,exact:true}).waitFor({state:'hidden'});
      assert.equal(await detail.locator('textarea').count(),0);
      assert.equal((await detail.innerText()).includes(overdue.name),false);
      await f.page.getByRole('alert').filter({hasText:'Synthetic lead access denied'}).waitFor();
    }));

    await scenario('removed or reassigned selected lead is rechecked after queue refresh', () => withFixture({route:'/admin/follow-ups?lead='+overdue.id}, async f => {
      const detail=f.page.getByRole('region',{name:'Follow-up details'});
      await detail.getByRole('heading',{name:overdue.name,exact:true}).waitFor();
      await detail.locator('textarea').fill('Synthetic stale draft');
      f.state.records.delete(overdue.id);f.state.leads=f.state.leads.filter(lead=>lead.id!==overdue.id);f.state.revision='d'.repeat(64);
      await f.tick(60001);
      await detail.getByRole('heading',{name:overdue.name,exact:true}).waitFor({state:'hidden'});
      assert.equal(await detail.locator('textarea').count(),0);
      assert.equal(await f.page.getByRole('button',{name:new RegExp('^'+overdue.name)}).count(),0);
      assert.equal((await detail.innerText()).includes(overdue.name),false);
    }));

    await scenario('Windows updater displays download progress and restart readiness', () => withFixture({ route: '/__settings', native: true, width: 768, update: {status: 'downloading', version: '1.4.0', percent: 43} }, async f => {
      const settings = f.page.getByRole('region', {name: 'Windows app settings'});
      await settings.getByText('Downloading version 1.4.0: 43%').waitFor();
      assert.equal(await settings.getByRole('progressbar', {name: 'Windows update download'}).getAttribute('value'), '43');
      await f.page.screenshot({path: path.join(output, 'windows-update-downloading.png'), fullPage:true});
      await f.page.evaluate(() => { window.SpectraCRM.state = {...window.SpectraCRM.state, update: {status:'downloaded',version:'1.4.0',percent:100}};window.dispatchEvent(new Event('spectra-native-state')); });
      await settings.getByText('Version 1.4.0 is ready. Open App updates to restart and install.').waitFor();
      await settings.getByRole('button', {name:'Restart and install update'}).click();
      assert((await f.page.evaluate(() => window.__fixtureNativeRequests)).includes('check_update'));
      assert.equal(await settings.getByRole('link', {name:'Download Windows Setup 1.3.0'}).getAttribute('href'), 'https://github.com/spectrapackmachines-cloud/Spectrapack-Machines/releases/download/desktop-1.3.0/Spectra-CRM-Desktop-1.3.0-x64-Setup.exe');
    }));

    await scenario('legacy Windows and portable copies show one-time setup requirement', () => withFixture({ route: '/__settings', native: true, nativeVersion:'1.2.2', width:320 }, async f => {
      await f.page.getByText('One-time Windows setup needed.').waitFor();
      assert.match(await f.page.getByRole('region', {name: 'Windows app settings'}).innerText(), /Portable copies need the installed app/);
      assert.equal(await f.page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
      await f.page.screenshot({path:path.join(output,'windows-update-legacy-320.png'),fullPage:true});
    }));

    assert.deepEqual(pageErrors, [], 'Browser page errors');
    assert.deepEqual(consoleErrors, [], 'Browser console errors');
    assert.deepEqual(consoleWarnings, [], 'Browser console warnings');
    await fs.writeFile(path.join(output, 'results.json'), JSON.stringify({ at: new Date().toISOString(), fixture: 'Actual FollowUpAlerts/useFollowUpInbox source with synthetic Next session and API; system Chrome; isolated profile; no production network or mutations', findings, failures, pageErrors, consoleErrors, consoleWarnings }, null, 2));
    if (failures.length) throw new Error(`${failures.length} browser scenario(s) failed; see .tmp/followup-browser-evidence/results.json`);
    console.log(`PASS ${findings.length} browser scenarios; screenshots and details: .tmp/followup-browser-evidence/`);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
