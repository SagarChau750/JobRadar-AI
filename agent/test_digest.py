import os
import runpy
import unittest
from unittest.mock import patch
from pathlib import Path


class DigestTest(unittest.TestCase):
    @patch('requests.post')
    @patch('smtplib.SMTP_SSL')
    def test_delivery(self, smtp, telegram):
        credentials = dict(TELEGRAM_TOKEN='test', TELEGRAM_CHAT_ID='1',
                           SMTP_USER='sender@example.org', SMTP_PASS='test',
                           MAIL_TO='recipient@example.org')
        with patch.dict(os.environ, credentials, clear=True):
            runpy.run_path(str(Path(__file__).with_name('digest.py')))
        telegram.assert_called_once()
        self.assertIn('150 min', telegram.call_args.kwargs['json']['text'])
        server = smtp.return_value.__enter__.return_value
        server.send_message.assert_called_once()
        self.assertEqual(server.send_message.call_args.args[0]['To'], credentials['MAIL_TO'])

    @patch('requests.post')
    @patch('smtplib.SMTP_SSL')
    def test_no_accounts(self, smtp, telegram):
        with patch.dict(os.environ, {}, clear=True):
            runpy.run_path(str(Path(__file__).with_name('digest.py')))
        smtp.assert_not_called()
        telegram.assert_not_called()
