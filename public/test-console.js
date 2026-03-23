import puppeteer from 'puppeteer';

(async () => {
  try {
    const browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();

    page.on('console', msg => {
      console.log(`[PAGE LOG] ${msg.type()}: ${msg.text()}`);
    });

    page.on('pageerror', err => {
      console.error('[PAGE ERROR]', err.toString());
    });

    console.log('Navigating to http://localhost:5173/');
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });

    console.log('Checking page contents...');
    const bodyHTML = await page.evaluate(() => document.body.innerHTML);
    console.log('Body HTML snippet:', bodyHTML.substring(0, 500));

    await browser.close();
  } catch (error) {
    console.error('Puppeteer Script Error:', error);
  }
})();
