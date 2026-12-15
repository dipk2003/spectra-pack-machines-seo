const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { NextRequest, NextResponse } = require('next/server');

const siteOrigin = 'https://spectrapackmachines.com';
const authOrigin = 'https://spectrapack-machines-new.onrender.com';
const runtimeProcess = { env: { NODE_ENV: 'production', SITE_ORIGIN: siteOrigin, NEXTAUTH_URL: authOrigin, AUTH_URL: authOrigin } };
const dependencies = { 'server-only': {}, 'next/server': { NextRequest, NextResponse } };
for (const name of ['CrmAccessError', 'CrmSchemaError', 'CrmValidationError']) {
  (dependencies['./crm'] ||= {})[name] = class extends Error {};
}
function load(file) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(`(function(require,module,exports){${code}\n})`, {
    process: runtimeProcess, URL, Headers, TextDecoder, Uint8Array, console,
  })(id => {
    assert(id in dependencies, `Unexpected dependency: ${id}`);
    return dependencies[id];
  }, module, module.exports);
  return module.exports;
}
dependencies['./runtime-config'] = load('src/lib/runtime-config.ts');
dependencies['./crm-policy'] = load('src/lib/crm-policy.ts');
const http = load('src/lib/crm-http.ts');
dependencies['@/lib/crm-http'] = http;
let viewer = { canManageTeam: true };
let pdfCalls = 0;
dependencies['@/lib/admin-auth'] = { getAdminRequestContext: async () => viewer };
dependencies['@/lib/rate-limit'] = { enforceMappedRateLimit: async () => ({ headers: {} }) };
dependencies['@/lib/machine-drawing'] = { validateMachineDrawing: input => input };
dependencies['@/lib/machine-drawing-pdf'] = {
  createMachineDrawingPdf: async () => { pdfCalls++; return new TextEncoder().encode('%PDF-1.7 fixture'); },
};
const drawing = load('src/app/api/crm/machine-drawings/route.ts');
function request(origin = siteOrigin, site = 'same-origin', contentType = 'application/json') {
  return new NextRequest('http://localhost:10000/api/crm/machine-drawings', {
    method: 'POST',
    headers: { Origin: origin, 'Sec-Fetch-Site': site, 'Content-Type': contentType,
      'X-Forwarded-Host': new URL(siteOrigin).host, 'X-Forwarded-Proto': 'https' },
    body: JSON.stringify({ family: 'web-sealer', project: 'Origin regression', revision: 'A', dimensionsConfirmed: true }),
  });
}
(async () => {
  assert.equal(dependencies['./runtime-config'].getNextAuthUrl(), authOrigin);
  const accepted = await drawing.POST(request());
  assert.equal(accepted.status, 200, 'Canonical website export must work with a different auth callback and internal HTTP proxy URL');
  assert.equal(accepted.headers.get('content-type'), 'application/pdf');
  assert.match(accepted.headers.get('cache-control'), /private.*no-store/);
  assert.match(accepted.headers.get('content-disposition'), /attachment/);
  assert.equal(pdfCalls, 1);
  assert.equal((await drawing.POST(request(siteOrigin, ''))).status, 200, 'Native WebViews retain valid Origin support');
  for (const origin of [authOrigin, 'https://evil.example', 'https://spectrapackmachines.com.evil.example', 'http://spectrapackmachines.com', 'null']) {
    const denied = await drawing.POST(request(origin));
    assert.equal(denied.status, 403, `Reject ${origin}, including forged forwarding headers`);
    assert.equal((await denied.json()).code, 'CRM_ORIGIN_REJECTED');
  }
  for (const site of ['cross-site', 'same-site']) assert.equal((await drawing.POST(request(siteOrigin, site))).status, 403);
  assert.equal((await drawing.POST(request(siteOrigin, 'same-origin', 'text/plain'))).status, 403);
  viewer = { canManageTeam: false };
  assert.equal((await drawing.POST(request())).status, 403);
  viewer = null;
  assert.equal((await drawing.POST(request())).status, 401);
  assert.equal(pdfCalls, 2, 'Rejected requests never reach PDF generation');
  runtimeProcess.env.NODE_ENV = 'development';
  const local = new NextRequest('http://localhost:3013/api/crm/test', {
    method: 'POST', headers: { Origin: 'http://localhost:3013', 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }, body: '{}',
  });
  assert.equal(http.isTrustedCrmMutation(local), true);
  console.log('PASS: actual PDF route and CRM origin guard accept the canonical site with a different auth URL; foreign origins, spoofed forwarding headers, cross-site requests, non-JSON, staff and anonymous exports remain denied; local development works. No server or database writes.');
})().catch(error => { console.error(error); process.exitCode = 1; });
