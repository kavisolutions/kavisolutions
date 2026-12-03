import { getTableColumns, eq } from "drizzle-orm";

import type { Database } from "@/db/drizzle/drizzle.client";
import { appSettings, team, teamRoles, teams, user } from "@/db/drizzle/schema";
import { TEAM_SETTING_KEYS, normalizeGradient } from "@/_shared/text";

export type TeamWithTeamName = typeof team.$inferSelect & {
  teamName: string | null;
  email: string | null;
};

export type TeamMemberDto = {
  id: string;
  createdAt: string;
  name: string;
  role: string;
  initials: string;
  gradient: string;
  bio: string;
  imageUrl: string | null;
  profileUrl: string | null;
  linkedinUrl: string | null;
  sortOrder: number;
  teamId: string | null;
  teamName: string | null;
  email: string | null;
};

export type OrgOption = { id: string; name: string; sortOrder: number; createdAt: string };

export const toTeamMember = (
  row: TeamWithTeamName,
  includeEmail = false,
): TeamMemberDto => ({
  id: row.id,
  createdAt: row.createdAt.toISOString(),
  name: row.name,
  role: row.role,
  initials: row.initials,
  gradient: normalizeGradient(row.gradient),
  bio: row.bio,
  imageUrl: row.imageUrl,
  profileUrl: row.profileUrl,
  linkedinUrl: row.linkedinUrl,
  sortOrder: row.sortOrder,
  teamId: row.teamId,
  teamName: row.teamName,
  email: includeEmail ? row.email : null,
});

export const teamSelection = {
  ...getTableColumns(team),
  teamName: teams.name,
  email: user.email,
};

export const memberQuery = (db: Database) =>
  db
    .select(teamSelection)
    .from(team)
    .leftJoin(teams, eq(team.teamId, teams.id))
    .leftJoin(user, eq(team.userId, user.id));

export const findMemberById = async (
  db: Database,
  id: string,
): Promise<TeamWithTeamName | null> => {
  const rows = await memberQuery(db).where(eq(team.id, id)).limit(1);
  return rows[0] ?? null;
};

export const findMemberByUserId = async (
  db: Database,
  userId: string,
): Promise<TeamWithTeamName | null> => {
  const rows = await memberQuery(db).where(eq(team.userId, userId)).limit(1);
  return rows[0] ?? null;
};

export const readOrgOptions = async (
  db: Database,
): Promise<{ roles: OrgOption[]; teams: OrgOption[] }> => {
  const [roleRows, teamRows] = await Promise.all([
    db.select().from(teamRoles),
    db.select().from(teams),
  ]);

  const byOrder = (a: OrgOption, b: OrgOption) => a.sortOrder - b.sortOrder;

  return {
    roles: roleRows
      // Role ids are serial numbers in the DB; the admin UI still uses string ids.
      .map((row) => ({
        id: String(row.id),
        name: row.name,
        sortOrder: row.sortOrder,
        createdAt: row.createdAt.toISOString(),
      }))
      .sort(byOrder),
    teams: teamRows
      .map((row) => ({
        id: row.id,
        name: row.name,
        sortOrder: row.sortOrder,
        createdAt: row.createdAt.toISOString(),
      }))
      .sort(byOrder),
  };
};

export const readTeamSettings = async (
  db: Database,
): Promise<{ tagline: string; description: string; contactEmail: string }> => {
  const all = await db.select().from(appSettings);

  const map = new Map(all.map((row) => [row.key, row.value ?? ""]));

  return {
    tagline: map.get(TEAM_SETTING_KEYS.tagline) || "",
    description: map.get(TEAM_SETTING_KEYS.description) || "",
    contactEmail: map.get(TEAM_SETTING_KEYS.contactEmail) || "",
  };
};

export const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "23505";

export const uuid = (): string => crypto.randomUUID();

export type TeamTrends = {
  members: number[];
  assigned: number[];
  unassigned: number[];
  teams: number[];
};

/* Real cumulative trend from database timestamps. We only have creation
   timestamps, so a member counts from the month they were added. Assigned uses
   the member's current role/team state and their creation month; there is no
   assignment-history table. */
export const buildTeamTrends = (
  members: TeamWithTeamName[],
  teamCreatedAt: Date[],
  months = 12,
): TeamTrends => {
  const now = new Date();
  const ends = Array.from({ length: months }, (_, index) => {
    const offset = months - 1 - index;
    return new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset + 1, 0, 23, 59, 59, 999),
    );
  });

  const cumulative = (dates: Date[]): number[] =>
    ends.map((end) => dates.filter((date) => date.getTime() <= end.getTime()).length);

  const memberDates = members.map((member) => member.createdAt);
  const assignedDates = members
    .filter((member) => Boolean(member.role || member.teamId))
    .map((member) => member.createdAt);

  const total = cumulative(memberDates);
  const assigned = cumulative(assignedDates);

  return {
    members: total,
    assigned,
    unassigned: total.map((value, index) => value - assigned[index]),
    teams: cumulative(teamCreatedAt),
  };
};
