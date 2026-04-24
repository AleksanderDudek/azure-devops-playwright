import * as fs from "fs";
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
      body: body !== undefined ? JSON.stringify(body) : undefined,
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
    const data = await this.request<{ value: Array<{ id: number; testCase: { id: string; name: string } }> }>(
      `testplan/plans/${planId}/suites/${suiteId}/testpoint?api-version=7.1`,
      "GET"
    );
    return (data.value ?? []).map((p) => ({
      id: p.id,
      testCaseId: parseInt(p.testCase.id, 10),
      testCaseTitle: p.testCase.name,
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
    const url = `${this.baseUrl}/wit/workitems/$Test%20Case?api-version=7.1`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        ...this.headers,
        "Content-Type": "application/json-patch+json",
      },
      body: JSON.stringify([{ op: "add", path: "/fields/System.Title", value: title }]),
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
