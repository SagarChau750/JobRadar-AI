import unittest
from bs4 import BeautifulSoup
from sbi_sources import FIRST, SECOND, ARTICLE, reports


class Matching(unittest.TestCase):
    def check_pair(self, change='', today='2026-12-26'):
        article = ('CRPD/SCO/2026-27/37 <a href="https://sbi.bank.in/documents/test.pdf">PDF</a>'
                   '<li>Last date to apply 11.01.2027</li>')
        pages = {
            FIRST: '<a class="sp-row__title" href="analyst/">SBI Analyst</a>',
            SECOND: f'<a href="{ARTICLE}analyst">Analyst</a>',
            FIRST+'analyst/': article.replace('11.01.2027', '11 January 2027'),
            ARTICLE+'analyst': article.replace(change, 'x') if change else article,
        }
        return reports(today, lambda url: BeautifulSoup(pages[url], 'html.parser'))

    def test_matched(self):
        job, = self.check_pair()
        self.assertTrue(job['secondary'])
        self.assertEqual(job['end'], '2027-01-11')
        self.assertEqual(len(job['refs']), 2)

    def test_reject(self):
        for change in ('sbi.bank.in', 'test.pdf', '/37', '11.01'):
            self.assertFalse(self.check_pair(change))
        self.assertFalse(self.check_pair(today='2027-01-12'))
