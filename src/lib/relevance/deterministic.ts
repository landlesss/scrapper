import { Vacancy } from "@/types/vacancy";
import { Profile } from "../config";

export function matchesProfile(vacancy: Vacancy, profile: Profile): boolean {
  const text = [
    vacancy.title,
    vacancy.description,
    vacancy.company,
  ]
    .join(" ")
    .toLowerCase();

  // hard excludes
  if (/full[\s-]?stack|backend|react native/.test(text)) {
    return false;
  }

  if (/агентство|аутстаффинг|outstaffing|staffing agency/.test(text)) {
    return false;
  }

  // frontend
  const frontend =
    /\bfrontend\b|\bfront-end\b|\bfront end\b/.test(text);

  const react = /\breact\b/.test(text);
  const typescript = /\btypescript\b/.test(text);

  if (!frontend) return false;
  if (!react || !typescript) return false;

  // seniority
  if (!/\b(middle|mid(?:-level)?|senior)\b/.test(text)) {
    return false;
  }

  return true;
}