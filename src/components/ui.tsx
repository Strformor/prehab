import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/ui";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("rounded-xl border bg-surface", className)}>
      {children}
    </div>
  );
}

export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("label", className)}>{children}</div>;
}

type Tone = "neutral" | "low" | "moderate" | "high" | "lime";

const toneClass: Record<Tone, string> = {
  neutral: "border-slate/40 text-slate",
  low: "border-aqua/40 text-aqua",
  moderate: "border-amber/40 text-amber",
  high: "border-danger/50 text-danger",
  lime: "border-lime/50 text-lime",
};

export function Tag({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

type Variant = "primary" | "ghost" | "danger";

export function Button({
  children,
  variant = "ghost",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const v =
    variant === "primary"
      ? "bg-lime text-pitch hover:bg-lime/90"
      : variant === "danger"
        ? "border border-danger/50 text-danger hover:bg-danger/10"
        : "border border-slate/40 text-offwhite hover:border-slate/70";
  return (
    <button
      className={cn(
        "rounded-lg px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition disabled:opacity-50",
        v,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function NoAccess({ label }: { label: string }) {
  return (
    <Card className="border-dashed p-4">
      <SectionLabel>▢ {label}</SectionLabel>
      <p className="mt-1 font-sans text-sm text-slate">Not visible to your role.</p>
    </Card>
  );
}
