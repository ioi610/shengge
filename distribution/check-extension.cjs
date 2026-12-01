const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const [executablePath, extension, dependencies] = process.argv.slice(2);
const {chromium} = require(require.resolve('playwright-core', {paths: [dependencies]}));

async function check() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shengge-extension-'));
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath, chromiumSandbox: true, headless: false, viewport: null,
    ignoreDefaultArgs: ['--disable-extensions'],
    args: ['--enable-unsafe-extension-debugging', '--load-extension=' + extension, '--no-first-run'],
  });
  try {
    const worker = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
    assert.equal(new URL(worker.url()).hostname, 'clmdeglkjmdcjhlhemjglfhaefehclkg');
    assert.equal(await worker.evaluate(() => chrome.runtime.getManifest().version), require('../package.json').version);
    const page = ctx.pages()[0];
    await page.goto(new URL('index.html', worker.url()).href);
    await page.locator('body').waitFor();
    assert.ok((await page.locator('body').innerText()).trim());
    // Exercise the shipped toolbar action on an offline, repeatable video page.
    const videoFile = path.resolve(__dirname, '../tests/fixtures/media/cafe.mp4');
    await page.route('https://www.youtube.com/**', async route => {
      if (new URL(route.request().url()).pathname === '/cafe.mp4') {
        await route.fulfill({path: videoFile, contentType: 'video/mp4'});
      } else {
        await route.fulfill({contentType: 'text/html', body: '<div id="movie_player" style="position:relative;width:640px;height:360px"><video width="640" height="360" src="/cafe.mp4" preload="auto"></video></div>'});
      }
    });
    await page.goto('https://www.youtube.com/watch?v=joNO7J8609s');
    await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
    const browserSession = await ctx.browser().newBrowserCDPSession();
    const {targetInfos} = await browserSession.send('Target.getTargets', {filter: [{type:'tab'}]});
    assert.equal(targetInfos.length, 1);
    await browserSession.send('Extensions.triggerAction', {id: new URL(worker.url()).hostname, targetId: targetInfos[0].targetId});
    await page.bringToFront();
    const cdp = await ctx.newCDPSession(page);
    await page.getByRole('button', {name: '全屏', exact: true}).click();
    await page.waitForFunction(() => {
      const surface = document.querySelector('#movie_player');
      const rect = surface.querySelector('video').getBoundingClientRect();
      return matchMedia('(display-mode: fullscreen)').matches && document.fullscreenElement === surface && surface.querySelector('#shengge-panel') &&
        Math.abs(rect.width-innerWidth)<1 && Math.abs(rect.height-innerHeight)<1;
    });
    assert.equal((await cdp.send('Browser.getWindowForTarget')).bounds.windowState, 'fullscreen');
    await page.getByRole('button', {name: '退出全屏', exact: true}).click();
    await page.waitForFunction(() => !document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches && document.querySelector('video').getBoundingClientRect().width === 640);

  } finally {
    await ctx.close();
    fs.rmSync(profile, {recursive: true, force: true});
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
