"use client";

import Link from "next/link";
import { Card, SectionLabel, Tag } from "@/components/ui";
import { DEMO_REVIEW_QUEUE } from "@/lib/harness";

export default function QueuePage() {
  return (
    <div className="mx-auto max-w-4xl">
      <SectionLabel>Human review queue</SectionLabel>
      <h1 className="mt-1 font-display text-4xl font-black tracking-wide">
        Review Queue
      </h1>
      <p className="mt-1 text-sm text-slate">
        Cases the harness routed to a human for sign-off.
      </p>

      <div className="mt-6 space-y-3">
        {DEMO_REVIEW_QUEUE.map((q) => (
          <Card key={q.player} className="flex items-center justify-between gap-4 p-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-lg font-bold">{q.player}</h3>
                <Tag tone={q.severity === "critical" ? "high" : "moderate"}>
                  {q.alarm}
                </Tag>
              </div>
              <p className="mt-0.5 text-sm text-slate">{q.reason}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="label">{q.when}</span>
              <Link
                href={q.href}
                className="font-mono text-xs uppercase tracking-wider text-lime hover:underline"
              >
                Open →
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
