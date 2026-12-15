import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Scale, CheckCircle2, AlertCircle } from 'lucide-react';

export const TermsPage: React.FC = () => {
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
            <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              <Scale className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Terms and Conditions
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 font-mono">
            Last Updated: November 2, 2026 | CloudBase Open Source Software
          </p>
        </div>

        {/* Content */}
        <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing, installing, or executing CloudBase IDE, you agree to comply with and be bound by these Terms and Conditions and the underlying MIT open-source license.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              2. License & Intellectual Property
            </h2>
            <p>
              CloudBase IDE is distributed under the MIT License. You are free to inspect, modify, fork, and deploy this software for personal, academic, or commercial purposes. Any source code, algorithms, or projects created by you within the IDE remain solely your proprietary intellectual property.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              3. Container Sandboxing & Resource Allocation
            </h2>
            <p>
              When running code in containerized environments, you are responsible for establishing appropriate CPU, memory, and network boundaries. CloudBase IDE provides Storage Guardian controls to prevent accidental host filesystem modification, but container workloads must comply with local security standards.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              4. Disclaimer of Warranties
            </h2>
            <p className="text-slate-600 dark:text-slate-400 font-mono text-xs bg-slate-50 dark:bg-slate-900/60 p-4 rounded border border-slate-200 dark:border-slate-800">
              THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES, OR OTHER LIABILITY.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              5. Modifications to Terms
            </h2>
            <p>
              These terms may be revised alongside version releases. Updates will be reflected in the repository changelog and on this page.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

