import * as dotenv from "dotenv";

dotenv.config();

const ORG_URL = process.env.ADO_ORG_URL;
const PROJECT = process.env.ADO_PROJECT;
const TOKEN = process.env.ADO_TOKEN;

if (!ORG_URL || !PROJECT || !TOKEN) {
  console.error("Missing ADO_ORG_URL, ADO_PROJECT or ADO_TOKEN in .env");
  process.exit(1);
}

const BASE = `${ORG_URL}/${PROJECT}/_apis`;
const AUTH = Buffer.from(`:${TOKEN}`).toString("base64");
const HEADERS = {
  Authorization: `Basic ${AUTH}`,
  "Content-Type": "application/json",
  Accept: "application/json",
};

async function request<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: HEADERS,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  if (!res.ok) {
    const text = await res.text().catch(() => "(no body)");
    throw new Error(`${method} ${url} → ${res.status} ${res.statusText}: ${text}`);
  }
  return res.json() as Promise<T>;
}

async function findBugIssues(): Promise<Array<{ id: number; fields: { "System.Title": string } }>> {
  const wiql = {
    query: `SELECT [System.Id],[System.Title] FROM WorkItems
            WHERE [System.WorkItemType]='Issue'
            AND [System.Title] CONTAINS 'BUG '
            AND [System.TeamProject]='${PROJECT}'`,
  };

  const result = await request<{ workItems: Array<{ id: number }> }>(
    `${BASE}/wit/wiql?api-version=7.1`,
    "POST",
    wiql
  );

  if (result.workItems.length === 0) return [];

  const allIds = result.workItems.map((w) => w.id);
  const all: Array<{ id: number; fields: { "System.Title": string } }> = [];

  // ADO limits workitems batch GET to 200 items
  for (let i = 0; i < allIds.length; i += 200) {
    const chunk = allIds.slice(i, i + 200).join(",");
    const details = await request<{ value: Array<{ id: number; fields: { "System.Title": string } }> }>(
      `${BASE}/wit/workitems?ids=${chunk}&fields=System.Title&api-version=7.1`,
      "GET"
    );
    all.push(...details.value);
  }

  return all;
}

async function deleteWorkItem(id: number): Promise<void> {
  await request<void>(
    `${BASE}/wit/workitems/${id}?destroy=true&api-version=7.1`,
    "DELETE"
  );
}

async function main() {
  console.log("Searching for BUG Issue work items...");
  const issues = await findBugIssues();

  if (issues.length === 0) {
    console.log("No BUG Issue work items found.");
    return;
  }

  console.log(`Found ${issues.length} issue(s) to delete:\n`);
  issues.forEach((i) => console.log(`  #${i.id} — ${i.fields["System.Title"]}`));
  console.log();

  let deleted = 0;
  for (const issue of issues) {
    try {
      await deleteWorkItem(issue.id);
      console.log(`  ✓ Deleted #${issue.id}`);
      deleted++;
    } catch (err) {
      console.error(`  ✗ Failed to delete #${issue.id}:`, err);
    }
  }

  console.log(`\nDone — ${deleted}/${issues.length} deleted.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
