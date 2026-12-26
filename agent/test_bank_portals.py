import unittest

from requests import HTTPError, Response
from monitor import sources, valid, now
from bank_portals import bank_listings


def read(org, fetch):
    return bank_listings(org, sources[org], fetch, valid, now.year)


def missing(*args):
    response = Response()
    response.status_code = 404
    raise HTTPError(response=response)


class BankTests(unittest.TestCase):
    def test_error_is_not_zero(self):
        self.assertIn('HTTP 404', read('SBI',missing)[1])
        self.assertIn('Human check',read('RBI',lambda *_: 'Are you a human visitor?')[1])
        self.assertIn('table missing',read('RBI',lambda *_: '<html/>')[1])

    def test_rbi(self):
        def get(url, org):
            if 'Id=' in url:
                return '<p>Data Scientist</p>'
            return '''<table><tr><td>
            <a href="bs_viewcontent.aspx?Id=1">Grade A Officer General</a>
            <a href="bs_viewcontent.aspx?Id=2">Part-time medical consultant</a>
            <a href="bs_viewcontent.aspx?Id=3">Lateral recruitment of experts</a>
            </td></tr></table>'''
        items, status = read('RBI',get)
        self.assertEqual(len(items),1)
        self.assertIn('3 notices checked',status)
        self.assertIn('Data Scientist',next(iter(items.values())))

    def test_sbi_fallback(self):
        def get(url, org):
            if url == sources[org]:
                return missing()
            return '''<section><h3>Recruitment of Assistant Manager (Systems)</h3>
            <a href="/details.pdf">Detailed advertisement</a></section>
            <section><h3>Bank Medical Officer</h3>
            <a href="/medical.pdf">Detailed advertisement</a></section>'''
        items,status=read('SBI',get)
        self.assertEqual(list(items),['https://sbi.bank.in/details.pdf'])
        self.assertIn('2 notices checked',status)
