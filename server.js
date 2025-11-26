import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { scrapeGenericTable, getUrlsFromSitemap, crawlAndScrape } from './scraper.js';

const app = express();
const PORT = 3000;

// Middleware to parse JSON bodies and serve static files
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, 'public')));

/**
 * API endpoint to handle scraping requests.
 * Expects a JSON body with { url, mode, maxPages, selector }
 */
app.post('/scrape', async (req, res) => {
    let { url, mode, maxPages = 10, selector = 'table' } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    // Pre-emptively fix common URL format issues to prevent server crashes.
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        console.log(`URL missing protocol. Prepending http:// to '${url}'`);
        url = `http://${url}`;
    }

    // Validate the URL before proceeding
    try {
        new URL(url);
    } catch (error) {
        return res.status(400).json({ error: 'Invalid URL format provided.', details: `Please provide a full URL, e.g., http://example.com` });
    }

    console.log(`Request received: Mode='${mode}', URL='${url}', Selector='${selector}'`);

    try {
        let allData = [];
        switch (mode) {
            case 'sitemap':
                const urlsToScrape = await getUrlsFromSitemap(url);
                const sitemapPromises = urlsToScrape.map(pageUrl => scrapeGenericTable(pageUrl, selector));
                allData = (await Promise.all(sitemapPromises)).flat();
                break;
            case 'crawl':
                allData = await crawlAndScrape(url, parseInt(maxPages, 10), selector);
                break;
            case 'single':
            default:
                allData = await scrapeGenericTable(url, selector);
                break;
        }

        if (allData.length === 0) {
            console.log('Scraping finished, but no data was extracted.');
        } else {
            console.log(`Total rows extracted: ${allData.length}`);
        }
        res.json(allData);
    } catch (error) {
        console.error(`Scraping failed for ${url}:`, error.message);
        res.status(500).json({ error: 'Failed to scrape the website.', details: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log('Open your browser and navigate to the URL to use the scraper.');
});