import type { RiskLevel, Availability } from "./types";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function riskText(level?: RiskLevel): string {
  return level === "high"
    ? "text-danger"
    : level === "moderate"
      ? "text-amber"
      : "text-aqua";
}

export function riskHex(level?: RiskLevel): string {
  return level === "high"
    ? "#e84040"
    : level === "moderate"
      ? "#f5a23c"
      : "#40c8a0";
}

export function availText(a?: Availability): string {
  return a === "out"
    ? "text-danger"
    : a === "modified"
      ? "text-amber"
      : "text-aqua";
}

export function availLabel(a?: Availability): string {
  return (a ?? "available").toUpperCase();
}

export function severityHex(s: "high" | "moderate"): string {
  return s === "high" ? "#e84040" : "#f5a23c";
}
