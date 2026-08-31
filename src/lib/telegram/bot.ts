import { Bot } from "grammy";
import { prisma } from "../db";

export function createBot(token: string): Bot {
  const bot = new Bot(token);

  bot.command("start", async (ctx) => {
    await prisma.subscriber.upsert({
      where: { chatId: BigInt(ctx.chat.id) }, // ищем подписчика с таким chatId
      update: { active: true }, // если нашли — просто помечаем активным
      create: { chatId: BigInt(ctx.chat.id) }, // если не нашли — создаём новую запись
    });

    await ctx.reply(
      "Привет! Я Job Radar — буду присылать сюда релевантные вакансии.\n\n" +
        "Ты подписан. Пока что поиск вакансий ещё не подключён — это следующие этапы.",
    );
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      "Доступные команды:\n" + "/start — подписаться на уведомления\n" + "/help — это сообщение",
    );
  });

  return bot;
}
