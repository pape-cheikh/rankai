const puppeteer = require("puppeteer");

/**
 * Pause utilitaire (compatible Puppeteer)
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Scrape Google AI Overview pour un mot-clé donné
 */
async function scrapeAIOverview(keyword) {
  console.log(`🔍 Scraping AI Overview pour: "${keyword}"`);

  let browser;

  try {
    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();

    // User-Agent réaliste
    await page.setUserAgent(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );

    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(
      keyword
    )}&hl=fr`;

    await page.goto(searchUrl, {
      waitUntil: "networkidle2",
      timeout: 30000,
    });

    // Pause obligatoire (Google charge dynamiquement)
    await sleep(2000);

    const aiOverviewData = await page.evaluate(() => {
      const selectors = [
        '[data-attrid="SGE"]',
        '[jsname="yZVV5"]',
        ".ai-overview-container",
        ".SGE",
      ];

      let content = null;
      let citations = [];

      for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el) {
          content = el.innerText?.trim();

          const links = el.querySelectorAll('a[href^="http"]');
          citations = Array.from(links).map((link) => ({
            url: link.href,
            text: link.innerText?.trim(),
          }));

          break;
        }
      }

      if (!content) {
        return {
          hasAIOverview: false,
        };
      }

      return {
        hasAIOverview: true,
        content,
        citations,
        citationCount: citations.length,
      };
    });

    await browser.close();

    return {
      keyword,
      timestamp: new Date().toISOString(),
      ...aiOverviewData,
    };
  } catch (error) {
    if (browser) await browser.close();
    console.error("❌ Erreur scrapeAIOverview:", error.message);
    throw error;
  }
}

/**
 * Scrape une page web (analyse SEO basique)
 */
async function scrapePage(url) {
  console.log(`🔍 Scraping page: ${url}`);

  let browser;

  try {
    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();

    await page.goto(url, {
      waitUntil: "networkidle2",
      timeout: 30000,
    });

    await sleep(1500);

    const pageData = await page.evaluate(() => ({
      title: document.title,
      h1: Array.from(document.querySelectorAll("h1")).map((h) => h.innerText),
      h2: Array.from(document.querySelectorAll("h2")).map((h) => h.innerText),
      wordCount: document.body.innerText.split(/\s+/).length,
      hasSchema: Boolean(
        document.querySelector('script[type="application/ld+json"]')
      ),
      images: document.querySelectorAll("img").length,
      links: document.querySelectorAll("a").length,
    }));

    await browser.close();
    return pageData;
  } catch (error) {
    if (browser) await browser.close();
    console.error("❌ Erreur scrapePage:", error.message);
    throw error;
  }
}

module.exports = {
  scrapeAIOverview,
  scrapePage,
};
