export type AdminEntry = {
  email: string;
  source: "env" | "db" | "role";
  createdAt?: string | null;
};

export const parseSurveyLeads = (value: string): { name: string; note: string }[] =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, ...rest] = line.split("|");
      return { name: name.trim().slice(0, 120), note: rest.join("|").trim().slice(0, 160) };
    })
    .filter((item) => item.name)
    .slice(0, 30);
