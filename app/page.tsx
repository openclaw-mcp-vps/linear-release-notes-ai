import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  Layers3,
  Rocket,
  WandSparkles,
} from "lucide-react";

import { PricingCard } from "@/components/PricingCard";

const faqItems = [
  {
    question: "Do I need to migrate off Linear projects or cycles?",
    answer:
      "No. The app connects to your existing Linear workspace, reads completed issues, and lets you generate notes by cycle or date range without changing your workflow.",
  },
  {
    question: "How are release notes grouped?",
    answer:
      "Each issue is mapped to a feature area using project, labels, and team context. OpenAI then rewrites raw ticket titles into polished customer-facing highlights.",
  },
  {
    question: "What happens after I buy?",
    answer:
      "Stripe sends a webhook to grant access for your email. In the dashboard, click “I already paid” to sync your cookie and unlock generation instantly.",
  },
  {
    question: "Can I edit the output before publishing?",
    answer:
      "Yes. You get structured sections and markdown output that you can tweak before pasting into product updates, docs, or changelog pages.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8">
      <header className="rounded-2xl border border-white/10 bg-[#101827]/80 p-4 backdrop-blur sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-teal-300">
              linear-release-notes-ai
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Auto-generate polished release notes from Linear completed issues.
            </h1>
          </div>

          <div className="flex gap-2">
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-300 px-4 text-sm font-semibold text-slate-900 transition hover:bg-teal-200"
            >
              Open Dashboard
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-[#101827]/80 p-6 sm:p-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal-200">
            <WandSparkles className="size-3.5" />
            From sprint to changelog in one click
          </p>

          <h2 className="mt-5 text-3xl font-semibold leading-tight text-white sm:text-4xl">
            Stop rewriting issue titles an hour before every release.
          </h2>

          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
            Connect Linear, pick a sprint cycle or date range, and generate customer-ready release notes grouped by feature area. Instead of shipping raw issue titles, ship a crisp narrative of product value.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-teal-300 px-5 text-sm font-semibold text-slate-900 transition hover:bg-teal-200"
            >
              Generate My Changelog
              <ArrowRight className="size-4" />
            </Link>
            <a
              href="#pricing"
              className="inline-flex h-11 items-center rounded-lg border border-white/15 px-5 text-sm font-medium text-slate-200 transition hover:bg-white/5"
            >
              See Pricing
            </a>
          </div>
        </div>

        <div className="grid gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#101827]/80 p-5">
            <p className="text-sm text-slate-300">Ideal buyer</p>
            <p className="mt-2 text-lg font-semibold text-white">
              Product managers and engineering leads shipping weekly.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#101827]/80 p-5">
            <p className="text-sm text-slate-300">Category</p>
            <p className="mt-2 text-lg font-semibold text-white">Developer tools</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#101827]/80 p-5">
            <p className="text-sm text-slate-300">Pricing</p>
            <p className="mt-2 text-lg font-semibold text-white">$9/month</p>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-white/10 bg-[#101827]/80 p-5">
          <Clock3 className="size-5 text-teal-300" />
          <h3 className="mt-3 text-lg font-semibold text-white">The Problem</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Teams skip release notes or publish raw ticket dumps because polishing every line takes too long near release cutoffs.
          </p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-[#101827]/80 p-5">
          <Layers3 className="size-5 text-teal-300" />
          <h3 className="mt-3 text-lg font-semibold text-white">The Solution</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Pull completed Linear work, auto-group by feature area, and transform implementation titles into clear user-facing wins.
          </p>
        </article>
        <article className="rounded-2xl border border-white/10 bg-[#101827]/80 p-5">
          <Rocket className="size-5 text-teal-300" />
          <h3 className="mt-3 text-lg font-semibold text-white">The Outcome</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Ship release notes every sprint without extra writing debt, and keep stakeholders aligned on what actually shipped.
          </p>
        </article>
      </section>

      <section className="mt-12 rounded-2xl border border-white/10 bg-[#101827]/80 p-6 sm:p-8">
        <h2 className="text-2xl font-semibold text-white">How It Works</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
            <p className="text-sm font-semibold text-teal-300">1. Connect</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Authorize with Linear OAuth so the app can read completed issues from your workspace.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
            <p className="text-sm font-semibold text-teal-300">2. Select</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Choose a sprint cycle or date window and select exactly the issues you want in the release.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4">
            <p className="text-sm font-semibold text-teal-300">3. Publish</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Generate polished notes, copy markdown, and drop it straight into your changelog workflow.
            </p>
          </div>
        </div>
      </section>

      <section id="pricing" className="mt-12 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-[#101827]/80 p-6 sm:p-8">
          <h2 className="text-2xl font-semibold text-white">Simple Pricing</h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            One plan for teams that ship from Linear and want release notes done in minutes.
          </p>

          <div className="mt-5 space-y-3 text-sm text-slate-200">
            {[
              "Unlimited changelog generations",
              "Sprint + date range filtering",
              "Markdown export for docs, emails, and release posts",
              "Webhook-based subscription access control",
            ].map((item) => (
              <p key={item} className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-teal-300" />
                {item}
              </p>
            ))}
          </div>

          <div className="mt-7 flex items-center gap-4 rounded-xl border border-white/10 bg-slate-900/40 p-4">
            <FileText className="size-9 text-teal-300" />
            <p className="text-sm leading-6 text-slate-300">
              Teams typically recover 45-60 minutes per release that used to be spent rewriting tickets.
            </p>
          </div>
        </div>

        <PricingCard />
      </section>

      <section className="mt-12 rounded-2xl border border-white/10 bg-[#101827]/80 p-6 sm:p-8">
        <h2 className="text-2xl font-semibold text-white">FAQ</h2>
        <div className="mt-5 space-y-4">
          {faqItems.map((item) => (
            <article
              key={item.question}
              className="rounded-xl border border-white/10 bg-slate-900/40 p-4"
            >
              <h3 className="text-sm font-semibold text-white">{item.question}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-300">{item.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="mt-10 text-center text-xs text-slate-500">
        Linear Release Notes AI helps dev teams turn shipped work into readable product communication.
      </footer>
    </main>
  );
}
