export const repository = "https://github.com/vntrevx/Cataly";
export const npmPackage = "https://www.npmjs.com/package/cataly";
export const license = `${repository}/blob/main/LICENSE`;

export interface PageMeta {
  title: string;
  description: string;
  lang: "en" | "ko";
  questions?: { id: string; question: string; answer: string }[];
}

// Every public page has the same slug in both languages.
export function pagePaths(pathname: string) {
  const en = pathname.replace(/^\/ko\//, "/");
  return { en, ko: `/ko${en}` };
}
