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
    assert page.locator('#policies tbody tr').count()==9
    assert page.locator('#policies td span').all_inner_texts()==['Unverified']*9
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
    items = [record('Example registration H-1B','Proposed Rule'), record('Student visa status F-1','Rule',today),
             record('Labor certification EB-3','Rule','2099-01-01'),
             record('Suspension of diversity visa issuance','Notice'),
             record('Nonimmigrant visa guidance','Notice'),record('Fishing restrictions','Notice')]
    items[2]['publication_date']='2025-01-01'
    items[1]['publication_date']='2025-02-01'
    items[3]['publication_date']='2025-01-01'
    items.append(dict(record('Weighted selection H-1B','Rule','2098-01-01'),publication_date='2024-12-31',html_url='https://www.federalregister.gov/old'))
    page.route(api, lambda route: route.fulfill(json={'results':items}))
    page.click('#refresh')
    page.wait_for_selector('.proposal')
    assert page.locator('article').count()==3
    assert 'Suspension notice' in page.inner_text('#policies')
    assert page.evaluate('''() => {
        bulletin={month:'January 2026',url:'https://travel.state.gov/content/travel/en/legal/visa-law0/visa-bulletin/2026/visa-bulletin-for-january-2026.html'}
        render()
        return document.querySelector('#policies').innerText.includes('January 2026')
    }''')
    assert 'Enforcement unverified' in page.inner_text('#list')
    assert 'Final · scheduled' in page.inner_text('#list')
    assert page.inner_text('.event')=='Scheduled start · Jan 1, 2099'
    assert page.inner_text('#list h2')=='Coming up'
    items[0]['comments_close_on']=today
    page.click('#refresh')
    page.wait_for_selector('#refresh:enabled')
    assert page.locator('.event').first.inner_text().startswith('Comments due')
    assert page.locator('article').count()==3
    page.click('#scope')
    page.click("#more")
    assert page.locator('article').count()==4
    assert 'Weighted selection' not in page.inner_text('#list')
    assert page.locator('#policies tbody tr').first.locator('td').inner_text()=='Unverified'
    assert 'Jan 1, 2025' in page.inner_text('#list')
    assert 'Fishing' not in page.inner_text('#list')
    assert 'Nonimmigrant visa guidance' not in page.inner_text('#list')
    assert page.evaluate("matchingPaths({publication_date:'2025-01-01',title:'Curricular Practical Training for students'})")==['F-1']
    assert page.evaluate("matchingPaths({publication_date:'2025-01-01',title:'Permanent labor certification program'})")==['EB-3']
    assert not page.evaluate("matchingPaths({publication_date:'2025-01-01',title:'H-1B registration information collection'})")
    assert 'Suspension notice' in page.inner_text('#list')
    page.click('#scope')
    for width in [320,375,430,1100]:
        page.set_viewport_size({'width':width,'height':812})
        for topic in ['F-1','H-1B','EB-3','DV Lottery']:
            page.get_by_role('button', name=topic, exact=True).click()
            assert page.locator('#policies tbody tr').count()=={'F-1':3,'H-1B':4,'EB-3':2,'DV Lottery':1}[topic]
            assert page.locator('article').count()==1, topic
            assert page.evaluate('document.documentElement.scrollWidth')==width
    page.get_by_role('button',name='All',exact=True).click()
    page.select_option('select',label='Proposed')
    assert 'This proposal alone' in page.inner_text('#list')
    assert page.locator('article a').is_visible()
    page.click('article button')
    page.evaluate("""() => {
        const saved=JSON.parse(localStorage.getItem('visa-saved'))
        saved.push({...saved[0],publication_date:'2024-12-31',html_url:'https://www.federalregister.gov/old'})
        saved.push({...saved[0],impact:'No clear match to your student profile.',html_url:'https://www.federalregister.gov/stale'})
        localStorage.setItem('visa-saved',JSON.stringify(saved))
    }""")
    page.reload()
    page.click('#saved')
    assert 'Example registration H-1B' in page.inner_text('#list')
    page.click('article button')
    assert not page.locator('article').count()
    page.evaluate("""() => {
        brief=()=>({summary:'Irrelevant',impact:'No clear match to your student profile.',relevant:false})
        render()
    }""")
    page.click('#saved')
    assert not page.locator('article').count()
    page.click('#scope')
    assert not page.locator('article').count()
    browser.close()
    print('Passed')
