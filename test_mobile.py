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
    assert 'unavailable' in page.inner_text('#status')
    assert not page.locator('article').count()
    assert page.title() == 'Newsly'
    assert page.evaluate("getComputedStyle(document.documentElement).colorScheme") == "dark"
    page.click("#install")
    page.click("#help button")
    page.unroute(api)
    today = page.evaluate("new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})")
    def record(title, kind, effective=None):
        return dict(title=title, publication_date=today, effective_on=effective,
                    type=kind, html_url='https://www.federalregister.gov/'+title.split()[-1])
    items = [record('Example H-1B','Proposed Rule'), record('Student visa status F-1','Rule',today),
             record('Labor certification EB-3','Rule','2099-01-01'),
             record('Suspension of diversity visa issuance','Notice'),
             record('Nonimmigrant visa guidance','Notice'),record('Fishing restrictions','Notice')]
    page.route(api, lambda route: route.fulfill(json={'results':items}))
    page.click('#refresh')
    page.wait_for_selector('.proposal')
    assert page.locator('article').count()==5
    assert 'Current enforcement unverified' in page.inner_text('#list')
    assert 'Final · scheduled' in page.inner_text('#list')
    assert 'Suspension notice' in page.inner_text('#list')
    page.click('#scope')
    page.click("#more")
    assert page.locator('article').count()==6
    page.click('#scope')
    for width in [320,375,430,1100]:
        page.set_viewport_size({'width':width,'height':812})
        for topic in ['F-1','H-1B','EB-3','DV Lottery','Immigration law']:
            page.get_by_role('button', name=topic, exact=True).click()
            assert page.locator('article').count()==1, topic
            assert page.evaluate('document.documentElement.scrollWidth')==width
    page.get_by_role('button',name='All',exact=True).click()
    page.select_option('select',label='Proposed')
    assert 'Watch only' in page.inner_text('#list')
    page.click('article summary')
    assert page.locator('article a').is_visible()
    page.click('article button')
    page.reload()
    page.click('#saved')
    assert 'Example H-1B' in page.inner_text('#list')
    page.click('article summary')
    page.click('article button')
    assert not page.locator('article').count()
    browser.close()
    print('Passed')
