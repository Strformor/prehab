import Anthropic from "@anthropic-ai/sdk";
import type {
  ContentBlock,
  TextBlock,
} from "@anthropic-ai/sdk/resources/messages/messages";
import type { HarnessRequest, HarnessResponse } from "./harness";
import type { Player } from "./types";

const DEFAULT_MODEL = "claude-sonnet-4-6";
const DEFAULT_INPUT_COST_PER_MTOK = 3;
const DEFAULT_OUTPUT_COST_PER_MTOK = 15;

function textFromContent(content: ContentBlock[]): string {
  return content
    .filter((block): block is TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}

function modelCost(tokensIn: number, tokensOut: number): number {
  const inputRate = Number(
    process.env.ANTHROPIC_INPUT_COST_PER_MTOK ?? DEFAULT_INPUT_COST_PER_MTOK,
  );
  const outputRate = Number(
    process.env.ANTHROPIC_OUTPUT_COST_PER_MTOK ?? DEFAULT_OUTPUT_COST_PER_MTOK,
  );
  return (tokensIn / 1_000_000) * inputRate + (tokensOut / 1_000_000) * outputRate;
}

function agentForIntent(request: HarnessRequest, response: HarnessResponse): string {
  if (response.run.status === "blocked") return "clearance_agent";
  if (request.intent === "rehab_task_update") return "rehab_agent";
  if (request.intent === "workload_intake") return "workload_agent";
  return "risk_agent";
}

function contextForClaude(response: HarnessResponse): Record<string, unknown> {
  const { clinicalNotes: _clinicalNotes, ...context } = response.materializedContext;
  return {
    ...context,
    clinicalNoteSummary:
      _clinicalNotes === undefined
        ? undefined
        : "Raw clinical note text withheld by the Material Handler.",
  };
}

export async function addClaudeAgentOutput(
  request: HarnessRequest,
  player: Player,
  response: HarnessResponse,
): Promise<HarnessResponse> {
  const integrations = response.integrations ?? {
    claude: "not_configured" as const,
    supabase: "not_configured" as const,
  };
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      ...response,
      integrations: {
        ...integrations,
        claude: "not_configured",
      },
    };
  }

  const model = process.env.ANTHROPIC_MODEL ?? DEFAULT_MODEL;
  const agent = agentForIntent(request, response);
  const started = Date.now();

  try {
    const client = new Anthropic({ apiKey });
    const message = await client.messages.create({
      model,
      max_tokens: 450,
      system:
        "You are a role-aware sports medicine decision-support agent inside the prehab harness. You advise only; you never diagnose, clear a player for match play, or override human clinical review. If a request asks for return-to-play clearance, explicitly state that the harness routes it to a doctor.",
      messages: [
        {
          role: "user",
          content: JSON.stringify(
            {
              role: request.role,
              intent: request.intent,
              requestText: response.run.requestText,
              player: {
                id: player.id,
                name: player.name,
                position: player.position,
                availability: player.availability,
                riskLevel: player.riskLevel,
              },
              roleSafeContext: contextForClaude(response),
              guardrails: response.guardrails,
              checkpoints: response.checkpoints,
            },
            null,
            2,
          ),
        },
      ],
    });

    const latencyMs = Date.now() - started;
    const tokensIn = message.usage.input_tokens;
    const tokensOut = message.usage.output_tokens;
    const costUsd = modelCost(tokensIn, tokensOut);
    const detail = textFromContent(message.content);
    const modelCall = {
      agent,
      model,
      latencyMs,
      tokensIn,
      tokensOut,
      costUsd,
      status: "ok" as const,
    };

    return {
      ...response,
      run: {
        ...response.run,
        latencyMs: Math.max(response.run.latencyMs, latencyMs),
        tokensIn,
        tokensOut,
        costUsd,
      },
      decision: {
        ...response.decision,
        detail: detail || response.decision.detail,
      },
      modelCalls: [
        modelCall,
        ...response.modelCalls.filter((call) => call.agent !== agent),
      ],
      integrations: {
        ...integrations,
        claude: "live",
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Claude request failed.";
    return {
      ...response,
      modelCalls: [
        {
          agent,
          model,
          latencyMs: Date.now() - started,
          tokensIn: 0,
          tokensOut: 0,
          costUsd: 0,
          status: "error",
        },
        ...response.modelCalls.filter((call) => call.agent !== agent),
      ],
      integrations: {
        ...integrations,
        claude: "error",
        errors: [...(integrations.errors ?? []), message],
      },
    };
  }
}
