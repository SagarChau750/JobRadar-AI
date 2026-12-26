# JobRadar AI · Android V3.2

Jobs → SBI includes reviewed specialist and graduate recruitment cycles. Ask JobRadar can compare these with the private phone profile and show source cards. The scanner checks up to six candidate links each from Sarkari Postings and FreeJobAlert. A secondary match requires the same advertisement number, SBI document path and closing date. Reported leads are separate from verified openings. Coverage depends on page availability and formatting.

A personal Android study planner and Indian public-sector IT recruitment monitor. No login, database or continuously running server. GitHub Actions scans public sites independently of the phone.

## Install

Download the APK from [Releases](https://github.com/SagarChau750/JobRadar-AI/releases). Open it on an ARM64 Android phone. Allow installation from the file manager if prompted. These previews use Expo's default debug signing configuration. Only install from this repository. For distribution use your own signing credentials and the included EAS preview profile.

## On the phone

- Home prioritises the closest deadline, then upcoming recruitment. Estimates are labelled separately. Tap the bell for reminders, the sparkles for the assistant, or pull down to refresh. Dates are inclusive by IST day. Check the exact closing time independently.
- Jobs includes lifecycle filters, search, saved roles and organisation targets. Watch targets are informational. Mark an application stage or import a PDF from the detail screen.
- Calendar shows an agenda followed by the month view. The estimated IBPS window uses three historical registration months. Saving an event-bearing role follows its dates by default. Use the reminder button to override that setting. The first reminder also enables daily alerts.
- Prepare covers SEBI, IBPS SO and IBPS RRB with linked sources, topic checklists, a rotating technical lesson with a practice question and a 150-minute daily plan. Charts show selected available cycles. No inferred cutoffs.
- Profile holds device-only dates, degree, category, application tracking, appearance, reminders and optional Gemini configuration. Use YYYY-MM-DD. The eligibility checks cover the bundled SEBI IT and General, RBI Grade A General and IBPS SO notices. Other listings require manual verification. Android may delay reminders. App-private files are not encrypted by this app. Clearing data erases them.
- The assistant supports simple local queries. Free-form Gemini requests require an optional separate device key in SecureStore. Only the question and public listing context go to Google. Keep personal data out of questions. The Actions secret is never compiled into Android.

## General banking opportunities

Use Jobs → General for the wider stream and Jobs → filters → Likely matches for active opportunities with supported checks. General discovery includes Grade A and B generalist notices, probationary officers, junior associates, clerical and RRB entry roles. Discovery does not guarantee a match. Verify the notice for experience, nationality, local language and category requirements. The cloud service has no access to the private profile.

Enter the university's official aggregate percentage in Profile. Use the CGPA fallback only if no conversion rule exists. The app checks the undergraduate route and flags alternate qualifications for review. The 2027 RBI planning months come from the [official calendar](https://opportunities.rbi.org.in/downloads/Class_I_(Officers)_Annual_Recruitment_Calendar_2027.pdf). These are not application dates. The [2026 Grade A General recruitment](https://opportunities.rbi.org.in/Scripts/bs_viewcontent.aspx?Id=5241) is closed.

## Understanding source checks

The scanner tries the SBI current openings page and two alternate official listings. If none provides a usable recruitment section, the app shows a manual check message. A 404 is a failed request. It says nothing about whether SBI is hiring.

For RBI the scanner counts distinct vacancy table links. It also reads details for broadly titled specialist and lateral recruitment notices. The IT lead count only describes the listings available in this scan. A missing table, human verification prompt or inaccessible detail page is flagged. Use the source links on Home for manual review.

## Alerts

In [Actions secrets](https://github.com/SagarChau750/JobRadar-AI/settings/secrets/actions), add each value as a separate repository secret. Never commit credentials or your resume.

| Channel | Secrets |
| --- | --- |
| Telegram | TELEGRAM_TOKEN from BotFather and TELEGRAM_CHAT_ID for your personal chat. Start the bot first. |
| Gmail | SMTP_USER for the sender address, SMTP_PASS for an app password and MAIL_TO for the destination. |
| Optional Gemini | GEMINI_API_KEY for summaries of new supported public PDFs. Set the GEMINI_MODEL repository variable if needed. |

The workflow targets 06:17, 12:17 and 18:17 IST. The morning run attempts a digest with recent notices, selected deadline reminders and the study plan. Later scheduled scans attempt alerts for new and retitled notices. Channels without credentials are skipped. Manual runs scan without sending. GitHub may delay schedules. Check Actions for delivery errors. Android checks for new notices on refresh or resume. Daily reminders work independently of cloud delivery.

## Architecture

Python requests and Beautiful Soup → same-host discovery → PyMuPDF text extraction → optional Gemini draft → public JSON → Expo Android app. The app reads data/jobs.json from the main branch through GitHub raw content. No Pages deployment needed. Forks should change the feed URL in mobile/App.tsx.

Treat all hits as leads. Dynamic pages, redirects, certificate errors, scanned PDFs and inaccessible sites can cause omissions. The scanner limits page size and reads up to ten PDF pages. Some official sites require manual review. AI drafts may contain errors. No automatic decision about age relaxation, qualifying experience or eligibility. The public feed never includes a personal profile.

## Development

Use Node 22, Python 3.11 and an Android device or emulator.

    cd mobile
    npm ci
    npx tsc --noEmit
    node --test radar.test.cjs
    npm start

From the repository root in a Python virtual environment run

    pip install -r agent/requirements.txt
    python -m unittest discover -s agent
    python agent/monitor.py

The monitor updates the working copy. Review the feed before committing. Only run agent/digest.py with credentials when ready to send.
