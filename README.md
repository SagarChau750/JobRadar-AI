# JobRadar AI

A personal Android study planner and Indian public-sector IT recruitment monitor. No login, database or continuously running server. GitHub Actions scans public sites independently of the phone.

## Install

Open [Android preview](https://github.com/SagarChau750/JobRadar-AI/actions/workflows/apk.yml), choose a successful run, download the JobRadar-preview-arm64 artifact while signed into GitHub and extract it. Open the APK on an ARM64 Android phone. Allow installation from the file manager if prompted. This is a test build using Expo's default debug signing configuration. For distribution use your own signing credentials and the included EAS preview profile.

## On the phone

- Today rotates a 150-minute IT plan at midnight IST. Check off completed blocks.
- Jobs refreshes on open, resume or manual refresh. Save leads or mark applications. The first bundled entry is an advance notice, not an open application.
- Exams includes a SEBI 2024 weighting breakdown, IBPS SO 2026 mains structure and IBPS RRB 2025 specialist exam timing. Each guide links the original notice. Practice checklists are editorial recommendations.
- Settings schedules a device-local reminder after permission. Android may delay delivery. Local JSON includes preferences and progress. Uninstalling or clearing app data erases it.

## Alerts

In [Actions secrets](https://github.com/SagarChau750/JobRadar-AI/settings/secrets/actions), add each value as a separate repository secret. Never commit credentials or your resume.

| Channel | Secrets |
| --- | --- |
| Telegram | TELEGRAM_TOKEN from BotFather and TELEGRAM_CHAT_ID for your personal chat. Start the bot first. |
| Gmail | SMTP_USER for the sender address, SMTP_PASS for an app password and MAIL_TO for the destination. |
| Optional Gemini | GEMINI_API_KEY for summaries of new supported public PDFs. Set the GEMINI_MODEL repository variable if needed. |

The workflow targets 06:17, 12:17 and 18:17 IST. The morning run delivers a digest of leads seen today or yesterday and the study plan. Channels without credentials are skipped. Manual runs scan without sending. GitHub may delay schedules. Keep an eye on Actions for errors.

## Architecture

Python requests and Beautiful Soup → same-host discovery → PyMuPDF text extraction → optional Gemini draft → public JSON → Expo Android app. The app reads data/jobs.json from the main branch through GitHub raw content. No Pages deployment needed. Forks should change the feed URL in mobile/App.tsx.

Treat all hits as leads. Dynamic pages, redirects, certificate errors, scanned PDFs and inaccessible sites can cause omissions. The scanner limits page size and reads up to ten PDF pages. Some official sites require manual review. AI drafts may contain errors. No automatic decision about age relaxation, qualifying experience or eligibility. The public feed never includes a personal profile.

## Development

Use Node 22, Python 3.11 and an Android device or emulator.

    cd mobile
    npm ci
    npx tsc --noEmit
    npm start

From the repository root in a Python virtual environment run

    pip install -r agent/requirements.txt
    python -m unittest discover -s agent
    python agent/monitor.py

The monitor updates the working copy. Review the feed before committing. Only run agent/digest.py with credentials when ready to send.
