import { NextResponse } from "next/server";
import { addClaudeAgentOutput } from "@/lib/claude-agent";
import { getPlayer } from "@/lib/data";
import {
  buildHarnessResponse,
  DEMO_OBSERVABILITY_RUNS,
  DEMO_REVIEW_QUEUE,
  HARNESS_HEALTH,
  type HarnessIntent,
  type HarnessRequest,
} from "@/lib/harness";
import { persistHarnessResponse } from "@/lib/harness-persistence";
import { ROLES, type Role } from "@/lib/roles";

export const runtime = "nodejs";

const VALID_ROLES = new Set<Role>(ROLES.map((role) => role.id));
const VALID_INTENTS = new Set<HarnessIntent>([
  "player_review",
  "clearance_request",
  "workload_intake",
  "rehab_task_update",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseHarnessRequest(value: unknown): HarnessRequest | null {
  if (!isRecord(value)) return null;
  const { role, playerId, intent, requestText, payload } = value;
  if (typeof role !== "string" || !VALID_ROLES.has(role as Role)) return null;
  if (typeof playerId !== "string") return null;
  if (typeof intent !== "string" || !VALID_INTENTS.has(intent as HarnessIntent)) {
    return null;
  }
  if (requestText !== undefined && typeof requestText !== "string") return null;
  if (payload !== undefined && !isRecord(payload)) return null;

  return {
    role: role as Role,
    playerId,
    intent: intent as HarnessIntent,
    requestText,
    payload,
  };
}

export async function GET() {
  return NextResponse.json({
    status: "ok",
    mode: "demo-harness",
    health: HARNESS_HEALTH,
    reviewQueue: DEMO_REVIEW_QUEUE,
    observabilityRuns: DEMO_OBSERVABILITY_RUNS,
  });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const harnessRequest = parseHarnessRequest(body);
  if (!harnessRequest) {
    return NextResponse.json({ error: "Invalid harness request." }, { status: 400 });
  }

  const player = getPlayer(harnessRequest.playerId);
  if (!player) {
    return NextResponse.json({ error: "Player not found." }, { status: 404 });
  }

  let harnessResponse = buildHarnessResponse(harnessRequest, player);
  harnessResponse = await addClaudeAgentOutput(harnessRequest, player, harnessResponse);

  const persistence = await persistHarnessResponse(harnessResponse);
  const integrations = harnessResponse.integrations ?? {
    claude: "not_configured" as const,
    supabase: "not_configured" as const,
  };
  harnessResponse = {
    ...harnessResponse,
    integrations: {
      ...integrations,
      supabase: persistence.status,
      supabaseRunId:
        persistence.status === "persisted" ? persistence.runId : undefined,
      errors:
        persistence.status === "error"
          ? [...(integrations.errors ?? []), persistence.error]
          : integrations.errors,
    },
  };

  return NextResponse.json(harnessResponse);
}
