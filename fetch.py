"""Build a static Federal Register snapshot for GitHub Pages."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
import re
import subprocess
from urllib.parse import urlencode
from urllib.request import urlopen

terms = {"F-1": '"F-1" "student"', "H-1B": '"H-1B"',
         "EB-3": '"EB-3"', "DV Lottery": '"diversity visa"', "CPT": '"curricular practical training"', "PERM": '"permanent labor certification"'}
terms.update({"Selection": '"weighted selection" "H-1B"', "Wages": '"prevailing wage" "H-1B"',
              "Stay": '"duration of status" "student"', "OPT": '"optional practical training" "fee"'})
fields = "title abstract html_url type publication_date effective_on comments_close_on dates".split()

def load(topic):
    params = {"conditions[term]": terms[topic], "order": "newest",
              "conditions[publication_date][gte]": "2025-01-01", "per_page": 30, "fields[]": fields}
    url = "https://www.federalregister.gov/api/v1/documents.json?" + urlencode(params, doseq=True)
    try:
        with urlopen(url, timeout=25) as response:
            return json.load(response)["results"]
    except Exception as error:
        print(topic, error)
        return None

def latest_bulletin():
    base = "https://travel.state.gov"
    index = base + "/content/travel/en/legal/visa-law0/visa-bulletin.html"
    try:
        with urlopen(index, timeout=15) as response:
            page = response.read().decode("utf-8", "replace")
        links = re.findall(r'/content/travel/en/legal/visa-law0/visa-bulletin/\d{4}/visa-bulletin-for-[a-z]+-\d{4}\.html', page)
        editions = {}
        for path in links:
            try:
                month = datetime.strptime(path.split("-for-")[-1], "%B-%Y.html")
                if month.year < 2025:
                    continue
                editions[month] = base + path
            except ValueError:
                continue
        if editions:
            newest = max(editions)
            return {"month": newest.strftime("%B %Y"), "url": editions[newest]}
    except OSError as error:
        print("Visa Bulletin unavailable", error)

if __name__ == "__main__":
    with ThreadPoolExecutor(5) as pool:
        results = dict(zip(terms, pool.map(load, terms)))
    if not any(results.values()):
        raise SystemExit("No records retrieved. Retaining previous deployment.")
    # Keep unrelated records out of the public snapshot as well as the UI.
    filtered = subprocess.run(["node", "filter.cjs"], input=json.dumps(results),
                              text=True, capture_output=True, check=True)
    results = json.loads(filtered.stdout)
    with open("site/news.json", "w") as output:
        json.dump(dict(checked=datetime.now(timezone.utc).isoformat(), bulletin=latest_bulletin(), results=results), output)
