import "dotenv/config";
import { createBot } from "../src/lib/telegram/bot";
import { pollLoop } from "../src/lib/poller";

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("TELEGRAM_BOT_TOKEN не задан. Скопируй .env.example в .env и заполни его.");
  process.exit(1);
}

const bot = createBot(token);

bot.catch((err) => {
  console.error("Ошибка в обработчике бота:", err.error);
});

pollLoop(bot).catch((err) => {
  console.error("[worker] цикл опроса вакансий упал насмерть:", err);
  process.exit(1);
});

bot.start({
  onStart: (botInfo) => {
    console.log(`Job Radar бот запущен: @${botInfo.username}`);
  },
});
