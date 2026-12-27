# Launchpad · JSSATE Bengaluru

[Open the mobile demo](https://launchpad-jssateb.vercel.app/) · [College placement page](https://jssateb.ac.in/placement)

<img src="public/qr.png" width="155" alt="Scan to open Launchpad on a phone">

Launchpad helps students explore historical campus placement offers, experiment with fictional hiring criteria and practise interviews. This is a BCS515B student project using JSSATEB’s 2023 company-wise report.

## A short demonstration

1. Tap **Branch insights**, then **CSE**. The report lists 220 CSE offers. Expand the table and open its source PDF.
2. Ask **Highest package for CSE** (Kickdrum, ₹14.87 LPA) and compare with **Highest package overall** (Juspay, ₹21 LPA).
3. Choose **New chat → Eligibility demo**. Select the 7.5 CGPA, CSE, zero-backlog sample. Adding a backlog changes the result from two eligible drives to one. The assistant explains why.
4. Choose **Interview prep → Mock interview prompt**. Edit the prompt and press send for Gemini. The other steps use no Gemini requests.

## Run locally

With Python 3.10+ and a virtual environment:

```sh
python -m pip install -r requirements.txt
python server.py
```

Visit `http://localhost:8181` or open the laptop’s LAN address on port 8181 from a phone on the same trusted network. Stop with Ctrl+C. No frontend build is needed. Run `node test.mjs` (Node 20+) for local report and conversation checks; these examples do not measure accuracy on unseen questions.

For optional Gemini support, set the `GEMINI_API_KEY` environment variable or use a local file at `~/.config/launchpad/gemini.key`. The default `GEMINI_MODEL` is `gemini-3.1-flash-lite`. Keep secrets out of `public/` and Git. On Vercel, use the repository root, `vercel.json` and a sensitive production environment variable. `public/qr.png` points at the demo URL above; regenerate it if the domain changes.

## How it works

- `public/assistant.mjs`: TF-IDF cosine similarity for intent detection, rules for company/branch/CTC filters, offer-weighted statistics and a separate conversational eligibility simulator. The parser supports common English phrases, not arbitrary questions. The actual report provides no eligibility cutoffs or upcoming schedule.
- `public/app.js`: renders the conversation, clickable charts and expandable tables. Chats stay in tab memory until cleared or reloaded. Only an explicitly sent Gemini question and public report go to Google; previous turns are excluded. Keep personal details out of prompts and verify AI-generated claims.
- `api/ask.py`: server-side Gemini request, with no automatic retries. Answers are cached in memory for up to 24 hours. Each running instance permits 10 uncached requests per rolling day with at least 15 seconds between them. Restarts and multiple serverless instances mean this is not an account-wide quota.
- `public/report.json`: a snapshot of [the 2023 batch PDF](https://jssateb.ac.in/assets/Placemetnt%20Data%20-%202023%20Batch%20Till%20Date..pdf). Each row contains the company, eight branch counts, total offers and CTC in lakhs. The total column lists **642 offers**, not unique students. Branch columns add up to **653**. Figures are shown separately rather than silently reconciling them.
- `import_data.py`: refreshes the specific 2023 report from the college page. Install `beautifulsoup4` and Poppler’s `pdftotext` first. Review schema and figures before switching years, then restart or redeploy.

The two-colour campus illustration is adapted from JSSATEB’s [A Block photograph](https://jssateb.ac.in/jss-home-images/6.webp). DM Sans and Newsreader are bundled locally with their font licenses.
