import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { sanitizeText } from "@/_shared/text";
import { uuid } from "@/_shared/team-helpers";
import { DATABASE } from "@/db/drizzle/drizzle.module";
import type { Database } from "@/db/drizzle/drizzle.client";
import {
  TALENT_ASSIGNMENT_STATUSES,
  TALENT_ENGAGEMENT_MODELS,
  TALENT_INITIATIVE_STATUSES,
  TALENT_PERSON_STATUSES,
  talentAssignments,
  talentInitiatives,
  talentPeople,
  type TalentAssignmentRow,
  type TalentInitiativeRow,
  type TalentPersonRow,
} from "@/db/drizzle/schema";

const nameField = z.string().min(1).max(120);
const longNameField = z.string().min(1).max(160);

const personCreate = z.object({
  name: nameField,
  email: z.string().max(200).optional().default(""),
  phone: z.string().max(40).optional().default(""),
  location: z.string().max(160).optional().default(""),
  timezone: z.string().max(80).optional().default("Asia/Kolkata"),
  skills: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  availability: z.string().max(1000).optional().default(""),
  capacityHoursPerWeek: z.coerce.number().int().min(0).max(168).optional().default(40),
  status: z.enum(TALENT_PERSON_STATUSES).optional().default("active"),
  engagementModel: z.enum(TALENT_ENGAGEMENT_MODELS).optional().default("monthly-retainer"),
  rateAmount: z.coerce.number().int().min(0).optional().default(0),
  rateCurrency: z.string().max(8).optional().default("INR"),
  engagementNotes: z.string().max(2000).optional().default(""),
});

const personUpdate = z.object({
  name: nameField.optional(),
  email: z.string().max(200).optional(),
  phone: z.string().max(40).optional(),
  location: z.string().max(160).optional(),
  timezone: z.string().max(80).optional(),
  skills: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  availability: z.string().max(1000).optional(),
  capacityHoursPerWeek: z.coerce.number().int().min(0).max(168).optional(),
  status: z.enum(TALENT_PERSON_STATUSES).optional(),
  engagementModel: z.enum(TALENT_ENGAGEMENT_MODELS).optional(),
  rateAmount: z.coerce.number().int().min(0).optional(),
  rateCurrency: z.string().max(8).optional(),
  engagementNotes: z.string().max(2000).optional(),
});

const initiativeCreate = z.object({
  name: longNameField,
  description: z.string().max(4000).optional().default(""),
  ownerName: z.string().max(120).optional().default(""),
  ownerEmail: z.string().max(200).optional().default(""),
  status: z.enum(TALENT_INITIATIVE_STATUSES).optional().default("open"),
  requiredSkills: z.array(z.string()).default([]),
  location: z.string().max(160).optional().default(""),
  remoteOk: z.boolean().optional().default(true),
  hoursPerWeek: z.coerce.number().int().min(0).max(168).optional().default(0),
  budgetAmount: z.coerce.number().int().min(0).optional().default(0),
  budgetCurrency: z.string().max(8).optional().default("INR"),
  startDate: z.string().max(40).optional().default(""),
  endDate: z.string().max(40).optional().default(""),
});

const initiativeUpdate = z.object({
  name: longNameField.optional(),
  description: z.string().max(4000).optional(),
  ownerName: z.string().max(120).optional(),
  ownerEmail: z.string().max(200).optional(),
  status: z.enum(TALENT_INITIATIVE_STATUSES).optional(),
  requiredSkills: z.array(z.string()).optional(),
  location: z.string().max(160).optional(),
  remoteOk: z.boolean().optional(),
  hoursPerWeek: z.coerce.number().int().min(0).max(168).optional(),
  budgetAmount: z.coerce.number().int().min(0).optional(),
  budgetCurrency: z.string().max(8).optional(),
  startDate: z.string().max(40).optional(),
  endDate: z.string().max(40).optional(),
});

const assignmentCreate = z.object({
  personId: z.string().min(1).max(80),
  initiativeId: z.string().min(1).max(80),
  role: z.string().max(120).optional().default(""),
  allocationPercent: z.coerce.number().int().min(1).max(200).optional().default(20),
  engagementModel: z.enum(TALENT_ENGAGEMENT_MODELS).optional().default("monthly-retainer"),
  status: z.enum(TALENT_ASSIGNMENT_STATUSES).optional().default("proposed"),
  startDate: z.string().max(40).optional().default(""),
  endDate: z.string().max(40).optional().default(""),
  notes: z.string().max(2000).optional().default(""),
  override: z.boolean().optional().default(false),
});

const assignmentUpdate = z.object({
  role: z.string().max(120).optional(),
  allocationPercent: z.coerce.number().int().min(1).max(200).optional(),
  engagementModel: z.enum(TALENT_ENGAGEMENT_MODELS).optional(),
  status: z.enum(TALENT_ASSIGNMENT_STATUSES).optional(),
  startDate: z.string().max(40).optional(),
  endDate: z.string().max(40).optional(),
  notes: z.string().max(2000).optional(),
  override: z.boolean().optional(),
});

const cleanPerson = (input: z.infer<typeof personCreate>) => ({
  name: sanitizeText(input.name, 120),
  email: sanitizeText(input.email, 200).toLowerCase(),
  phone: sanitizeText(input.phone, 40),
  location: sanitizeText(input.location, 160),
  timezone: sanitizeText(input.timezone, 80) || "Asia/Kolkata",
  skills: input.skills.map((skill) => sanitizeText(skill, 60)).filter(Boolean),
  languages: input.languages.map((language) => sanitizeText(language, 60)).filter(Boolean),
  availability: sanitizeText(input.availability, 1000),
  capacityHoursPerWeek: input.capacityHoursPerWeek,
  status: input.status,
  engagementModel: input.engagementModel,
  rateAmount: input.rateAmount,
  rateCurrency: sanitizeText(input.rateCurrency, 8) || "INR",
  engagementNotes: sanitizeText(input.engagementNotes, 2000),
});

const cleanInitiative = (input: z.infer<typeof initiativeCreate>) => ({
  name: sanitizeText(input.name, 160),
  description: sanitizeText(input.description, 4000),
  ownerName: sanitizeText(input.ownerName, 120),
  ownerEmail: sanitizeText(input.ownerEmail, 200).toLowerCase(),
  status: input.status,
  requiredSkills: input.requiredSkills.map((skill) => sanitizeText(skill, 60)).filter(Boolean),
  location: sanitizeText(input.location, 160),
  remoteOk: input.remoteOk,
  hoursPerWeek: input.hoursPerWeek,
  budgetAmount: input.budgetAmount,
  budgetCurrency: sanitizeText(input.budgetCurrency, 8) || "INR",
  startDate: sanitizeText(input.startDate, 40),
  endDate: sanitizeText(input.endDate, 40),
});

const cleanAssignment = (input: z.infer<typeof assignmentCreate>) => ({
  personId: input.personId,
  initiativeId: input.initiativeId,
  role: sanitizeText(input.role, 120),
  allocationPercent: input.allocationPercent,
  engagementModel: input.engagementModel,
  status: input.status,
  startDate: sanitizeText(input.startDate, 40),
  endDate: sanitizeText(input.endDate, 40),
  notes: sanitizeText(input.notes, 2000),
});

const parseOrThrow = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join("; ");
    throw new BadRequestException(message);
  }
  return result.data;
};

const canonicalSkill = (value: string): string => {
  const normalized = value.toLowerCase().replace(/[^a-z0-9+#]/g, "");
  const aliases: Record<string, string> = {
    reactjs: "react",
    nodejs: "node",
    postgres: "postgresql",
    js: "javascript",
    ts: "typescript",
    ml: "machinelearning",
    ai: "artificialintelligence",
  };
  return aliases[normalized] ?? normalized;
};

export type TalentPersonDto = TalentPersonRow & {
  currentAllocationPercent: number;
  remainingPercent: number;
  overAllocated: boolean;
};

export type TalentMatch = TalentPersonDto & {
  score: number;
  reasons: string[];
  skillMatches: string[];
  missingSkills: string[];
};

export type TalentOverview = {
  people: TalentPersonDto[];
  initiatives: TalentInitiativeRow[];
  assignments: TalentAssignmentRow[];
  stats: {
    people: number;
    activePeople: number;
    initiatives: number;
    openInitiatives: number;
    assignments: number;
    activeAssignments: number;
    overallocatedPeople: number;
  };
};

const ACTIVE_ASSIGNMENT_STATUSES = new Set(["active", "proposed"]);
const ACTIVE_INITIATIVE_STATUSES = new Set(["open", "active", "planning"]);

const allocationByPerson = (assignments: TalentAssignmentRow[]): Map<string, number> => {
  const map = new Map<string, number>();
  for (const assignment of assignments) {
    if (!ACTIVE_ASSIGNMENT_STATUSES.has(assignment.status)) continue;
    map.set(assignment.personId, (map.get(assignment.personId) ?? 0) + assignment.allocationPercent);
  }
  return map;
};

const withAllocation = (
  person: TalentPersonRow,
  allocation: number,
): TalentPersonDto => ({
  ...person,
  currentAllocationPercent: allocation,
  remainingPercent: Math.max(0, 100 - allocation),
  overAllocated: allocation > 100,
});

@Injectable()
export class TalentService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  private async rows() {
    const [people, initiatives, assignments] = await Promise.all([
      this.db.select().from(talentPeople).orderBy(asc(talentPeople.name)),
      this.db.select().from(talentInitiatives).orderBy(desc(talentInitiatives.createdAt)),
      this.db.select().from(talentAssignments).orderBy(desc(talentAssignments.createdAt)),
    ]);
    return { people, initiatives, assignments };
  }

  async overview(): Promise<TalentOverview> {
    const { people, initiatives, assignments } = await this.rows();
    const alloc = allocationByPerson(assignments);
    const peopleDto = people.map((person) => withAllocation(person, alloc.get(person.id) ?? 0));

    return {
      people: peopleDto,
      initiatives,
      assignments,
      stats: {
        people: people.length,
        activePeople: people.filter((person) => person.status === "active").length,
        initiatives: initiatives.length,
        openInitiatives: initiatives.filter((item) => ACTIVE_INITIATIVE_STATUSES.has(item.status)).length,
        assignments: assignments.length,
        activeAssignments: assignments.filter((item) => ACTIVE_ASSIGNMENT_STATUSES.has(item.status)).length,
        overallocatedPeople: peopleDto.filter((person) => person.overAllocated).length,
      },
    };
  }

  async createPerson(payload: unknown): Promise<TalentPersonDto> {
    const input = parseOrThrow(personCreate, payload);
    const data = cleanPerson(input);
    if (!data.name) throw new BadRequestException("Name is required");
    const [row] = await this.db
      .insert(talentPeople)
      .values({ id: uuid(), ...data })
      .returning();
    return withAllocation(row, 0);
  }

  async updatePerson(id: string, payload: unknown): Promise<TalentPersonDto> {
    const input = parseOrThrow(personUpdate, payload);
    const [existing] = await this.db
      .select()
      .from(talentPeople)
      .where(eq(talentPeople.id, id))
      .limit(1);
    if (!existing) throw new NotFoundException("Person not found");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.name !== undefined) {
      const name = sanitizeText(input.name, 120);
      if (!name) throw new BadRequestException("Name is required");
      updates.name = name;
    }
    if (input.email !== undefined) updates.email = sanitizeText(input.email, 200).toLowerCase();
    if (input.phone !== undefined) updates.phone = sanitizeText(input.phone, 40);
    if (input.location !== undefined) updates.location = sanitizeText(input.location, 160);
    if (input.timezone !== undefined) updates.timezone = sanitizeText(input.timezone, 80) || "Asia/Kolkata";
    if (input.skills !== undefined) {
      updates.skills = input.skills.map((skill) => sanitizeText(skill, 60)).filter(Boolean);
    }
    if (input.languages !== undefined) {
      updates.languages = input.languages.map((language) => sanitizeText(language, 60)).filter(Boolean);
    }
    if (input.availability !== undefined) updates.availability = sanitizeText(input.availability, 1000);
    if (input.capacityHoursPerWeek !== undefined) updates.capacityHoursPerWeek = input.capacityHoursPerWeek;
    if (input.status !== undefined) updates.status = input.status;
    if (input.engagementModel !== undefined) updates.engagementModel = input.engagementModel;
    if (input.rateAmount !== undefined) updates.rateAmount = input.rateAmount;
    if (input.rateCurrency !== undefined) updates.rateCurrency = sanitizeText(input.rateCurrency, 8) || "INR";
    if (input.engagementNotes !== undefined) updates.engagementNotes = sanitizeText(input.engagementNotes, 2000);

    const [row] = await this.db
      .update(talentPeople)
      .set(updates)
      .where(eq(talentPeople.id, id))
      .returning();
    if (!row) throw new NotFoundException("Person not found");
    const { assignments } = await this.rows();
    return withAllocation(row, allocationByPerson(assignments).get(row.id) ?? 0);
  }

  async removePerson(id: string): Promise<{ ok: true }> {
    const [row] = await this.db
      .delete(talentPeople)
      .where(eq(talentPeople.id, id))
      .returning({ id: talentPeople.id });
    if (!row) throw new NotFoundException("Person not found");
    return { ok: true };
  }

  async createInitiative(payload: unknown): Promise<TalentInitiativeRow> {
    const input = parseOrThrow(initiativeCreate, payload);
    const data = cleanInitiative(input);
    if (!data.name) throw new BadRequestException("Name is required");
    const [row] = await this.db
      .insert(talentInitiatives)
      .values({ id: uuid(), ...data })
      .returning();
    return row;
  }

  async updateInitiative(id: string, payload: unknown): Promise<TalentInitiativeRow> {
    const input = parseOrThrow(initiativeUpdate, payload);
    const [existing] = await this.db
      .select()
      .from(talentInitiatives)
      .where(eq(talentInitiatives.id, id))
      .limit(1);
    if (!existing) throw new NotFoundException("Initiative not found");

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.name !== undefined) {
      const name = sanitizeText(input.name, 160);
      if (!name) throw new BadRequestException("Name is required");
      updates.name = name;
    }
    if (input.description !== undefined) updates.description = sanitizeText(input.description, 4000);
    if (input.ownerName !== undefined) updates.ownerName = sanitizeText(input.ownerName, 120);
    if (input.ownerEmail !== undefined) updates.ownerEmail = sanitizeText(input.ownerEmail, 200).toLowerCase();
    if (input.status !== undefined) updates.status = input.status;
    if (input.requiredSkills !== undefined) {
      updates.requiredSkills = input.requiredSkills.map((skill) => sanitizeText(skill, 60)).filter(Boolean);
    }
    if (input.location !== undefined) updates.location = sanitizeText(input.location, 160);
    if (input.remoteOk !== undefined) updates.remoteOk = input.remoteOk;
    if (input.hoursPerWeek !== undefined) updates.hoursPerWeek = input.hoursPerWeek;
    if (input.budgetAmount !== undefined) updates.budgetAmount = input.budgetAmount;
    if (input.budgetCurrency !== undefined) updates.budgetCurrency = sanitizeText(input.budgetCurrency, 8) || "INR";
    if (input.startDate !== undefined) updates.startDate = sanitizeText(input.startDate, 40);
    if (input.endDate !== undefined) updates.endDate = sanitizeText(input.endDate, 40);

    const [row] = await this.db
      .update(talentInitiatives)
      .set(updates)
      .where(eq(talentInitiatives.id, id))
      .returning();
    if (!row) throw new NotFoundException("Initiative not found");
    return row;
  }

  async removeInitiative(id: string): Promise<{ ok: true }> {
    const [row] = await this.db
      .delete(talentInitiatives)
      .where(eq(talentInitiatives.id, id))
      .returning({ id: talentInitiatives.id });
    if (!row) throw new NotFoundException("Initiative not found");
    return { ok: true };
  }

  private async assertAllocation(
    personId: string,
    initiativeId: string,
    allocationPercent: number,
    status: string,
    override: boolean,
    excludeAssignmentId?: string,
  ) {
    const [person] = await this.db
      .select()
      .from(talentPeople)
      .where(eq(talentPeople.id, personId))
      .limit(1);
    if (!person) throw new BadRequestException("Person not found");
    const [initiative] = await this.db
      .select()
      .from(talentInitiatives)
      .where(eq(talentInitiatives.id, initiativeId))
      .limit(1);
    if (!initiative) throw new BadRequestException("Initiative not found");
    if (!ACTIVE_ASSIGNMENT_STATUSES.has(status) || override) return;

    const existing = await this.db
      .select()
      .from(talentAssignments)
      .where(eq(talentAssignments.personId, personId));
    const used = existing
      .filter((row) => row.id !== excludeAssignmentId && ACTIVE_ASSIGNMENT_STATUSES.has(row.status))
      .reduce((sum, row) => sum + row.allocationPercent, 0);
    if (used + allocationPercent > 100) {
      throw new BadRequestException(
        `${person.name} would be allocated ${used + allocationPercent}% (over 100%). Reduce the allocation or pass override: true.`,
      );
    }
  }

  async createAssignment(payload: unknown): Promise<TalentAssignmentRow> {
    const input = parseOrThrow(assignmentCreate, payload);
    const data = cleanAssignment(input);
    await this.assertAllocation(
      data.personId,
      data.initiativeId,
      data.allocationPercent,
      data.status,
      input.override,
    );
    const notes = input.override ? `${data.notes}${data.notes ? " · " : ""}Allocation override` : data.notes;
    const [row] = await this.db
      .insert(talentAssignments)
      .values({ id: uuid(), ...data, notes })
      .returning();
    return row;
  }

  async updateAssignment(id: string, payload: unknown): Promise<TalentAssignmentRow> {
    const input = parseOrThrow(assignmentUpdate, payload);
    const [existing] = await this.db
      .select()
      .from(talentAssignments)
      .where(eq(talentAssignments.id, id))
      .limit(1);
    if (!existing) throw new NotFoundException("Assignment not found");

    const next = {
      role: input.role !== undefined ? sanitizeText(input.role, 120) : existing.role,
      allocationPercent: input.allocationPercent ?? existing.allocationPercent,
      engagementModel: input.engagementModel ?? existing.engagementModel,
      status: input.status ?? existing.status,
      startDate: input.startDate !== undefined ? sanitizeText(input.startDate, 40) : existing.startDate,
      endDate: input.endDate !== undefined ? sanitizeText(input.endDate, 40) : existing.endDate,
      notes:
        input.notes !== undefined
          ? sanitizeText(input.notes, 2000)
          : existing.notes,
    };
    const allocationChanged =
      input.allocationPercent !== undefined ||
      input.status !== undefined ||
      input.override !== undefined;
    if (allocationChanged) {
      await this.assertAllocation(
        existing.personId,
        existing.initiativeId,
        next.allocationPercent,
        next.status,
        input.override ?? false,
        existing.id,
      );
    }
    if (input.override) {
      next.notes = `${next.notes}${next.notes ? " · " : ""}Allocation override`;
    }
    const [row] = await this.db
      .update(talentAssignments)
      .set({ ...next, updatedAt: new Date() })
      .where(eq(talentAssignments.id, id))
      .returning();
    return row;
  }

  async removeAssignment(id: string): Promise<{ ok: true }> {
    const [row] = await this.db
      .delete(talentAssignments)
      .where(eq(talentAssignments.id, id))
      .returning({ id: talentAssignments.id });
    if (!row) throw new NotFoundException("Assignment not found");
    return { ok: true };
  }

  async match(initiativeId: string): Promise<{ initiative: TalentInitiativeRow; matches: TalentMatch[] }> {
    if (!initiativeId) throw new BadRequestException("initiativeId is required");
    const [initiative] = await this.db
      .select()
      .from(talentInitiatives)
      .where(eq(talentInitiatives.id, initiativeId))
      .limit(1);
    if (!initiative) throw new NotFoundException("Initiative not found");

    const { people, assignments } = await this.rows();
    const alloc = allocationByPerson(assignments);
    const required = [...new Set(initiative.requiredSkills.map(canonicalSkill).filter(Boolean))];

    const matches: TalentMatch[] = people.map((person) => {
      const personSkills = person.skills.map(canonicalSkill).filter(Boolean);
      const skillMatches = required.filter((skill) => personSkills.includes(skill));
      const missingSkills = required.filter((skill) => !personSkills.includes(skill));
      const skillRatio = required.length === 0 ? 1 : skillMatches.length / required.length;

      const allocation = alloc.get(person.id) ?? 0;
      const remainingPercent = Math.max(0, 100 - allocation);
      const capacityHours = (person.capacityHoursPerWeek * remainingPercent) / 100;
      const capacityFit =
        initiative.hoursPerWeek > 0
          ? Math.min(1, capacityHours / initiative.hoursPerWeek)
          : remainingPercent / 100;

      const locationMatch =
        initiative.remoteOk ||
        !initiative.location ||
        canonicalSkill(person.location).includes(canonicalSkill(initiative.location));
      const costFit =
        initiative.budgetAmount > 0 && person.rateAmount > 0
          ? person.rateAmount <= initiative.budgetAmount
            ? 1
            : Math.max(0, initiative.budgetAmount / person.rateAmount)
          : 1;

      const raw =
        skillRatio * 50 +
        capacityFit * 25 +
        (locationMatch ? 15 : 0) +
        costFit * 10 +
        (person.status === "active" ? 0 : -15);
      const score = Math.max(0, Math.min(100, Math.round(raw)));

      const reasons: string[] = [];
      if (skillMatches.length > 0) reasons.push(`Matches ${skillMatches.length}/${required.length || 0} required skills`);
      if (missingSkills.length > 0) reasons.push(`Missing: ${missingSkills.join(", ")}`);
      reasons.push(
        allocation === 0
          ? "Fully available"
          : `${allocation}% allocated, ${remainingPercent}% remaining`,
      );
      if (initiative.hoursPerWeek > 0) {
        reasons.push(`${Math.round(capacityHours)}h available vs ${initiative.hoursPerWeek}h/week needed`);
      }
      reasons.push(locationMatch ? "Location fits (remote/commute)" : "Different location and not remote");
      if (costFit < 1) reasons.push("Rate above initiative budget");
      if (person.status !== "active") reasons.push(`Status: ${person.status}`);

      return {
        ...withAllocation(person, allocation),
        score,
        reasons,
        skillMatches,
        missingSkills,
      };
    });

    matches.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    return { initiative, matches };
  }
}

export const __talentTest = { canonicalSkill, parseOrThrow };
