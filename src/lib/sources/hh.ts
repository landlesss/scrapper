import { Vacancy } from "@/types/vacancy";
import type { SourceAdapter } from "./base";
import { decodeEntities, stripHtml } from "./htmlUtils";


// Описываем интерфейс настроек, которые прилетают из профиля
interface HhAdapterConfig {
  searchText?: string;
  schedule?: string;
}

export class HhAdapter implements SourceAdapter {
  public name = "headhunter";
  private searchText: string;

  constructor(config: HhAdapterConfig) {
    // Используем searchText из профиля, либо ставим дефолтный "Python"
    this.searchText = config.searchText || "Python";
  }

  async fetch(): Promise<Vacancy[]> {
    // URL нашего запущенного локального Python-парсера на порту 8000
//  const proxyUrl = `http://127.0.0${encodeURIComponent(this.searchText)}`;
const proxyUrl = `http://127.0.0.1:8000/api/search?text=${encodeURIComponent(this.searchText)}`;


    try {
      console.log(`[AI-Radar] [HH] Запрос вакансий через Python-прокси для: "${this.searchText}"`);
      
      const response = await fetch(proxyUrl, {

        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store", // Отключаем кэш Next.js для получения свежих данных
      });

      if (!response.ok) {
        throw new Error(`Ошибка прокси-сервера: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        console.error("[AI-Radar] [HH] Бэкенд-парсер вернул ошибку:", result.error);
        return [];
      }

      console.log(`[AI-Radar] [HH] Успешно получено ${result.count} вакансий с HH.ru через прокси`);
      
      // Мапим данные из Python-парсера строго под формат конвейера AI-Radar
      return result.data.map((item: any) => {
        // Извлекаем чистый ID вакансии из ссылки (например, из https://hh.ru)
        const urlParts = item.link.split("/vacancy/");
        const externalId = urlParts[1] ? urlParts[1].split("?")[0] : Math.random().toString();
        
        // Чистим описание через ваши встроенные утилиты проекта
        const cleanDescription = decodeEntities(stripHtml(item.snippet || ""));

        return {
          source: this.name,
          externalId: externalId,
          title: item.title,
          company: item.company,
          url: item.link,
          description: cleanDescription,
          location: "Russia", 
          remote: item.title.toLowerCase().includes("удален") || item.snippet.toLowerCase().includes("удален"),
          salaryRaw: item.salary !== "Не указана" ? item.salary : null,
          publishedAt: new Date().toISOString(), // Свежий парсинг из текущей поисковой выдачи
          raw: item, // Сохраняем исходный JSON на всякий случай
        };
      });

    } catch (error) {
      console.error("[AI-Radar] [HH] Не удалось собрать вакансии через прокси:", error);
      // Возвращаем пустой массив, чтобы из-за сбоя HH не падал весь цикл Promise.allSettled
      return [];
    }
  }
}
