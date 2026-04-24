# Azure DevOps Playwright Reporter Showcase

A Next.js demo application with end-to-end Playwright tests and a **custom Azure DevOps reporter** that publishes test results, attaches failure videos, and tracks test cases against ADO Test Plans.

## What It Does

```
Playwright tests run  →  Custom ADO Reporter  →  Azure DevOps Test Plan
                                ↓
                         Creates Test Run
                         Publishes results
                         Uploads videos for failures
                         Closes run with summary
```

## Project Structure

```
├── app/                      Next.js App Router pages
│   ├── page.tsx              Home / landing page
│   ├── calculator/page.tsx   Interactive calculator
│   ├── contact/page.tsx      Validated contact form
│   └── about/page.tsx        Static info page
├── tests/
│   ├── home.spec.ts          Home page tests (7 tests)
│   ├── calculator.spec.ts    Calculator tests (13 tests)
│   ├── contact.spec.ts       Contact form tests (10 tests)
│   └── about.spec.ts         About page tests (4 tests)
├── reporter/
│   ├── AzureDevOpsReporter.ts   Playwright Reporter implementation
│   ├── AzureDevOpsService.ts    Azure DevOps REST API client
│   └── types.ts                 Shared types
└── .github/workflows/
    └── playwright.yml           CI pipeline
```

## Quick Start

```bash
npm install
npx playwright install --with-deps chromium
npm run build

# Run without ADO (reporter is automatically disabled)
npm run start &
npm test

# Run with ADO integration
cp .env.example .env   # fill in your values
npm test
```

## Azure DevOps Setup (Free Account)

### 1. Create a free Azure DevOps organization

1. Go to [dev.azure.com](https://dev.azure.com)
2. Sign in with a Microsoft account (create one free if needed)
3. Create a new organization — it is **free** for up to 5 users and unlimited public projects

### 2. Create a project

1. Inside your organization, click **New project**
2. Name it (e.g. `PlaywrightDemo`), choose **Public** visibility

### 3. Create a Test Plan and Test Suite

1. Go to **Test Plans** (left sidebar)
2. Click **New Test Plan** → name it (e.g. `Playwright E2E`)
3. Click on the plan → **New Suite** → **Static suite** → name it (e.g. `Regression`)
4. Note the `planId` and `suiteId` from the URL:
   ```
   https://dev.azure.com/YOUR_ORG/PlaywrightDemo/_testManagement/define?planId=1&suiteId=2
   ```

### 4. Add test cases to the suite

Add test cases whose titles **exactly match** your Playwright test names. Examples:
- `adds two numbers correctly`
- `submits form successfully with valid data`
- `displays hero section with correct heading`

Each matched test case will have its result updated (Passed/Failed) and failures will get the video attached.

### 5. Create a Personal Access Token (PAT)

1. Click your avatar (top right) → **User settings** → **Personal access tokens**
2. Click **New Token**
3. Give it a name, set expiry, select **Custom defined** scope
4. Under **Test Management** check **Read & write**
5. Copy the generated token — you only see it once

### 6. Set environment variables

```bash
# .env (local development)
ADO_ORG_URL=https://dev.azure.com/YOUR_ORG
ADO_PROJECT=PlaywrightDemo
ADO_PLAN_ID=1
ADO_SUITE_ID=2
ADO_TOKEN=your_pat_token_here
```

### 7. GitHub Actions Secrets

In your GitHub repo → **Settings → Secrets and variables → Actions**, add:

| Secret name   | Value                             |
|---------------|-----------------------------------|
| `ADO_ORG_URL` | `https://dev.azure.com/YOUR_ORG`  |
| `ADO_PROJECT` | `PlaywrightDemo`                  |
| `ADO_PLAN_ID` | `1`                               |
| `ADO_SUITE_ID`| `2`                               |
| `ADO_TOKEN`   | your PAT token                    |

## How the Reporter Works

### `AzureDevOpsReporter` lifecycle

| Playwright hook | What happens |
|-----------------|-------------|
| `onBegin`       | Fetches existing test points from the ADO suite, creates a new Test Run |
| `onTestBegin`   | Logs test start to console |
| `onTestEnd`     | Records result locally (doesn't call API yet) |
| `onEnd`         | Publishes all results to ADO, uploads video/screenshot/trace for failures, closes the run |

### Test case matching

The reporter matches Playwright test titles to ADO test case titles (case-insensitive exact match). Tests without a match are still executed but won't be linked to an ADO test case.

### Artifacts uploaded for failures

For each failed test that has a matched ADO test case, the reporter uploads:
- **Video** (`.webm`) — full test recording
- **Screenshot** — screenshot at point of failure
- **Trace** — Playwright trace file (viewable with `npx playwright show-trace`)

## Reporter Configuration

The reporter accepts these options in `playwright.config.ts` (all fall back to env vars):

```typescript
reporter: [
  ["./reporter/AzureDevOpsReporter.ts", {
    orgUrl: "https://dev.azure.com/YOUR_ORG",
    project: "YourProject",
    planId: 1,
    suiteId: 2,
    token: "your_pat",
    runName: "My Custom Run Name",   // optional
  }]
]
```

## GitHub Actions CI

The workflow (`.github/workflows/playwright.yml`) runs on every push/PR:

1. Builds the Next.js app
2. Runs tests in parallel across chromium, firefox, webkit
3. The ADO reporter publishes results to your Test Plan after each browser run
4. Playwright HTML report is uploaded as a GitHub Actions artifact (14 day retention)
5. Test videos for failures are uploaded as artifacts (7 day retention)

## Available npm Scripts

| Script              | Description                        |
|---------------------|------------------------------------|
| `npm run dev`       | Start Next.js dev server           |
| `npm run build`     | Production build                   |
| `npm run start`     | Start production server            |
| `npm test`          | Run all Playwright tests           |
| `npm run test:headed` | Run with visible browser         |
| `npm run test:ui`   | Open Playwright UI mode            |
| `npm run test:chromium` | Run chromium tests only       |
| `npm run test:report` | Open last HTML report            |
