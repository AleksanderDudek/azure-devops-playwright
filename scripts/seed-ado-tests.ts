/**
 * Creates ADO test cases for every Playwright test and adds them to the suite.
 * Run once: npx ts-node --esm scripts/seed-ado-tests.ts
 * (or: npx tsx scripts/seed-ado-tests.ts)
 */

import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config();

const ORG_URL = process.env.ADO_ORG_URL!;
const PROJECT = process.env.ADO_PROJECT!;
const PLAN_ID = process.env.ADO_PLAN_ID!;
const SUITE_ID = process.env.ADO_SUITE_ID!;
const TOKEN = process.env.ADO_TOKEN!;

if (!ORG_URL || !PROJECT || !PLAN_ID || !SUITE_ID || !TOKEN) {
  console.error("Missing required env vars. Check your .env file.");
  process.exit(1);
}

const BASE_URL = `${ORG_URL}/${PROJECT}/_apis`;
const AUTH = Buffer.from(`:${TOKEN}`).toString("base64");

const headers = {
  Authorization: `Basic ${AUTH}`,
  Accept: "application/json",
};

async function request<T>(url: string, method: string, body?: unknown, contentType = "application/json"): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { ...headers, "Content-Type": contentType },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "(no body)");
    throw new Error(`${method} ${url} → ${res.status} ${res.statusText}: ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

function extractTestTitles(filePath: string): string[] {
  const content = fs.readFileSync(filePath, "utf-8");
  const titles: string[] = [];
  // Match: test("title", ...) or test('title', ...)
  const regex = /^\s*test\s*\(\s*["'`](.+?)["'`]\s*,/gm;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    titles.push(match[1]);
  }
  return titles;
}

async function getExistingTestCaseTitles(): Promise<Set<string>> {
  const data = await request<{ value: Array<{ testCase: { name: string } }> }>(
    `${BASE_URL}/testplan/plans/${PLAN_ID}/suites/${SUITE_ID}/testpoint?api-version=7.1`,
    "GET"
  );
  return new Set((data.value ?? []).map((p) => p.testCase.name.toLowerCase()));
}

async function createTestCase(title: string): Promise<number> {
  const workItem = await request<{ id: number }>(
    `${BASE_URL}/wit/workitems/$Test%20Case?api-version=7.1`,
    "POST",
    [{ op: "add", path: "/fields/System.Title", value: title }],
    "application/json-patch+json"
  );
  return workItem.id;
}

async function addTestCaseToSuite(testCaseId: number): Promise<void> {
  await request(
    `${BASE_URL}/testplan/plans/${PLAN_ID}/suites/${SUITE_ID}/testcase?api-version=7.1`,
    "POST",
    { testCases: [{ workItem: { id: testCaseId } }] }
  );
}

async function main() {
  const testsDir = path.join(process.cwd(), "tests");
  const specFiles = fs.readdirSync(testsDir).filter((f) => f.endsWith(".spec.ts"));

  const allTitles: string[] = [];
  for (const file of specFiles) {
    const titles = extractTestTitles(path.join(testsDir, file));
    console.log(`  ${file}: ${titles.length} test(s) found`);
    allTitles.push(...titles);
  }

  console.log(`\nTotal tests found: ${allTitles.length}`);
  console.log("Fetching existing test cases from ADO suite...");

  const existing = await getExistingTestCaseTitles();
  console.log(`Existing test cases in suite: ${existing.size}`);

  const toCreate = allTitles.filter((t) => !existing.has(t.toLowerCase()));
  console.log(`New test cases to create: ${toCreate.length}\n`);

  for (const title of toCreate) {
    try {
      const id = await createTestCase(title);
      await addTestCaseToSuite(id);
      console.log(`  ✓ Created & added: "${title}" (ID: ${id})`);
    } catch (err) {
      console.error(`  ✗ Failed: "${title}"\n    ${err}`);
    }
  }

  console.log("\nDone. Run your Playwright tests now — results will appear in ADO.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
