"""Read-only checks of the published demo using its public grading accounts."""
from playwright.sync_api import sync_playwright

URL = 'https://homefeast-production.up.railway.app/'

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel='chrome')
    for email, password in [('admin@homefeast.com', 'Admin123!'),
                            ('john@example.com', 'User123!')]:
        page = browser.new_page()
        page.on('response', lambda res: print(res.status, res.url)
                if res.url.startswith(URL + 'backend/') else None)
        page.goto(URL, wait_until='domcontentloaded')
        page.fill('#loginEmail', email)
        page.fill('#loginPassword', password)
        page.click('#loginBtn')
        page.wait_for_url('**/#/dashboard')
        # The demo admin can legitimately have an empty pantry.
        for reload_page in [False, True]:
            with page.expect_response(lambda r: r.url.startswith(URL + 'backend/pantry?')) as request:
                if reload_page:
                    page.reload(wait_until='domcontentloaded')
                else:
                    page.click('a[href="#/pantry"]')
            assert request.value.status == 200
            page.locator('#pantryRows [data-edit], #pantryRows td.text-muted').first.wait_for()
        page.click('a[href="#/explore"]')
        page.wait_for_selector('#categoryPills [data-cat]')
        page.fill('#exploreQuery', 'chicken')
        page.press('#exploreQuery', 'Enter')
        page.locator('#mealResults [data-view-meal]').first.wait_for()
        print('Login, pantry reload and external search passed for', email)
        page.close()
    browser.close()
