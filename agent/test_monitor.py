import unittest
from monitor import links, now, sources, valid, window, enrich, classify


class Tests(unittest.TestCase):
    def test_general_recruitment(self):
        html=f"""<a href="/po">CRP-PO/MT-XVI Posted on 24 Dec, {now.year}</a>
        <a href="/po">Corrigendum dated 24.12.{now.year} for CRP-PO/MT-XVI</a>
        <a href="/junior">Recruitment of Junior Associates {now.year}</a>
        <a href="/medical">Recruitment of Medical Consultants {now.year}</a>"""
        rows=list(links(html,'IBPS',sources['IBPS']))
        self.assertEqual(len(rows),2)
        self.assertEqual(classify(rows[0][1]),'Amendment')
        self.assertEqual(classify('Updated Vacancies for CRP-CSA-XVI'),'Amendment')
        self.assertEqual(classify('List of candidates allotted to the Bank for Customer Service Associates'),'Result')

    def test_intervals(self):
        self.assertEqual(window('Online registration: 01.07.2027 to 22.07.2027'),
                         {'start':'2027-07-01','end':'2027-07-22'})
        self.assertEqual(window('Exam on 01.07.2027 to 22.07.2027'),{})
        self.assertEqual(window('Apply online 31/02/2027 to 10/03/2027'),{})
        self.assertEqual(window('Apply online 01/02/2027 to 05/02/2027 Apply online 01/03/2027 to 05/03/2027'),{})

    def test_mixed_notice(self):
        j={'title':'Recruitment of Officers','kind':'Recruitment notice'}
        enrich(j,'Online registration: 01.07.2027 to 22.07.2027')
        self.assertNotIn('end',j)
        self.assertEqual(classify('IT officer admit card'),'Admit card')

    def test_archive(self):
        html='<a href="/2022.pdf">IT Officer Recruitment Corrigendum</a><a href="/pdf">List of IT officers with reporting date</a><a href="/IT-02-11-23.pdf">Recruitment of Data Scientist</a>'
        self.assertFalse(list(links(html,'PNB',sources['PNB'])))
    def test_domains(self):
        self.assertFalse(valid('https://www.sebi.gov.in.example.com/test','SEBI'))
        self.assertFalse(valid('http://www.sebi.gov.in/test','SEBI'))

    def test_filter(self):
        html = f"""<a href="/a">Officer Grade A Information Technology 2017</a>
        <a href="/b">Officer Grade A Information Technology {now.year}</a>
        <a href="/c">Officer Grade A Information Technology {now.year} result</a>"""
        self.assertEqual([(x,classify(t)) for x,t in links(html,'SEBI',sources['SEBI'])],
                         [('https://www.sebi.gov.in/b','Recruitment notice'),
                          ('https://www.sebi.gov.in/c','Result')])

    def test_corrigendum(self):
        html = '<a href="/a">Corrigendum for CRP-SPL-XVI 2026</a>'
        self.assertEqual(len(list(links(html,'IBPS',sources['IBPS']))),1)
