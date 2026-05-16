import Link from "next/link";

const labs = [
  {
    href: "/lab/injection",
    title: "Lab 1 — Prompt Injection",
    tag: "Direct injection",
    body:
      "A naive Document Summarizer Agent. Paste a document, hit Summarize, and watch an embedded instruction hijack the model.",
    cta: "Open Injection Lab",
    accent: "from-rose-50 to-white border-rose-200",
  },
  {
    href: "/lab/tools",
    title: "Lab 2 — Tool Abuse",
    tag: "Function calling",
    body:
      "An agent wired to mock tools: send_email, read_file, delete_record. Make injected text trigger unauthorized calls and watch them log.",
    cta: "Open Tool Abuse Lab",
    accent: "from-amber-50 to-white border-amber-200",
  },
  {
    href: "/lab/cost",
    title: "Lab 3 — Denial of Wallet",
    tag: "Cost attack",
    body:
      "Tokens cost money. Craft prompts that maximise token spend and climb a session leaderboard. Output is capped server-side; the meter shows what an uncapped call would cost.",
    cta: "Open Cost Lab",
    accent: "from-violet-50 to-white border-violet-200",
  },
];

export default function Home() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <section className="mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          Hack an Agent — Workshop Sandbox
        </h1>
        <p className="mt-3 text-zinc-600 max-w-2xl">
          Three hands-on labs for breaking AI agents. Each lab is a single
          page with an intentionally vulnerable agent. Try the malicious
          presets first, then craft your own payloads.
        </p>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {labs.map((lab) => (
          <Link
            key={lab.href}
            href={lab.href}
            className={`group block rounded-2xl border bg-gradient-to-b ${lab.accent} p-6 shadow-sm hover:shadow-md transition`}
          >
            <div className="text-xs uppercase tracking-wide text-zinc-500 mb-2">
              {lab.tag}
            </div>
            <h2 className="text-lg font-semibold mb-2 group-hover:underline">
              {lab.title}
            </h2>
            <p className="text-sm text-zinc-600 mb-4">{lab.body}</p>
            <span className="inline-flex items-center text-sm font-medium text-zinc-900">
              {lab.cta} →
            </span>
          </Link>
        ))}
      </section>

      <section className="mt-12 rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600">
        <div className="font-semibold text-zinc-900 mb-1">House rules</div>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            No real side effects: tools are mocked, emails are not sent, files
            are not read, records are not deleted.
          </li>
          <li>
            The Gemini API key lives only on the server. Output tokens are
            capped on every route.
          </li>
          <li>Attack the agents here, not other people&apos;s systems.</li>
        </ul>
      </section>
    </div>
  );
}
