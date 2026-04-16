import Link from 'next/link';
import { ArrowRight, MessageSquare, Cpu, Map } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <span className="text-xl font-bold text-indigo-600">LoopLens</span>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 text-sm font-medium px-3 py-1 rounded-full mb-6">
          <Cpu className="w-4 h-4" />
          <span>AI-powered feedback analysis</span>
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold text-gray-900 leading-tight text-balance mb-6">
          Turn customer feedback into
          <br />
          <span className="text-indigo-600">your next feature</span> — in minutes
        </h1>

        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10 text-balance">
          Stop drowning in spreadsheets of user complaints and feature requests. LoopLens clusters
          your feedback with AI, surfaces the themes that matter, and writes the PRD for you.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors text-base"
          >
            Get Started Free
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 border border-gray-200 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:border-gray-300 hover:bg-gray-50 transition-colors text-base"
          >
            Sign In
          </Link>
        </div>
      </section>

      {/* Problem statement */}
      <section className="bg-gray-50 border-y border-gray-100 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Your users are telling you exactly what to build.
          </h2>
          <p className="text-gray-500 text-lg">
            The problem? That signal is buried in thousands of support tickets, survey responses,
            and sales call notes. Reading it all takes weeks. Synthesizing it takes even longer.
            By then, the moment has passed.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-4">How it works</h2>
        <p className="text-gray-500 text-center mb-14">Three steps from raw feedback to roadmap-ready PRD.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="text-center">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <MessageSquare className="w-7 h-7 text-indigo-600" />
            </div>
            <div className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-2">
              Step 1
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Paste or upload feedback</h3>
            <p className="text-gray-500 text-sm leading-relaxed">
              Drop in raw text, support tickets, or upload a CSV export from Intercom, Zendesk, or
              any tool. No special formatting needed.
            </p>
          </div>

          {/* Step 2 */}
          <div className="text-center">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Cpu className="w-7 h-7 text-indigo-600" />
            </div>
            <div className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-2">
              Step 2
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">AI clusters the themes</h3>
            <p className="text-gray-500 text-sm leading-relaxed">
              Our AI reads every piece of feedback, groups similar signals together, and surfaces
              the themes with the most volume and urgency.
            </p>
          </div>

          {/* Step 3 */}
          <div className="text-center">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Map className="w-7 h-7 text-indigo-600" />
            </div>
            <div className="text-xs font-semibold text-indigo-500 uppercase tracking-widest mb-2">
              Step 3
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Generate a PRD snippet</h3>
            <p className="text-gray-500 text-sm leading-relaxed">
              Click any theme and generate a Product Requirements Doc snippet — complete with
              problem statement, user stories, and success metrics. Copy and paste into your wiki.
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-indigo-600 py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to listen at scale?
          </h2>
          <p className="text-indigo-200 text-lg mb-8">
            Start your first project for free. No credit card required.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-white text-indigo-600 px-6 py-3 rounded-lg font-semibold hover:bg-indigo-50 transition-colors text-base"
          >
            Get Started Free
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <span className="text-sm text-gray-400">
            &copy; {new Date().getFullYear()} LoopLens
          </span>
          <div className="flex gap-6">
            <Link href="/login" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
              Sign In
            </Link>
            <Link href="/signup" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
