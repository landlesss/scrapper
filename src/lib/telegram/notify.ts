import { GrammyError, type Bot } from "grammy";
import { prisma } from "../db";
import type { Vacancy } from "../../types/vacancy";
import type { RelevanceResult } from "../../types/relevance";

export async function notifySubscribers(
  bot: Bot,
  vacancy: Vacancy,
  result: RelevanceResult,
): Promise<void> {
  const subscribers = await prisma.subscriber.findMany({ where: { active: true } });
  const text = formatMessage(vacancy, result);

  for (const sub of subscribers) {
    try {
      await bot.api.sendMessage(Number(sub.chatId), text, {
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
      });
    } catch (err) {
      if (err instanceof GrammyError && err.error_code === 403) {
        await prisma.subscriber.update({ where: { id: sub.id }, data: { active: false } });
        console.log(`[telegram] подписчик ${sub.chatId} заблокировал бота, деактивирован`);
      } else {
        console.error(`[telegram] не удалось отправить сообщение ${sub.chatId}:`, err);
      }
    }
  }
}

function formatMessage(vacancy: Vacancy, result: RelevanceResult): string {
  const meta = [vacancy.location, vacancy.remote ? "удалёнка" : null].filter(Boolean).join(" · ");

  const lines = [
    `<b>${escapeHtml(vacancy.title)}</b>`,
    vacancy.company ? `@ ${escapeHtml(vacancy.company)}` : null,
    meta || null,
    vacancy.salaryRaw ? `💰 ${escapeHtml(vacancy.salaryRaw)}` : null,
    "",
    `<i>${escapeHtml(result.reason)}</i>`,
    "",
    `<a href="${vacancy.url}">Открыть вакансию</a>`,
  ];

  return lines.filter((line) => line !== null).join("\n");
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
