import * as fs from "node:fs";
import type {
  AzureDevOpsConfig,
  TestPointInfo,
  TestRunResult,
  AdoTestResult,
  AdoAttachment,
} from "./types";

export class AzureDevOpsService {
  private readonly baseUrl: string;
  private readonly headers: Record<string, string>;

  constructor(private readonly config: AzureDevOpsConfig) {
    this.baseUrl = `${config.orgUrl}/${config.project}/_apis`;
    const encoded = Buffer.from(`:${config.token}`).toString("base64");
    this.headers = {
      Authorization: `Basic ${encoded}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }

  private async request<T>(
    path: string,
    method: string,
    body?: unknown
  ): Promise<T> {
    const url = `${this.baseUrl}/${path}`;
    const response = await fetch(url, {
      method,
      headers: this.headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "(no body)");
      throw new Error(
        `ADO API ${method} ${url} → ${response.status} ${response.statusText}: ${text}`
      );
    }

    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  async getTestPoints(): Promise<TestPointInfo[]> {
    const { planId, suiteId } = this.config;
    const data = await this.request<{ value: Array<{ id: number; testCaseReference: { id: string; name: string } }> }>(
      `testplan/plans/${planId}/suites/${suiteId}/testpoint?api-version=7.1`,
      "GET"
    );
    return (data.value ?? []).map((p) => ({
      id: p.id,
      testCaseId: Number.parseInt(p.testCaseReference.id, 10),
      testCaseTitle: p.testCaseReference.name,
    }));
  }

  async createTestRun(name: string, testPointIds: number[]): Promise<TestRunResult> {
    const { planId } = this.config;
    const run = await this.request<{ id: number; name: string; url: string }>(
      "test/runs?api-version=7.1",
      "POST",
      {
        name,
        plan: { id: planId },
        pointIds: testPointIds,
        isAutomated: true,
        state: "InProgress",
      }
    );
    return { id: run.id, name: run.name, url: run.url };
  }

  async addTestResults(runId: number, results: AdoTestResult[]): Promise<number[]> {
    const created = await this.request<{ value: Array<{ id: number }> }>(
      `test/runs/${runId}/results?api-version=7.1`,
      "POST",
      results
    );
    return (created.value ?? []).map((r) => r.id);
  }

  async updateTestResults(runId: number, results: Array<AdoTestResult & { id: number }>): Promise<void> {
    await this.request(
      `test/runs/${runId}/results?api-version=7.1`,
      "PATCH",
      results
    );
  }

  async completeTestRun(runId: number, comment?: string): Promise<void> {
    await this.request(`test/runs/${runId}?api-version=7.1`, "PATCH", {
      state: "Completed",
      comment: comment ?? "Completed by Playwright AzureDevOpsReporter",
    });
  }

  async addAttachment(
    runId: number,
    resultId: number,
    filePath: string,
    fileName: string,
    comment: string
  ): Promise<void> {
    const content = fs.readFileSync(filePath);
    const stream = content.toString("base64");

    const attachment: AdoAttachment = {
      stream,
      fileName,
      comment,
      attachmentType: "GeneralAttachment",
    };

    await this.request(
      `test/runs/${runId}/results/${resultId}/attachments?api-version=7.1`,
      "POST",
      attachment
    );
  }

  async createTestCase(title: string): Promise<number> {
    return this.createWorkItem("Test%20Case", [
      { op: "add", path: "/fields/System.Title", value: title },
    ]);
  }

  async createIssue(title: string, description: string): Promise<number> {
    return this.createWorkItem("Issue", [
      { op: "add", path: "/fields/System.Title", value: title },
      { op: "add", path: "/fields/System.Description", value: description },
    ]);
  }

  async uploadWorkItemAttachment(filePath: string, fileName: string): Promise<string> {
    const url = `${this.baseUrl}/wit/attachments?fileName=${encodeURIComponent(fileName)}&api-version=7.1`;
    const content = fs.readFileSync(filePath);
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: this.headers.Authorization,
        "Content-Type": "application/octet-stream",
        Accept: this.headers.Accept,
      },
      body: content,
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "(no body)");
      throw new Error(`ADO API POST ${url} → ${response.status} ${response.statusText}: ${text}`);
    }
    const attachment = await response.json() as { url: string };
    return attachment.url;
  }

  async attachToWorkItem(workItemId: number, attachmentUrl: string, comment: string): Promise<void> {
    const url = `${this.baseUrl}/wit/workitems/${workItemId}?api-version=7.1`;
    const response = await fetch(url, {
      method: "PATCH",
      headers: { ...this.headers, "Content-Type": "application/json-patch+json" },
      body: JSON.stringify([{
        op: "add",
        path: "/relations/-",
        value: {
          rel: "AttachedFile",
          url: attachmentUrl,
          attributes: { comment },
        },
      }]),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "(no body)");
      throw new Error(`ADO API PATCH ${url} → ${response.status} ${response.statusText}: ${text}`);
    }
  }

  private async createWorkItem(type: string, ops: Array<{ op: string; path: string; value: string }>): Promise<number> {
    const url = `${this.baseUrl}/wit/workitems/$${type}?api-version=7.1`;
    const response = await fetch(url, {
      method: "POST",
      headers: { ...this.headers, "Content-Type": "application/json-patch+json" },
      body: JSON.stringify(ops),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "(no body)");
      throw new Error(`ADO API POST ${url} → ${response.status} ${response.statusText}: ${text}`);
    }
    const workItem = await response.json() as { id: number };
    return workItem.id;
  }

  async addTestCaseToSuite(testCaseId: number): Promise<void> {
    const { planId, suiteId } = this.config;
    await this.request(
      `testplan/plans/${planId}/suites/${suiteId}/testcase?api-version=7.1`,
      "POST",
      { testCases: [{ workItem: { id: testCaseId } }] }
    );
  }
}
