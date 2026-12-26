"""Dedicated public careers page readers. Never count missing markup as zero vacancies."""
import re
from urllib.parse import urljoin, urldefrag

import requests
from bs4 import BeautifulSoup

SBI_ALTERNATES = (
    "https://sbi.bank.in/en/web/careers/current-openings1",
    "https://sbi.bank.in/web/careers/current-Openings",
)
IT = re.compile(
    r"information (?:technology|systems?|security)|\bIT\b|\bI\.T\.|cyber|"
    r"software|data (?:scien|engineer|analyst|architect)|cloud (?:engineer|architect)|"
    r"machine learning|database admin|network (?:engineer|admin)|"
    r"\b(?:CISO|DevOps|DBA|AI|ML)\b|developer|programmer|manager\s*[-–( ]+systems?\b",
    re.I,
)
MIXED = re.compile(r"lateral|specialist|technical|expert|various posts|multiple posts", re.I)
GENERAL = re.compile(
    r"\bprobationary officers?\b|\bprobationary associates?\b|management trainees?"
    r"|\bCRP[\s-]*(?:PO|CSA|Clerks?)\b|customer service associates?|junior associates?"
    r"|office assistants?|generalist officers?|general banking officers?|"
    r"\b(?:officers?\s+)?scale[\s-]+(?:I|1)\b|"
    r"\bgeneral\s+(?:stream|cadre)|\bgrade\s*['‘’]?[AB]\b.{0,90}\bgeneral\b|"
    r"\b(?:RBI|Reserve Bank of India)\s+Assistant\b|recruitment (?:for the post )?of assistants?\b(?!\s+manager)",
    re.I,
)


def general(title):
    """Discovery only. Qualification, cutoffs and dates require separate evidence."""
    if IT.search(title) or re.search(
        r"medical|pharmacist|retired|deputation|legal officer|civil engineer|general manager|"
        r"chief manager|specialist officers?|security guard|fire officer|chartered accountant|"
        r"office attendant|sports quota|ex-servicemen only|rajbhasha", title, re.I
    ):
        return False
    return bool(GENERAL.search(title))
CHALLENGE = re.compile(r"human visitor|verify you are human|what code is in the image|captcha verification|access denied|just a moment", re.I)


def clean(node):
    return " ".join(node.get_text(" ", strip=True).split())


def parse(raw):
    doc = BeautifulSoup(raw, "html.parser")
    if CHALLENGE.search(clean(doc)[:1800]):
        raise ValueError("Human check required")
    return doc


def rbi(doc, base, download, valid):
    rows = {}
    for a in doc.select("table a[href]"):
        if not re.search(r"bs_viewcontent\.aspx\?id=\d+", a["href"], re.I):
            continue
        url = urljoin(base, a["href"])
        if valid(url, "RBI") and len(clean(a)) > 15:
            rows[url] = clean(a)
    if not rows:
        raise ValueError("Vacancy table missing")
    items = {}
    missed = 0
    for url, title in rows.items():
        if IT.search(title) or general(title):
            items[url] = title[:240]
        elif MIXED.search(title) and not re.search(r"medical|pharmacist", title, re.I):
            try:
                detail = parse(download(url, "RBI"))
                hits = [clean(row) for row in detail.select("tr, li, p")
                        if len(clean(row)) < 350 and IT.search(clean(row))]
                if hits:
                    items[url] = (title[:145] + " · " + hits[-1])[:240]
                elif not detail.select("table tr, p"):
                    missed += 1
            except (ValueError, requests.RequestException):
                missed += 1
    count = sum(general(title) for title in items.values())
    label = f"{len(rows)} checked · {len(items)-count} IT · {count} general"
    if missed:
        label += f" · {missed} details unavailable"
    return items, label


def sbi(doc, base, valid, year):
    items = {}
    checked = set()
    for a in doc.select("a[href]"):
        url = urldefrag(urljoin(base, a["href"])).url
        if not valid(url, "SBI") or ".pdf" not in url.lower():
            continue
        if not re.search(r"advertisement|notification|corrigendum|advert|detailed adv", clean(a), re.I):
            continue
        # SBI frequently labels the document link "Detailed Advertisement".
        # Limit the heading lookup to its own recruitment section.
        title = clean(a)
        for node in a.parents:
            if node.name in ("body", "html"):
                break
            header = node.select_one("h2,h3,h4,h5,h6,.panel-title,.accordion-header,.card-header")
            if header:
                if len(node.select("h2,h3,h4,h5,h6,.panel-title,.accordion-header,.card-header")) > 3:
                    break
                title = clean(header)
                break
        if not (general(title) or re.search(r"recruitment|engagement|appointment|vacanc|officer|manager", title, re.I)):
            continue
        checked.add(url)
        years = re.findall(r"\b20\d{2}\b", title)
        if years and max(map(int, years)) < year-1:
            continue
        if IT.search(title) or general(title):
            items[url] = title[:240]
    if not checked:
        raise ValueError("Recruitment headings missing")
    count = sum(general(title) for title in items.values())
    return items, f"{len(checked)} checked · {len(items)-count} IT · {count} general"


def bank_listings(org, base, download, valid, year):
    urls = (base, *SBI_ALTERNATES) if org == "SBI" else (base,)
    reasons = []
    for url in urls:
        try:
            doc = parse(download(url, org))
            if org == "RBI":
                return rbi(doc, url, download, valid)
            return sbi(doc, url, valid, year)
        except requests.HTTPError as exc:
            reasons.append("HTTP " + str(exc.response.status_code))
        except requests.RequestException:
            reasons.append("Connection failed")
        except ValueError as exc:
            reasons.append(str(exc))
            if "Human check" in str(exc):
                break
    return {}, " / ".join(dict.fromkeys(reasons)) + " · check manually"
