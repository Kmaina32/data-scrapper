import axios from 'axios';
import * as cheerio from 'cheerio';

/**
 * Fetches and parses a sitemap to extract all URLs.
 * @param {string} baseUrl - The base URL of the site (e.g., http://example.com).
 * @returns {Promise<string[]>} - A promise that resolves to an array of URLs.
 */
export async function getUrlsFromSitemap(baseUrl) {
    const sitemapUrl = new URL('/sitemap.xml', baseUrl).href;
    console.log(`Attempting to fetch sitemap from: ${sitemapUrl}`);
    try {
        const { data: sitemapXml } = await axios.get(sitemapUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        const $ = cheerio.load(sitemapXml, { xmlMode: true });
        const urls = [];
        $('loc').each((i, el) => {
            urls.push($(el).text());
        });
        console.log(`Found ${urls.length} URLs in sitemap.`);
        return urls;
        const $ = cheerio.load(html);
        const tableData = [];
        const tableHeaders = [];
        
        // Find the first table and get its headers
        $(tableSelector).first().find('thead th, thead td').each((index, element) => {
            tableHeaders.push($(element).text().trim().toLowerCase().replace(/\s+/g, '_'));
        });

        // Find all rows in the first table's body
        $(tableSelector).first().find('tbody tr').each((rowIndex, rowElement) => {
            const rowData = {};
            $(rowElement).find('td').each((cellIndex, cellElement) => {
                const header = tableHeaders[cellIndex] || `column_${cellIndex + 1}`;
                rowData[header] = $(cellElement).text().trim();
            });
            tableData.push(rowData);
        });
        
        if (tableData.length > 0) {
            console.log(`Scraped ${tableData.length} rows from ${url}`);
        }
        return tableData;
    } catch (error) {
        // Don't throw an error, just log it and return empty. This prevents one bad page from stopping a whole crawl.
        console.error(`Could not scrape table from ${url}: ${error.message}`);
        return [];
    }
}

/**
 * Crawls a website starting from a URL, scraping tables from each page.
 * @param {string} startUrl - The initial URL to start crawling.
 * @param {number} maxPages - The maximum number of pages to crawl.
 * @param {string} tableSelector - The CSS selector for the tables to scrape.
 * @returns {Promise<Array<object>>} - A promise that resolves to all scraped data.
 */
export async function crawlAndScrape(startUrl, maxPages, tableSelector) {
    const visited = new Set();
    const queue = [startUrl];
    const allData = [];
    const baseUrl = new URL(startUrl);

    while (queue.length > 0 && visited.size < maxPages) {
        const currentUrl = queue.shift();

        if (visited.has(currentUrl)) {
            continue;
        }

        console.log(`Crawling: ${currentUrl} (${visited.size + 1}/${maxPages})`);
        visited.add(currentUrl);

        // Scrape the current page for data
        const pageData = await scrapeGenericTable(currentUrl, tableSelector);
        allData.push(...pageData);

        // Find new links on the page to add to the queue
        try { // Added more browser-like headers for link fetching as well
            const { data: html } = await axios.get(currentUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.5',
                    'Connection': 'keep-alive',
                }
            });
            const { data: html } = await axios.get(currentUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
            const $ = cheerio.load(html);

            $('a').each((i, el) => {
                const href = $(el).attr('href');
                if (href) {
                    const absoluteUrl = new URL(href, baseUrl.href).href;
                    // Only add URLs from the same domain that haven't been visited/queued
                    if (new URL(absoluteUrl).hostname === baseUrl.hostname && !visited.has(absoluteUrl) && !queue.includes(absoluteUrl)) {
                        queue.push(absoluteUrl);
                    }
                }
            });
        } catch (error) {
            console.error(`Failed to fetch links from ${currentUrl}: ${error.message}`);
        }
    }
    return allData;
}