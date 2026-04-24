const stack = [
  { name: "Next.js 14", role: "React framework with App Router", icon: "▲" },
  { name: "TypeScript", role: "Type-safe JavaScript", icon: "TS" },
  { name: "Tailwind CSS", role: "Utility-first styling", icon: "🎨" },
  { name: "Playwright", role: "End-to-end testing framework", icon: "🎭" },
  { name: "Azure DevOps", role: "Test management & CI/CD", icon: "☁️" },
  { name: "GitHub Actions", role: "Automated workflows", icon: "⚙️" },
];

const features = [
  {
    title: "Custom ADO Reporter",
    description:
      "A bespoke Playwright reporter that publishes test results directly to Azure DevOps Test Plans, including video attachments for failures.",
  },
  {
    title: "Video on Failure",
    description:
      "When a test fails, Playwright captures a video recording which is automatically uploaded as an attachment to the Azure DevOps test result.",
  },
  {
    title: "GitHub Actions CI",
    description:
      "A complete CI pipeline that runs Playwright tests on every push and pull request, then reports results to Azure DevOps.",
  },
  {
    title: "Test Suite Tracking",
    description:
      "The reporter checks which test cases exist in the Azure DevOps test suite and updates their status (Passed/Failed/Blocked) after each run.",
  },
];

export default function AboutPage() {
  return (
    <div className="space-y-12" data-testid="about-page">
      <div className="text-center py-8">
        <h1 className="text-3xl font-bold text-gray-900" data-testid="about-title">
          About This Project
        </h1>
        <p className="text-gray-500 mt-2 max-w-xl mx-auto">
          A showcase of integrating Playwright end-to-end tests with Azure DevOps
          Test Plans using a custom reporter.
        </p>
      </div>

      <section data-testid="about-features">
        <h2 className="text-xl font-semibold text-gray-800 mb-5">Key Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm"
              data-testid={`feature-${f.title.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <h3 className="font-semibold text-gray-900 mb-1">{f.title}</h3>
              <p className="text-sm text-gray-600">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section data-testid="about-stack">
        <h2 className="text-xl font-semibold text-gray-800 mb-5">Tech Stack</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {stack.map((item) => (
            <div
              key={item.name}
              className="flex items-start gap-3 bg-white rounded-lg border border-gray-200 p-4"
              data-testid={`stack-${item.name.toLowerCase().replace(/[\s.]+/g, "-")}`}
            >
              <span className="text-xl w-8 text-center shrink-0">{item.icon}</span>
              <div>
                <div className="font-medium text-gray-900 text-sm">{item.name}</div>
                <div className="text-xs text-gray-500">{item.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        className="bg-gray-900 text-white rounded-xl p-8"
        data-testid="about-architecture"
      >
        <h2 className="text-xl font-semibold mb-4">How It Works</h2>
        <ol className="space-y-3">
          {[
            "Playwright tests run against this Next.js app",
            "The custom AzureDevOpsReporter hooks into Playwright lifecycle events",
            "On test run start, a new Test Run is created in Azure DevOps",
            "Each test result (pass/fail/skip) is published to the Test Run",
            "Failed tests have their video recording uploaded as an attachment",
            "On run complete, the Test Run is closed with a summary",
            "The GitHub Actions badge reflects the overall test status",
          ].map((step, i) => (
            <li key={i} className="flex gap-3 text-sm" data-testid={`step-${i + 1}`}>
              <span className="bg-blue-600 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold shrink-0">
                {i + 1}
              </span>
              <span className="text-gray-300">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
