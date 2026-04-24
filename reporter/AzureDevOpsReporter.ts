import type {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult,
  FullResult,
} from "@playwright/test/reporter";
import * as path from "node:path";
import * as fs from "node:fs";
import { AzureDevOpsService } from "./AzureDevOpsService";
import { Outcome, type AzureDevOpsConfig, type TestPointInfo } from "./types";

interface ResultRecord {
  testCase: TestCase;
  result: TestResult;
}

interface MatchedRecord extends ResultRecord {
  point?: TestPointInfo;
}

export class AzureDevOpsReporter implements Reporter {
  private service!: AzureDevOpsService;
  private readonly config!: AzureDevOpsConfig;
  private readonly resultRecords: ResultRecord[] = [];
  private readonly enabled: boolean = false;
  private readonly runName: string;
  private readonly reportIssues: boolean;

  constructor(options: Partial<AzureDevOpsConfig> = {}) {
    this.runName = options.runName ?? `Playwright Run — ${AzureDevOpsReporter.timestamp(new Date())}`;
    this.reportIssues = options.reportIssues ?? process.env.ADO_REPORT_ISSUES === "true";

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

    if (this.reportIssues) {
      console.log("[AzureDevOpsReporter] Issue reporting ENABLED — failures will create Issue work items.");
    }
  }

  onBegin(_config: FullConfig, suite: Suite): void {
    if (!this.enabled) return;
    console.log(`[AzureDevOpsReporter] Collecting results for ${suite.allTests().length} test(s)...`);
  }

  onTestBegin(test: TestCase): void {
    if (!this.enabled) return;
    console.log(`[AzureDevOpsReporter] ▶  ${test.title}`);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (!this.enabled) return;
    const icon = result.status === "passed" ? "✓" : result.status === "failed" ? "✗" : "○";
    console.log(`[AzureDevOpsReporter] ${icon}  ${test.title} (${result.status})`);
    this.resultRecords.push({ testCase: test, result });
  }

  async onEnd(fullResult: FullResult): Promise<void> {
    if (!this.enabled) return;

    try {
      // 1. Fetch test points from ADO suite
      console.log("[AzureDevOpsReporter] Fetching test points from ADO...");
      const testPoints = await this.service.getTestPoints();
      console.log(`[AzureDevOpsReporter] Found ${testPoints.length} test point(s).`);

      // 2. Match each result to its ADO test point by title
      const matched: MatchedRecord[] = this.resultRecords.map((record) => ({
        ...record,
        point: testPoints.find(
          (p) => p.testCaseTitle.toLowerCase() === record.testCase.title.toLowerCase()
        ),
      }));

      // 3. Create the test run
      const pointIds = matched.filter((r) => r.point !== undefined).map((r) => r.point!.id);
      const run = await this.service.createTestRun(this.runName, pointIds);
      console.log(`[AzureDevOpsReporter] Created test run #${run.id} "${run.name}" — ${this.resultRecords.length} test(s).`);

      // 4. Publish pass/fail results to the run
      const resultIdMap = await this.publishResults(run.id, matched);

      // 5. Upload video/screenshot/trace to each failed test result
      await this.uploadArtifacts(run.id, matched, resultIdMap);

      // 6. Optionally create Issue work items for failures with video attached
      if (this.reportIssues) {
        await this.createFailureBugs(matched);
      }

      // 7. Mark the run complete
      await this.service.completeTestRun(run.id, `Playwright run finished — status: ${fullResult.status}`);
      console.log(`[AzureDevOpsReporter] Run #${run.id} completed — status: ${fullResult.status}`);

    } catch (err) {
      console.error("[AzureDevOpsReporter] Failed:", err);
    }
  }

  private async publishResults(runId: number, matched: MatchedRecord[]): Promise<Map<MatchedRecord, number>> {
    const toPublish = matched.filter((r) => r.point !== undefined);

    if (toPublish.length === 0) {
      console.warn("[AzureDevOpsReporter] No results matched test points — skipping result publish.");
      return new Map();
    }

    const adoResults = toPublish.map((r) => ({
      testPoint: { id: r.point!.id },
      testCase: { id: r.point!.testCaseId },
      testCaseRevision: 1,
      testCaseTitle: r.point!.testCaseTitle,
      outcome: this.statusToOutcome(r.result.status),
      state: "Completed",
      startedDate: new Date(r.result.startTime).toISOString(),
      completedDate: new Date(r.result.startTime.getTime() + r.result.duration).toISOString(),
      durationInMs: r.result.duration,
      errorMessage: r.result.error?.message,
      stackTrace: r.result.error?.stack,
      comment: this.buildComment(r.testCase, r.result),
    }));

    const resultIds = await this.service.addTestResults(runId, adoResults);
    const resultIdMap = new Map<MatchedRecord, number>();
    toPublish.forEach((r, i) => {
      if (resultIds[i] !== undefined) resultIdMap.set(r, resultIds[i]);
    });

    console.log(`[AzureDevOpsReporter] Published ${resultIds.length} result(s).`);
    return resultIdMap;
  }

  private async uploadArtifacts(
    runId: number,
    matched: MatchedRecord[],
    resultIdMap: Map<MatchedRecord, number>
  ): Promise<void> {
    const failures = matched.filter((r) => r.result.status === "failed");

    for (const record of failures) {
      const resultId = resultIdMap.get(record);
      if (resultId === undefined) continue;

      const videoPath = AzureDevOpsReporter.resolveVideo(record);
      const fromAttachments = record.result.attachments.filter(
        (a) => ["screenshot", "trace"].includes(a.name) && a.path && fs.existsSync(a.path)
      );
      const toUpload = [
        ...(videoPath ? [{ name: "video", path: videoPath, contentType: "video/webm" }] : []),
        ...fromAttachments,
      ];

      for (const attachment of toUpload) {
        try {
          await this.service.addAttachment(
            runId,
            resultId,
            attachment.path!,
            path.basename(attachment.path!),
            `${attachment.name} for: ${record.testCase.title}`
          );
          console.log(`[AzureDevOpsReporter] Uploaded ${attachment.name} for "${record.testCase.title}"`);
        } catch (err) {
          console.error(`[AzureDevOpsReporter] Failed to upload ${attachment.name}:`, err);
        }
      }
    }
  }

  private async createFailureBugs(matched: MatchedRecord[]): Promise<void> {
    const failures = matched.filter(
      (r) => r.result.status === "failed" || r.result.status === "timedOut"
    );

    for (const record of failures) {
      try {
        const timestamp = AzureDevOpsReporter.timestamp(record.result.startTime);
        const bugTitle = `BUG ${timestamp} ${record.testCase.title}`;
        const issueId = await this.service.createIssue(
          bugTitle,
          this.buildBugDescription(record.testCase, record.result)
        );
        console.log(`[AzureDevOpsReporter] Created issue #${issueId}: "${bugTitle}"`);

        const videoPath = AzureDevOpsReporter.resolveVideo(record);
        if (videoPath) {
          const attachmentUrl = await this.service.uploadWorkItemAttachment(
            videoPath,
            path.basename(videoPath)
          );
          await this.service.attachToWorkItem(issueId, attachmentUrl, `E2E video for: ${record.testCase.title}`);
          console.log(`[AzureDevOpsReporter] Attached video to issue #${issueId}`);
        } else {
          console.warn(`[AzureDevOpsReporter] No video for "${record.testCase.title}" (${record.testCase.parent?.project()?.name ?? "unknown"}) — skipping attachment`);
        }
      } catch (err) {
        console.error(`[AzureDevOpsReporter] Failed to create issue for "${record.testCase.title}":`, err);
      }
    }
  }

  private static findVideoOnDisk(title: string, browser: string): string | undefined {
    const outputDir = path.resolve("test-results");
    if (!fs.existsSync(outputDir)) return undefined;

    const suffix = `-${browser.toLowerCase()}`;
    const words = title.toLowerCase()
      .replaceAll(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 3);

    if (words.length === 0) return undefined;

    const best = fs.readdirSync(outputDir)
      .filter((d) => d.endsWith(suffix))
      .map((d) => ({
        videoPath: path.join(outputDir, d, "video.webm"),
        score: words.filter((w) => d.toLowerCase().includes(w)).length,
      }))
      .filter((d) => fs.existsSync(d.videoPath) && d.score > 0)
      .sort((a, b) => b.score - a.score)[0];

    return best?.videoPath;
  }

  private static resolveVideo(record: MatchedRecord): string | undefined {
    const fromAttachments = record.result.attachments.find(
      (a) => a.name === "video" && a.path && fs.existsSync(a.path)
    )?.path;
    if (fromAttachments) return fromAttachments;

    const browser = record.testCase.parent?.project()?.name ?? "";
    return AzureDevOpsReporter.findVideoOnDisk(record.testCase.title, browser);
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

  private buildBugDescription(test: TestCase, result: TestResult): string {
    const lines = [
      `<b>Test:</b> ${test.title}`,
      `<b>File:</b> ${test.location.file}:${test.location.line}`,
      `<b>Duration:</b> ${result.duration}ms`,
      `<b>Browser:</b> ${test.parent?.project()?.name ?? "unknown"}`,
    ];
    if (result.error?.message) lines.push(`<br/><b>Error:</b><br/><pre>${result.error.message}</pre>`);
    if (result.error?.stack) lines.push(`<br/><b>Stack trace:</b><br/><pre>${result.error.stack}</pre>`);
    return lines.join("<br/>");
  }

  private buildComment(test: TestCase, result: TestResult): string {
    const lines = [
      `Test: ${test.title}`,
      `File: ${test.location.file}:${test.location.line}`,
      `Duration: ${result.duration}ms`,
      `Browser: ${test.parent?.project()?.name ?? "unknown"}`,
    ];
    if (result.error?.message) lines.push(`\nError: ${result.error.message}`);
    return lines.join("\n");
  }

  private static timestamp(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  printsToStdio(): boolean {
    return true;
  }
}

export default AzureDevOpsReporter;
