import unittest
from monitor import links, now, sources, valid


class Tests(unittest.TestCase):
    def test_domains(self):
        self.assertFalse(valid('https://www.sebi.gov.in.example.com/test','SEBI'))
        self.assertFalse(valid('http://www.sebi.gov.in/test','SEBI'))

    def test_filter(self):
        html = f"""<a href="/a">Officer Grade A Information Technology 2017</a>
        <a href="/b">Officer Grade A Information Technology {now.year}</a>
        <a href="/c">Officer Grade A Information Technology {now.year} result</a>"""
        self.assertEqual([x for x,_ in links(html,'SEBI',sources['SEBI'])],['https://www.sebi.gov.in/b'])

    def test_corrigendum(self):
        html = '<a href="/a">Corrigendum for CRP-SPL-XVI 2026</a>'
        self.assertEqual(len(list(links(html,'IBPS',sources['IBPS']))),1)
