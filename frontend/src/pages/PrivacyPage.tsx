import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, Lock, Server, FileText } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="h-full w-full overflow-y-auto bg-[#FFFFFF] dark:bg-[#0B0F19] text-[#111827] dark:text-[#E2E8F0] p-6 sm:p-12 transition-colors">
      <div className="max-w-4xl mx-auto space-y-8 font-sans">
        {/* Navigation */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[#475569] dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 font-mono transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Header */}
        <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
              <Shield className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Privacy Policy
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 font-mono">
            Effective Date: November 2, 2026 | CloudBase IDE Architecture Specification
          </p>
        </div>

        {/* Content */}
        <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              1. Local-First Architectural Guarantee
            </h2>
            <p>
              CloudBase IDE is engineered under a strict local-first paradigm. All application state, source code, project files, SQLite databases, and neural inference workloads are processed and retained exclusively on your host environment or isolated container boundaries.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              2. Zero Telemetry and Data Transmission
            </h2>
            <p>
              The core binary does not collect analytics, telemetry, user tracking identifiers, keystrokes, or workspace code snippets. Network communication is strictly constrained to the ports configured by the user (by default, localhost binding on port 3000 and port 5173).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              3. Storage Guardian Jailing
            </h2>
            <p>
              Directory access is governed by the Storage Guardian subsystem. Sandboxed project environments are restricted to designated project directories (`%LOCALAPPDATA%\CloudBaseIDE\Projects`). Storage Guardian rejects unauthorized traversal outside designated roots, prohibiting access to user profiles, documents, or desktop directories.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              4. Local Neural Inference
            </h2>
            <p>
              All AI model operations communicate directly with your local Ollama daemon (`http://127.0.0.1:11434`) or local offline heuristics. Prompts, syntax trees, and file context are never uploaded to third-party cloud APIs unless explicitly routed through an authenticated custom endpoint configured by you.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              5. Contact & Auditing
            </h2>
            <p>
              The source code and storage paths are fully auditable under the MIT License. Security reviews or questions regarding local storage isolation can be filed directly in the repository issue tracker.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

