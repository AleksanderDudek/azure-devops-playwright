export interface AzureDevOpsConfig {
  orgUrl: string;          // e.g. https://dev.azure.com/myorg
  project: string;         // e.g. MyProject
  planId: number;          // Test Plan ID
  suiteId: number;         // Test Suite ID
  token: string;           // PAT token
  runName?: string;        // Optional custom run name
}

export interface TestPointInfo {
  id: number;
  testCaseId: number;
  testCaseTitle: string;
}

export interface TestRunResult {
  id: number;
  name: string;
  url: string;
}

export interface TestResultOutcome {
  Passed: 2;
  Failed: 3;
  Blocked: 6;
  NotExecuted: 7;
}

export const Outcome: TestResultOutcome = {
  Passed: 2,
  Failed: 3,
  Blocked: 6,
  NotExecuted: 7,
};

export interface AdoTestResult {
  id?: number;
  testPoint: { id: number };
  outcome: number;
  state: string;
  startedDate: string;
  completedDate: string;
  durationInMs: number;
  errorMessage?: string;
  stackTrace?: string;
  comment?: string;
}

export interface AdoAttachment {
  stream: string;         // base64 encoded file content
  fileName: string;
  comment: string;
  attachmentType: string;
}
