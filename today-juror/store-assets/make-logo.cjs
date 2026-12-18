const { chromium } = require('playwright');
const fs = require('fs');
const font = fs.readFileSync('/tmp/claude-0/s/540783170200/scratchpad/font/package/dist/web/static/woff2/Pretendard-Black.woff2').toString('base64');
const OUT = '/home/user/similar-influencer/today-juror/store-assets/';
// bg, bubble, text, badge, badgeText
const themes = {
  'logo-light': ['#3182F6', '#FFFFFF', '#3182F6', '#FFC342', '#191F28'],
  'logo-dark':  ['#17171C', '#3182F6', '#FFFFFF', '#FFC342', '#191F28'],
};
const svg = ([bg, bub, txt, badge, btxt]) => `
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <rect width="600" height="600" fill="${bg}"/>
  <!-- 말풍선 -->
  <path d="M150 170 h300 a60 60 0 0 1 60 60 v140 a60 60 0 0 1 -60 60 h-150 l-70 62 l8 -62 h-88 a60 60 0 0 1 -60 -60 v-140 a60 60 0 0 1 60 -60 z" fill="${bub}"/>
  <text x="300" y="352" text-anchor="middle" font-family="P" font-size="150" fill="${txt}" letter-spacing="-6">1분</text>
  <!-- 물음표 배지 -->
  <circle cx="478" cy="168" r="66" fill="${badge}"/>
  <text x="478" y="206" text-anchor="middle" font-family="P" font-size="104" fill="${btxt}">?</text>
</svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 600, height: 600 }, deviceScaleFactor: 1 });
  for (const [name, t] of Object.entries(themes)) {
    await p.setContent(`<style>@font-face{font-family:P;src:url(data:font/woff2;base64,${font})}html,body{margin:0}</style>${svg(t)}`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(200);
    await p.screenshot({ path: OUT + name + '.png', clip: { x: 0, y: 0, width: 600, height: 600 } });
    fs.writeFileSync(OUT + name + '.svg', svg(t).replace(/font-family="P"/g, 'font-family="Pretendard, sans-serif" font-weight="900"'));
  }
  await b.close();
})();
