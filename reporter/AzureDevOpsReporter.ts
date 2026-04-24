import type {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult,
  FullResult,
} from "@playwright/test/reporter";
import * as path from "path";
import * as fs from "fs";
import { AzureDevOpsService } from "./AzureDevOpsService";
import { Outcome, type AzureDevOpsConfig, type TestPointInfo } from "./types";

interface ResultRecord {
  testCase: TestCase;
  result: TestResult;
  adoResultId?: number;
  testPointId?: number;
}

export class AzureDevOpsReporter implements Reporter {
  private service!: AzureDevOpsService;
  private config!: AzureDevOpsConfig;
  private runId?: number;
  private testPoints: TestPointInfo[] = [];
  private resultRecords: ResultRecord[] = [];
  private enabled = false;
  private runName: string;

  constructor(options: Partial<AzureDevOpsConfig> = {}) {
    this.runName = options.runName ?? `Playwright Run — ${new Date().toISOString()}`;

    const orgUrl = options.orgUrl ?? process.env.ADO_ORG_URL;
    const project = options.project ?? process.env.ADO_PROJECT;
    const planId = options.planId ?? Number(process.env.ADO_PLAN_ID);
    const suiteId = options.suiteId ?? Number(process.env.ADO_SUITE_ID);
    const token = options.token ?? process.env.ADO_TOKEN;

    if (!orgUrl || !project || !planId || !suiteId || !token) {
      console.warn(
        "[AzureDevOpsReporter] Missing configuration — reporter is disabled.\n" +
          "  Set ADO_ORG_URL, ADO_PROJECT, ADO_PLAN_ID, ADO_SUITE_ID, ADO_TOKEN."
      );
      return;
    }

    this.config = { orgUrl, project, planId, suiteId, token, runName: this.runName };
    this.service = new AzureDevOpsService(this.config);
    this.enabled = true;
  }

  async onBegin(_config: FullConfig, suite: Suite): Promise<void> {
    if (!this.enabled) return;

    try {
      console.log("[AzureDevOpsReporter] Fetching test points from ADO...");
      this.testPoints = await this.service.getTestPoints();
      console.log(`[AzureDevOpsReporter] Found ${this.testPoints.length} test point(s) in suite.`);

      const pointIds = this.testPoints.map((p) => p.id);
      if (pointIds.length === 0) {
        console.warn("[AzureDevOpsReporter] No test points found — results will not be linked to existing cases.");
      }

      const totalTests = suite.allTests().length;
      const run = await this.service.createTestRun(this.runName, pointIds);
      this.runId = run.id;
      console.log(
        `[AzureDevOpsReporter] Created test run #${run.id} "${run.name}" — ${totalTests} test(s) to run.`
      );
    } catch (err) {
      console.error("[AzureDevOpsReporter] Failed to initialize run:", err);
      this.enabled = false;
    }
  }

  onTestBegin(test: TestCase): void {
    if (!this.enabled) return;
    console.log(`[AzureDevOpsReporter] ▶  ${test.title}`);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (!this.enabled) return;

    const icon = result.status === "passed" ? "✓" : result.status === "failed" ? "✗" : "○";
    console.log(`[AzureDevOpsReporter] ${icon}  ${test.title} (${result.status})`);

    const point = this.findMatchingPoint(test);
    this.resultRecords.push({ testCase: test, result, testPointId: point?.id });
  }

  async onEnd(result: FullResult): Promise<void> {
    if (!this.enabled || !this.runId) return;

    try {
      await this.publishResults();
      await this.uploadFailureArtifacts();
      await this.service.completeTestRun(
        this.runId,
        `Playwright run finished with status: ${result.status}`
      );
      console.log(
        `[AzureDevOpsReporter] Run #${this.runId} completed — status: ${result.status}`
      );
    } catch (err) {
      console.error("[AzureDevOpsReporter] Failed to complete run:", err);
    }
  }

  private findMatchingPoint(test: TestCase): TestPointInfo | undefined {
    if (this.testPoints.length === 0) return undefined;

    const testTitle = test.title.toLowerCase();
    return this.testPoints.find(
      (p) => p.testCaseTitle.toLowerCase() === testTitle
    );
  }

  private statusToOutcome(status: TestResult["status"]): number {
    switch (status) {
      case "passed": return Outcome.Passed;
      case "failed": return Outcome.Failed;
      case "timedOut": return Outcome.Failed;
      case "skipped": return Outcome.NotExecuted;
      default: return Outcome.Blocked;
    }
  }

  private async publishResults(): Promise<void> {
    if (!this.runId) return;

    const adoResults = this.resultRecords
      .filter((r) => r.testPointId !== undefined)
      .map((r) => ({
        testPoint: { id: r.testPointId! },
        outcome: this.statusToOutcome(r.result.status),
        state: "Completed",
        startedDate: new Date(r.result.startTime).toISOString(),
        completedDate: new Date(
          r.result.startTime.getTime() + r.result.duration
        ).toISOString(),
        durationInMs: r.result.duration,
        errorMessage: r.result.error?.message,
        stackTrace: r.result.error?.stack,
        comment: this.buildComment(r.testCase, r.result),
      }));

    if (adoResults.length === 0) {
      console.warn("[AzureDevOpsReporter] No results matched test points — skipping result publish.");
      return;
    }

    const resultIds = await this.service.addTestResults(this.runId, adoResults);
    resultIds.forEach((id, i) => {
      this.resultRecords[i].adoResultId = id;
    });

    console.log(`[AzureDevOpsReporter] Published ${resultIds.length} result(s) to ADO.`);
  }

  private async uploadFailureArtifacts(): Promise<void> {
    if (!this.runId) return;

    const failures = this.resultRecords.filter(
      (r) => r.result.status === "failed" && r.adoResultId !== undefined
    );

    for (const record of failures) {
      const video = record.result.attachments.find(
        (a) => a.name === "video" && a.path
      );
      const screenshot = record.result.attachments.find(
        (a) => a.name === "screenshot" && a.path
      );
      const trace = record.result.attachments.find(
        (a) => a.name === "trace" && a.path
      );

      const toUpload = [video, screenshot, trace].filter(
        (a): a is NonNullable<typeof a> => a !== undefined && a.path !== undefined && fs.existsSync(a.path!)
      );

      for (const attachment of toUpload) {
        try {
          await this.service.addAttachment(
            this.runId!,
            record.adoResultId!,
            attachment.path!,
            path.basename(attachment.path!),
            `${attachment.name} for failed test: ${record.testCase.title}`
          );
          console.log(
            `[AzureDevOpsReporter] Uploaded ${attachment.name} for "${record.testCase.title}"`
          );
        } catch (err) {
          console.error(
            `[AzureDevOpsReporter] Failed to upload ${attachment.name}:`,
            err
          );
        }
      }
    }
  }

  private buildComment(test: TestCase, result: TestResult): string {
    const lines = [
      `Test: ${test.title}`,
      `File: ${test.location.file}:${test.location.line}`,
      `Duration: ${result.duration}ms`,
      `Browser: ${test.parent?.project()?.name ?? "unknown"}`,
    ];
    if (result.error?.message) {
      lines.push(`\nError: ${result.error.message}`);
    }
    return lines.join("\n");
  }

  printsToStdio(): boolean {
    return true;
  }
}

export default AzureDevOpsReporter;
