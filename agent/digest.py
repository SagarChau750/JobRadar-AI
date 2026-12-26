import os
import json
import smtplib
import ssl
from datetime import datetime, timezone, timedelta
from email.message import EmailMessage
from pathlib import Path
import requests

env = os.getenv
today = datetime.now(timezone(timedelta(hours=5, minutes=30))).date()
feed = json.loads(Path('data/jobs.json').read_text(encoding='utf8'))
current = [j for j in feed['jobs'] if not j.get('end') or j['end']>=str(today)]
recent = [j for j in current if j['seen'] >= str(today-timedelta(days=1))]
instant = env('MODE') == 'changes'
if instant:
    recent = [j for j in current if j['url'] in feed.get('changes',[])]
    if not recent:
        raise SystemExit(0)
topic = ['SQL & indexing','TCP/IP','Scheduling & locks','Trees & hashing','OOP & testing','Algorithms','Timed IT mock'][today.weekday()]
body = f'JobRadar • {today}\n150 min plan: {topic} (60), aptitude (35), English (25), finance (15), review (15).\n'
if instant:
    body = 'JobRadar • New banking recruitment updates\n'
else:
    for role in feed['jobs']:
        if role.get('end') in {str(today+timedelta(days=n)) for n in (0,1,3,7)}:
            label = 'Reported deadline · confirm with SBI' if role.get('secondary') else 'Due'
            body+=f"{label} {role['end']} · {role['title']}\n{role['url']}\n"
body += f'{len(recent)} recent notices. Verify dates and eligibility.\n'
body += '\n'.join(f"{j['org']} · {j.get('kind', 'Notice')} · {j['title']}\n{j['url']}" for j in recent[:8])
body = body[:3400]+'\nhttps://github.com/SagarChau750/JobRadar-AI/blob/main/data/jobs.json'
failed = []
if env('TELEGRAM_TOKEN') and env('TELEGRAM_CHAT_ID'):
    try:
        response = requests.post('https://api.telegram.org/bot'+env('TELEGRAM_TOKEN')+'/sendMessage',
            json={'chat_id':env('TELEGRAM_CHAT_ID'),'text':body,'disable_web_page_preview':True}, timeout=20)
        if not response.ok:
            failed.append('Telegram')
    except requests.RequestException:
        failed.append('Telegram')
else:
    print('Telegram unconfigured')
if all(env(k) for k in ['SMTP_USER','SMTP_PASS','MAIL_TO']):
    try:
        mail = EmailMessage()
        mail['From'], mail['To'], mail['Subject'] = env('SMTP_USER'), env('MAIL_TO'), 'JobRadar banking updates' if instant else 'JobRadar daily banking brief'
        mail.set_content(body)
        with smtplib.SMTP_SSL('smtp.gmail.com',465,context=ssl.create_default_context(),timeout=25) as server:
            server.login(env('SMTP_USER').strip(), ''.join(env('SMTP_PASS').split()))
            server.send_message(mail)
    except (OSError, smtplib.SMTPException):
        failed.append('Email')
else:
    print('Email unconfigured')
if failed:
    raise SystemExit('Delivery failed: '+', '.join(failed))
