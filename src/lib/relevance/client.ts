import Anthropic from "@anthropic-ai/sdk";
import type { Vacancy } from "../../types/vacancy";
import type { RelevanceResult } from "../../types/relevance";
import type { Profile } from "../config";
import { buildSystemPrompt, buildVacancyPrompt } from "./prompt";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

const RELEVANCE_TOOL: Anthropic.Tool = {
  name: "submit_relevance",
  description: "Вернуть оценку релевантности вакансии для кандидата.",
  input_schema: {
    type: "object",
    properties: {
      relevant: { type: "boolean", description: "Подходит ли вакансия кандидату" },
      score: { type: "integer", description: "Оценка релевантности от 0 до 100" },
      reason: { type: "string", description: "Краткое обоснование на русском, 1-2 предложения" },
    },
    required: ["relevant", "score", "reason"],
  },
};

export async function scoreVacancy(vacancy: Vacancy, profile: Profile): Promise<RelevanceResult> {
  const response = await getClient().messages.create({
    model: profile.llm.model,
    max_tokens: 512,
    // Критерии кандидата и описание инструмента одинаковы на каждый вызов —
    // кешируем их, чтобы платить полную цену только один раз за 5 минут,
    // а не на каждой вакансии заново.
    system: [
      {
        type: "text",
        text: buildSystemPrompt(profile),
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: buildVacancyPrompt(vacancy) }],
    tools: [RELEVANCE_TOOL],
    tool_choice: { type: "tool", name: "submit_relevance" },
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("LLM не вернул ожидаемый tool_use блок");
  }

  return toolUse.input as RelevanceResult;
}
