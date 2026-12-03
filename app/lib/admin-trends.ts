import type { Project } from "@/lib/team";

const monthEnds = (months: number): Date[] => {
  const now = new Date();
  return Array.from({ length: months }, (_, index) => {
    const offset = months - 1 - index;
    return new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset + 1, 0, 23, 59, 59, 999),
    );
  });
};

const toTime = (value: string | null | undefined): number | null => {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};

export const monthlyCumulativeTrend = (
  dates: (string | null | undefined)[],
  months = 12,
): number[] => {
  const times = dates
    .map(toTime)
    .filter((time): time is number => time !== null)
    .sort((a, b) => a - b);

  if (times.length === 0) return Array.from({ length: months }, () => 0);

  return monthEnds(months).map((end) => {
    const limit = end.getTime();
    let count = 0;
    for (const time of times) {
      if (time > limit) break;
      count += 1;
    }
    return count;
  });
};

export const subtractTrend = (total: number[], part: number[]): number[] => {
  if (total.length === 0 || part.length !== total.length) return [];
  return total.map((value, index) => Math.max(0, value - part[index]));
};

export const ratioTrend = (numerator: number[], denominator: number[]): number[] => {
  if (numerator.length === 0 || denominator.length !== numerator.length) return [];
  return numerator.map((value, index) =>
    denominator[index] > 0 ? Number((value / denominator[index]).toFixed(2)) : 0,
  );
};

export const flatTrend = (value: number, months = 12): number[] =>
  Array.from({ length: months }, () => value);

export const cumulativeUniqueSkillTrend = (projects: Project[], months = 12): number[] => {
  const dated = projects
    .map((project) => ({ project, time: toTime(project.createdAt) }))
    .filter((item): item is { project: Project; time: number } => item.time !== null)
    .sort((a, b) => a.time - b.time);

  if (dated.length === 0) return Array.from({ length: months }, () => 0);

  return monthEnds(months).map((end) => {
    const limit = end.getTime();
    const skills = new Set<string>();
    for (const item of dated) {
      if (item.time > limit) break;
      for (const skill of item.project.skills ?? []) skills.add(skill);
    }
    return skills.size;
  });
};
