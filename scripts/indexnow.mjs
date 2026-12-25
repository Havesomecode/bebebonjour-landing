const host = 'www.bebebonjour.com';
const key = 'ffac3870b183ccca0d2f424806c465dc';
const keyLocation = `https://${host}/${key}.txt`;
const keyResponse = await fetch(keyLocation);
if (keyResponse.status !== 200 || (await keyResponse.text()).trim() !== key) throw new Error('Live key file does not match');
const sitemap = await fetch(`https://${host}/sitemap.xml`);
if (sitemap.status !== 200) throw new Error(`Sitemap status ${sitemap.status}`);
const urlList = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
if (!urlList.length || urlList.some(url => !url.startsWith(`https://${host}/`))) throw new Error('Invalid sitemap URLs');
const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ host, key, keyLocation, urlList }),
});
console.log(`IndexNow: ${response.status}, ${urlList.length} URL(s)`);
if (![200, 202].includes(response.status)) process.exitCode = 1;
