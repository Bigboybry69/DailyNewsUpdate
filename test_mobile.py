from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport={"width": 375, "height": 812})
    page.set_default_timeout(4000)
    page.route("**/news.json", lambda route: route.fulfill(json={}))
    api = "https://www.federalregister.gov/**"
    page.route(api, lambda route: route.abort())
    page.goto("http://localhost:3000/")
    page.wait_for_selector("#refresh:enabled")
    assert "Historical examples only" in page.inner_text("#status")
    assert page.locator("article").count() == 3
    assert page.title() == 'Newsly'
    page.click('#more')
    assert page.locator('article').count() == 4
    for width in [320, 375, 430, 1100]:
        page.set_viewport_size({"width": width, "height": 812})
        for topic in ["F-1", "H-1B", "EB-3", "DV Lottery"]:
            page.get_by_role("button", name=topic, exact=True).click()
            assert page.locator("article").count() == 1
            assert page.evaluate("document.documentElement.scrollWidth") == width
    page.click("#install")
    page.click("#help button")
    page.unroute(api)
    sample = dict(title="Example H-1B proposal", publication_date="2025-01-01",
                  comments_close_on="2025-02-01", type="Proposed Rule",
                  html_url="https://www.federalregister.gov/example")
    unrelated = dict(sample, title="Fishing restrictions", html_url="https://www.federalregister.gov/fish")
    page.route(api, lambda route: route.fulfill(json={"results": [sample, unrelated]}))
    page.click("#refresh")
    page.wait_for_selector(".proposal")
    assert page.locator("article").count() == 1
    assert "Watch only" in page.inner_text(".impact")
    page.click("#scope")
    assert page.locator("article").count() == 2
    page.click("#scope")
    page.click("article summary")
    assert page.locator("article a").is_visible()
    assert "Feb 1, 2025" in page.inner_text(".dates")
    page.select_option("select", label="Final rules")
    assert not page.locator("article").count()
    page.select_option("select", label="Proposals")
    page.click("article button")
    page.reload()
    page.click("#saved")
    assert "Example H-1B proposal" in page.inner_text("#list")
    page.click("article button")
    assert not page.locator("article").count()
    browser.close()
    print("Passed")
