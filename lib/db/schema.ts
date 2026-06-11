import { sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const statusEnum = pgEnum("status", [
  "applied",
  "screening",
  "interview",
  "offer",
  "rejected",
  "ghosted",
]);

export const employmentTypeEnum = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "contract",
  "internship",
]);

export const remoteEnum = pgEnum("remote", ["onsite", "hybrid", "remote"]);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    location: text("location"),
    url: text("url").notNull(),
    source: text("source"),
    appliedAt: timestamp("applied_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    salaryCurrency: text("salary_currency"),
    employmentType: employmentTypeEnum("employment_type"),
    remote: remoteEnum("remote"),
    status: statusEnum("status").notNull().default("applied"),
    notes: text("notes"),
    jobDescription: text("job_description"),
    recruiterName: text("recruiter_name"),
    recruiterEmail: text("recruiter_email"),
    recruiterUrl: text("recruiter_url"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    appliedAtIdx: index("applications_applied_at_idx").on(t.appliedAt),
    statusIdx: index("applications_status_idx").on(t.status),
  })
);

export const reminders = pgTable(
  "reminders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    note: text("note").notNull(),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    applicationFk: foreignKey({
      columns: [t.applicationId],
      foreignColumns: [applications.id],
      name: "reminders_application_id_fk",
    }).onDelete("cascade"),
    dueAtIdx: index("reminders_due_at_idx").on(t.dueAt),
    applicationIdx: index("reminders_application_id_idx").on(t.applicationId),
  })
);

export type Application = typeof applications.$inferSelect;
export type NewApplication = typeof applications.$inferInsert;
export type Reminder = typeof reminders.$inferSelect;
export type NewReminder = typeof reminders.$inferInsert;

export const csvFrequencyEnum = pgEnum("csv_frequency", ["daily", "weekly"]);

export const csvSchedules = pgTable("csv_schedules", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  csvContent: text("csv_content").notNull(),
  frequency: csvFrequencyEnum("frequency").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  nextRunAt: timestamp("next_run_at", { withTimezone: true }).notNull(),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  lastRunImported: integer("last_run_imported"),
  lastRunSkipped: integer("last_run_skipped"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CsvSchedule = typeof csvSchedules.$inferSelect;
export type NewCsvSchedule = typeof csvSchedules.$inferInsert;
export type CsvFrequency = (typeof csvFrequencyEnum.enumValues)[number];

export type Status = (typeof statusEnum.enumValues)[number];
export type EmploymentType = (typeof employmentTypeEnum.enumValues)[number];
export type Remote = (typeof remoteEnum.enumValues)[number];

export const STATUSES: Status[] = [
  "applied",
  "screening",
  "interview",
  "offer",
  "rejected",
  "ghosted",
];

export const EMPLOYMENT_TYPES: EmploymentType[] = [
  "full_time",
  "part_time",
  "contract",
  "internship",
];

export const REMOTES: Remote[] = ["onsite", "hybrid", "remote"];
