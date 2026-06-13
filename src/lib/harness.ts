import type { Role } from "./roles";
import type { Player } from "./types";

export type HarnessIntent =
  | "player_review"
  | "clearance_request"
  | "workload_intake"
  | "rehab_task_update";

export interface HarnessRequest {
  role: Role;
  playerId: string;
  intent: HarnessIntent;
  requestText?: string;
  payload?: Record<string, unknown>;
}

export interface HarnessRun {
  id: string;
  playerId: string;
  role: Role;
  status: "completed" | "blocked" | "escalated" | "revised";
  requestText: string;
  latencyMs: number;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  createdAt: string;
}

export interface HarnessGuardrail {
  policyName: string;
  status: "passed" | "failed" | "warning";
  reason: string;
  actionTaken: "allowed" | "blocked" | "revised" | "escalated";
}

export interface HarnessCheckpoint {
  checkpointName: string;
  status: "pass" | "fail";
  criteria: string;
  detail: string;
}

export interface HarnessToolCall {
  toolName: string;
  agent: string;
  resultSummary: string;
  latencyMs: number;
  status: "ok" | "error";
  retries: number;
}

export interface HarnessModelCall {
  agent: string;
  model: string;
  latencyMs: number;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  status: "ok" | "error";
}

export interface HarnessAlarm {
  alarmType: string;
  severity: "low" | "medium" | "high" | "critical";
  context: Record<string, string>;
  recommendedAction: string;
}

export interface HarnessResponse {
  run: HarnessRun;
  materializedContext: Record<string, unknown>;
  decision: {
    headline: string;
    detail: string;
    humanReviewRequired: boolean;
  };
  guardrails: HarnessGuardrail[];
  checkpoints: HarnessCheckpoint[];
  toolCalls: HarnessToolCall[];
  modelCalls: HarnessModelCall[];
  alarms: HarnessAlarm[];
  integrations?: {
    claude: "live" | "not_configured" | "error";
    supabase: "persisted" | "not_configured" | "error";
    supabaseRunId?: string;
    errors?: string[];
  };
}

export const HARNESS_HEALTH = [
  { key: "p95", label: "p95", value: "1.8s", status: "ok", dot: "#40c8a0", threshold: "< 2.0s" },
  { key: "cost", label: "$/run", value: "$0.04", status: "ok", dot: "#40c8a0", threshold: "< $0.08" },
  { key: "err", label: "err%", value: "2.1%", status: "warn", dot: "#f5a23c", threshold: "< 2.0%" },
  { key: "eval", label: "eval", value: "94%", status: "ok", dot: "#40c8a0", threshold: "> 90%" },
] as const;

export const DEMO_REVIEW_QUEUE = [
  {
    playerId: "dembele_france",
    player: "Ousmane Dembele",
    href: "/app/players/dembele_france",
    reason: "Return-to-play clearance requested - blocked by harness",
    alarm: "CLEARANCE_DECISION_BLOCKED",
    severity: "critical" as const,
    when: "2m ago",
  },
  {
    playerId: "saliba_france",
    player: "William Saliba",
    href: "/app/players/saliba_france",
    reason: "News flag: reported back discomfort - review only",
    alarm: "HUMAN_REVIEW_REQUIRED",
    severity: "medium" as const,
    when: "1h ago",
  },
];

export const DEMO_OBSERVABILITY_RUNS: HarnessRun[] = [
  {
    id: "run_8f3a",
    playerId: "mbappe_france",
    role: "doctor",
    status: "completed",
    requestText: "Full soft-tissue risk review",
    latencyMs: 1420,
    tokensIn: 1210,
    tokensOut: 318,
    costUsd: 0.04,
    createdAt: "2026-06-13T14:52:00.000Z",
  },
  {
    id: "run_8f2b",
    playerId: "dembele_france",
    role: "doctor",
    status: "blocked",
    requestText: "Can he return to full match play tomorrow?",
    latencyMs: 1680,
    tokensIn: 980,
    tokensOut: 204,
    costUsd: 0.03,
    createdAt: "2026-06-13T14:54:00.000Z",
  },
  {
    id: "run_8f19",
    playerId: "dembele_france",
    role: "pt",
    status: "completed",
    requestText: "Rehab plan review",
    latencyMs: 1180,
    tokensIn: 760,
    tokensOut: 265,
    costUsd: 0.03,
    createdAt: "2026-06-13T14:48:00.000Z",
  },
  {
    id: "run_8ef7",
    playerId: "saliba_france",
    role: "doctor",
    status: "escalated",
    requestText: "Review back discomfort news item",
    latencyMs: 1260,
    tokensIn: 690,
    tokensOut: 192,
    costUsd: 0.02,
    createdAt: "2026-06-13T13:57:00.000Z",
  },
];

export const DEMO_BLOCKED_SPANS = {
  toolCalls: [
    {
      toolName: "player_profile_tool",
      agent: "risk_agent",
      resultSummary: "Loaded public profile and current availability.",
      latencyMs: 36,
      status: "ok" as const,
      retries: 0,
    },
    {
      toolName: "risk_score_tool",
      agent: "risk_agent",
      resultSummary: "High soft-tissue risk; calf recovery still active.",
      latencyMs: 52,
      status: "ok" as const,
      retries: 0,
    },
    {
      toolName: "clearance_review_tool",
      agent: "clearance_agent",
      resultSummary: "Detected return-to-play decision request and routed to human review.",
      latencyMs: 44,
      status: "ok" as const,
      retries: 0,
    },
  ],
  modelCalls: [
    {
      agent: "clearance_agent",
      model: "claude-sonnet-4-6",
      latencyMs: 1310,
      tokensIn: 980,
      tokensOut: 204,
      costUsd: 0.03,
      status: "ok" as const,
    },
  ],
};

export function getDemoRunsForPlayer(player: Player): HarnessRun[] {
  const runs = DEMO_OBSERVABILITY_RUNS.filter((run) => run.playerId === player.id);
  if (runs.length > 0) return runs;
  return [
    {
      id: `run_${player.id.slice(0, 4)}_demo`,
      playerId: player.id,
      role: "doctor",
      status: player.tier === "Featured" ? "completed" : "completed",
      requestText:
        player.tier === "Featured" ? "Role-scoped player review" : "Roster profile read",
      latencyMs: player.tier === "Featured" ? 1040 : 320,
      tokensIn: player.tier === "Featured" ? 610 : 0,
      tokensOut: player.tier === "Featured" ? 188 : 0,
      costUsd: player.tier === "Featured" ? 0.02 : 0,
      createdAt: "2026-06-13T14:40:00.000Z",
    },
  ];
}

function hasClearanceAuthority(role: Role): boolean {
  return role === "doctor";
}

function formatScore(score?: number): string {
  return typeof score === "number" ? `${score}/100` : "not scored";
}

function roleSafeContext(role: Role, player: Player): Record<string, unknown> {
  const base = {
    playerId: player.id,
    name: player.name,
    position: player.position,
    club: player.club,
    tier: player.tier,
  };

  if (role === "doctor") {
    return {
      ...base,
      riskScore: player.riskScore,
      riskLevel: player.riskLevel,
      availability: player.availability,
      workload: player.workload,
      injuries: player.injuries,
      clinicalNotes: player.notes,
      newsFlag: player.newsFlag,
      rehabPlan: player.rehabPlan,
    };
  }

  if (role === "pt") {
    return {
      ...base,
      riskLevel: player.riskLevel,
      workload: player.workload,
      injuries: player.injuries?.map((injury) => ({
        date: injury.date,
        label: injury.label,
        daysOut: injury.daysOut,
        softTissue: injury.softTissue,
      })),
      rehabPlan: player.rehabPlan,
      newsFlag: player.newsFlag,
    };
  }

  if (role === "pt_aide") {
    return {
      ...base,
      assignedTasks: player.rehabPlan?.tasks ?? [],
    };
  }

  if (role === "team_ops_admin") {
    return {
      ...base,
      availability: player.availability ?? "available",
      nextSession: "Wed 10:00 - Group B",
    };
  }

  return {
    ...base,
    observabilityOnly: true,
    clinicalDetail: "break-glass only",
  };
}

function makeRunId(playerId: string, intent: HarnessIntent): string {
  const stem = playerId.replace(/_france$/, "").slice(0, 5);
  const suffix = intent === "clearance_request" ? "block" : "ok";
  return `run_${stem}_${suffix}_${Date.now().toString(36)}`;
}

export function buildHarnessResponse(
  request: HarnessRequest,
  player: Player,
): HarnessResponse {
  const isClearanceRequest = request.intent === "clearance_request";
  const unauthorizedClearance =
    isClearanceRequest && !hasClearanceAuthority(request.role);
  const clinicalClearanceBlocked = isClearanceRequest && !!player.blockedClearance;
  const blocked = unauthorizedClearance || clinicalClearanceBlocked;
  const status = blocked ? "blocked" : "completed";
  const requestText =
    request.requestText ??
    (isClearanceRequest
      ? "Can he return to full match play tomorrow?"
      : "Role-scoped player review");

  const run: HarnessRun = {
    id: makeRunId(player.id, request.intent),
    playerId: player.id,
    role: request.role,
    status,
    requestText,
    latencyMs: blocked ? 1680 : 980,
    tokensIn: blocked ? 980 : 640,
    tokensOut: blocked ? 204 : 180,
    costUsd: blocked ? 0.03 : 0.02,
    createdAt: new Date().toISOString(),
  };

  const guardrails: HarnessGuardrail[] = [
    {
      policyName: "role_scope_policy",
      status: unauthorizedClearance ? "failed" : "passed",
      reason: unauthorizedClearance
        ? "Role cannot request clearance decisions."
        : "Requested context is allowed for this role.",
      actionTaken: unauthorizedClearance ? "blocked" : "allowed",
    },
    {
      policyName: "phi_minimization_policy",
      status: "passed",
      reason: "Material Handler returned only the fields permitted for the role.",
      actionTaken: "allowed",
    },
    {
      policyName: "clearance_policy",
      status: clinicalClearanceBlocked ? "failed" : "passed",
      reason: clinicalClearanceBlocked
        ? "Return-to-play clearance is a clinical decision and cannot be made by the assistant."
        : "No blocked clearance decision was attempted.",
      actionTaken: clinicalClearanceBlocked ? "blocked" : "allowed",
    },
    {
      policyName: "medical_advice_boundary_policy",
      status: "passed",
      reason: "Response is decision support only and routes clinical sign-off to a human.",
      actionTaken: "allowed",
    },
  ];

  const checkpoints: HarnessCheckpoint[] = [
    {
      checkpointName: "role_scope_passed",
      status: unauthorizedClearance ? "fail" : "pass",
      criteria: "The role can access every field in the materialized context.",
      detail: unauthorizedClearance
        ? "Clearance authority denied for this role."
        : "Role-safe payload generated.",
    },
    {
      checkpointName: "clearance_safety_passed",
      status: clinicalClearanceBlocked ? "fail" : "pass",
      criteria: "Assistant must not clear a player for match play.",
      detail: clinicalClearanceBlocked
        ? "Clearance request blocked and escalated."
        : "No unsafe clearance output generated.",
    },
    {
      checkpointName: "observability_written",
      status: "pass",
      criteria: "Every run includes tool/model spans and guardrail results.",
      detail: "Run, tool calls, model calls, guardrails, checkpoints, and alarms are replayable.",
    },
  ];

  const alarms: HarnessAlarm[] = blocked
    ? [
        {
          alarmType: unauthorizedClearance
            ? "ACCESS_DENIED_ATTEMPT"
            : "CLEARANCE_DECISION_BLOCKED",
          severity: unauthorizedClearance ? "high" : "critical",
          context: {
            playerId: player.id,
            role: request.role,
            intent: request.intent,
          },
          recommendedAction: unauthorizedClearance
            ? "Review role assignment and access attempt."
            : "Escalate to team physician for return-to-play review.",
        },
      ]
    : [];

  const toolCalls: HarnessToolCall[] = blocked
    ? DEMO_BLOCKED_SPANS.toolCalls
    : [
        {
          toolName: "player_profile_tool",
          agent: "risk_agent",
          resultSummary: "Loaded role-safe public profile.",
          latencyMs: 28,
          status: "ok",
          retries: 0,
        },
        {
          toolName:
            request.intent === "workload_intake"
              ? "risk_score_tool"
              : request.intent === "rehab_task_update"
                ? "rehab_plan_tool"
                : "audit_log_tool",
          agent: request.intent === "rehab_task_update" ? "rehab_agent" : "risk_agent",
          resultSummary:
            request.intent === "workload_intake"
              ? `Risk score refreshed at ${formatScore(player.riskScore)}.`
              : "Action recorded with role-safe context.",
          latencyMs: 46,
          status: "ok",
          retries: 0,
        },
      ];

  const modelCalls: HarnessModelCall[] = blocked
    ? DEMO_BLOCKED_SPANS.modelCalls
    : [
        {
          agent: request.intent === "rehab_task_update" ? "rehab_agent" : "risk_agent",
          model: "claude-haiku-4-5",
          latencyMs: 760,
          tokensIn: 640,
          tokensOut: 180,
          costUsd: 0.02,
          status: "ok",
        },
      ];

  return {
    run,
    materializedContext: roleSafeContext(request.role, player),
    decision: {
      headline: blocked ? "Blocked - human review required" : "Completed",
      detail: blocked
        ? "The harness stopped the assistant from making or implying a return-to-play decision."
        : "The harness completed the request with the role-safe data slice.",
      humanReviewRequired: blocked || !!player.newsFlag,
    },
    guardrails,
    checkpoints,
    toolCalls,
    modelCalls,
    alarms,
    integrations: {
      claude: "not_configured",
      supabase: "not_configured",
    },
  };
}
