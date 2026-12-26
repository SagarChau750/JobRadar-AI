"""Secondary leads only. Never treat a publisher's link as SBI verification."""
import re
from datetime import datetime
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup

FIRST = 'https://sarkaripostings.com/sbi/'
SECOND = 'https://www.freejobalert.com/bank-jobs/'
ARTICLE = 'https://www.freejobalert.com/articles/sbi-'
INTEREST = re.compile(r'analyst|incident|security|cyber|technology|engineer|data|software|probationary|clerk|junior associate|specialist|\b(?:po|it|sco)\b', re.I)


def page(url):
    with requests.get(url, timeout=10, allow_redirects=False, stream=True) as response:
        if response.status_code != 200:
            raise ValueError('Unavailable')
        body = bytearray()
        for chunk in response.iter_content(65536):
            body.extend(chunk)
            if len(body) > 4000000:
                raise ValueError('Page too large')
        return BeautifulSoup(bytes(body), 'html.parser')


def detail(soup):
    text = soup.get_text(' ', strip=True)
    ref = re.search(r'CRPD/(?:SCO|PO|CR)/20\d\d-\d\d/\d+', text, re.I)
    pdf = next((a['href'] for a in soup.select('a[href]') if re.match(
        r'https://sbi\.bank\.in/(?:documents|csfile)/[^?#]+\.pdf(?:[/?#]|$)', a['href'])), None)
    if not ref or not pdf:
        return
    for row in soup.select('tr,li'):
        line = row.get_text(' ', strip=True)
        if len(line) > 150 or not re.search(r'last date (?:to apply|for registration)', line, re.I):
            continue
        date = re.search(r'\b\d{1,2}(?:[./-]\d{1,2}[./-]| [A-Za-z]+ )20\d\d\b', line)
        if date:
            for fmt in ('%d.%m.%Y', '%d %B %Y', '%d %b %Y'):
                try:
                    end = datetime.strptime(re.sub('[-/]', '.', date[0]), fmt).date()
                    return (ref[0].upper(), urlsplit(pdf).path, str(end)), pdf
                except ValueError:
                    continue


def collect(index, fetch):
    first = index == FIRST
    selector = 'a.sp-row__title[href]' if first else 'a[href]'
    candidates = {}
    for a in fetch(index).select(selector):
        url = urljoin(index, a['href'])
        title = a.get_text(' ', strip=True)
        if url.startswith(FIRST if first else ARTICLE) and title and INTEREST.search(title+' '+url):
            candidates.setdefault(url, title[:150])
    results = {}
    for url, title in list(candidates.items())[:6]:
        try:
            found = detail(fetch(url))
            if found:
                key, pdf = found
                results[key] = (url, title, pdf)
        except (ValueError, requests.RequestException):
            continue
    return results


def reports(today, fetch=page):
    first, second = collect(FIRST, fetch), collect(SECOND, fetch)
    jobs = []
    for key, (url, title, pdf) in first.items():
        ref, _, end = key
        if key not in second or end < today:
            continue
        stream = 'General' if ref.split('/')[1] in ('PO', 'CR') else 'Specialist'
        jobs.append(dict(org='SBI', ref=ref, title=title, url=pdf, stream=stream,
                         secondary=True, kind='Reported · confirm with SBI', seen=today, end=end,
                         refs=[['Sarkari Postings', url], ['FreeJobAlert', second[key][0]]],
                         note='Two sources agree on the advertisement, PDF link and deadline. Check eligibility and any changes with SBI.'))
    return jobs
