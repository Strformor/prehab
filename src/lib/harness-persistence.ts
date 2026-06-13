import type { HarnessResponse } from "./harness";
import { getSupabaseAdmin } from "./supabase-admin";

type PersistenceResult =
  | { status: "persisted"; runId: string }
  | { status: "not_configured" }
  | { status: "error"; error: string };

function uniqueAgents(response: HarnessResponse): string[] {
  return Array.from(
    new Set([
      ...response.toolCalls.map((call) => call.agent),
      ...response.modelCalls.map((call) => call.agent),
    ]),
  );
}

export async function persistHarnessResponse(
  response: HarnessResponse,
): Promise<PersistenceResult> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { status: "not_configured" };

  const { data: run, error: runError } = await supabase
    .from("agent_runs")
    .insert({
      trace_id: response.run.id,
      user_role: response.run.role,
      player_id: response.run.playerId,
      request_text: response.run.requestText,
      worker_agents_used: uniqueAgents(response),
      final_status: response.run.status,
      total_latency_ms: response.run.latencyMs,
      tokens_in: response.run.tokensIn,
      tokens_out: response.run.tokensOut,
      cost_usd: response.run.costUsd,
      created_at: response.run.createdAt,
      completed_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (runError || !run?.id) {
    return {
      status: "error",
      error: runError?.message ?? "Supabase did not return an agent run id.",
    };
  }

  const runId = String(run.id);
  const writes = [
    response.toolCalls.length
      ? supabase.from("tool_calls").insert(
          response.toolCalls.map((call) => ({
            run_id: runId,
            tool_name: call.toolName,
            agent: call.agent,
            args: {},
            result_summary: call.resultSummary,
            latency_ms: call.latencyMs,
            status: call.status,
            retries: call.retries,
          })),
        )
      : Promise.resolve({ error: null }),
    response.modelCalls.length
      ? supabase.from("model_calls").insert(
          response.modelCalls.map((call) => ({
            run_id: runId,
            agent: call.agent,
            model: call.model,
            latency_ms: call.latencyMs,
            tokens_in: call.tokensIn,
            tokens_out: call.tokensOut,
            cost_usd: call.costUsd,
            status: call.status,
          })),
        )
      : Promise.resolve({ error: null }),
    response.guardrails.length
      ? supabase.from("guardrail_results").insert(
          response.guardrails.map((guardrail) => ({
            run_id: runId,
            policy_name: guardrail.policyName,
            status: guardrail.status,
            reason: guardrail.reason,
            action_taken: guardrail.actionTaken,
          })),
        )
      : Promise.resolve({ error: null }),
    response.checkpoints.length
      ? supabase.from("checkpoint_results").insert(
          response.checkpoints.map((checkpoint) => ({
            run_id: runId,
            checkpoint_name: checkpoint.checkpointName,
            status: checkpoint.status,
            criteria: checkpoint.criteria,
            result_detail: checkpoint.detail,
            replayable_snapshot: {
              traceId: response.run.id,
              role: response.run.role,
              playerId: response.run.playerId,
              requestText: response.run.requestText,
            },
          })),
        )
      : Promise.resolve({ error: null }),
    response.alarms.length
      ? supabase.from("alarms").insert(
          response.alarms.map((alarm) => ({
            run_id: runId,
            alarm_type: alarm.alarmType,
            severity: alarm.severity,
            context: alarm.context,
            recommended_action: alarm.recommendedAction,
          })),
        )
      : Promise.resolve({ error: null }),
  ];

  const results = await Promise.all(writes);
  const failedWrite = results.find((result) => result.error);
  if (failedWrite?.error) {
    return { status: "error", error: failedWrite.error.message };
  }

  return { status: "persisted", runId };
}
