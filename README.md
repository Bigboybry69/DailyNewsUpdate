# Visa Brief

Serve with `python3 -m http.server 3000 -d site`. Run `python3 fetch.py` to generate a Federal Register snapshot. Requires Python 3.10+ and access to www.federalregister.gov. No API key is needed.

Pages is configured for the gh-pages branch. The main workflow dispatches the workflow on gh-pages, which checks out main, builds a fresh snapshot and deploys only site/. Check both runs under Actions → Refresh Visa Brief. The workflow requests hourly updates at minute 17 and preserves the previous deployment if every query fails. Scheduled runs can be delayed. Only the site directory is deployed. The Taiwan student focus will be visible publicly. Bookmarks stay on the device.

Open the deployed HTTPS URL in Safari. Tap Share → Add to Home Screen and enable Open as Web App if offered.

## Coverage

Each query returns up to 30 recent matching Federal Register documents. Refresh also tries the API directly from the browser, subject to network access and CORS. The archive is historical context only. Document types describe publication status. Check subsequent actions, court decisions and agency guidance separately. Monthly cutoffs, filing windows, lottery results and appointments are linked to their official sources and are not scraped.

Run `python3 test_mobile.py` while serving the site with Playwright for Python and Chromium installed. The test simulates network failures and sample responses.
