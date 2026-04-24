import Link from "next/link";

const features = [
  {
    title: "Calculator",
    description: "Perform arithmetic operations with our interactive calculator.",
    href: "/calculator",
    icon: "🧮",
    testId: "feature-calculator",
  },
  {
    title: "Contact Form",
    description: "Send us a message using our validated contact form.",
    href: "/contact",
    icon: "✉️",
    testId: "feature-contact",
  },
  {
    title: "About",
    description: "Learn more about this project and its technologies.",
    href: "/about",
    icon: "ℹ️",
    testId: "feature-about",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="text-center py-16" data-testid="hero-section">
        <h1 className="text-4xl font-bold text-gray-900 mb-4" data-testid="hero-title">
          Azure DevOps Playwright Showcase
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto" data-testid="hero-subtitle">
          A Next.js demo application with end-to-end Playwright tests and custom
          Azure DevOps reporter integration.
        </p>
        <div className="mt-8 flex gap-4 justify-center">
          <Link
            href="/calculator"
            data-testid="cta-try-calculator"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Try Calculator
          </Link>
          <Link
            href="/contact"
            data-testid="cta-contact"
            className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-medium hover:border-blue-600 hover:text-blue-600 transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </section>

      <section data-testid="features-section">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">
          Explore the App
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((f) => (
            <Link
              key={f.href}
              href={f.href}
              data-testid={f.testId}
              className="block bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md hover:border-blue-300 transition-all"
            >
              <div className="text-4xl mb-3">{f.icon}</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{f.title}</h3>
              <p className="text-gray-600 text-sm">{f.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section
        className="bg-blue-50 rounded-xl p-8 border border-blue-100"
        data-testid="stats-section"
      >
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Project Stats</h2>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div data-testid="stat-pages">
            <div className="text-3xl font-bold text-blue-600">4</div>
            <div className="text-sm text-gray-500">Pages</div>
          </div>
          <div data-testid="stat-tests">
            <div className="text-3xl font-bold text-blue-600">15+</div>
            <div className="text-sm text-gray-500">E2E Tests</div>
          </div>
          <div data-testid="stat-integrations">
            <div className="text-3xl font-bold text-blue-600">1</div>
            <div className="text-sm text-gray-500">ADO Integration</div>
          </div>
        </div>
      </section>
    </div>
  );
}
