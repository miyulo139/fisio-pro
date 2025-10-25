import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, decimal, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table (for future authentication)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Patients table
export const patients = pgTable("patients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPatientSchema = createInsertSchema(patients).omit({
  id: true,
  createdAt: true,
});

export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patients.$inferSelect;

// Appointment status enum
export const appointmentStatusEnum = pgEnum("appointment_status", ["scheduled", "completed", "cancelled"]);

// Appointments table
export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // Format: YYYY-MM-DD
  time: text("time").notNull(), // Format: HH:MM
  status: appointmentStatusEnum("status").notNull().default("scheduled"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull().default("150.00"),
  isPaid: integer("is_paid").notNull().default(0), // 0 = not paid, 1 = paid
  treatmentNotes: text("treatment_notes"), // Treatment notes from therapist
  googleCalendarEventId: text("google_calendar_event_id"), // Google Calendar event ID
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
  createdAt: true,
}).extend({
  price: z.string().or(z.number().transform(n => n.toString())),
  isPaid: z.number().optional(),
  treatmentNotes: z.string().optional().nullable(),
  googleCalendarEventId: z.string().optional().nullable(),
});

export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointments.$inferSelect;

// Exercise difficulty enum
export const difficultyEnum = pgEnum("difficulty", ["Fácil", "Moderado", "Avanzado"]);

// Exercises table
export const exercises = pgTable("exercises", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  category: text("category").notNull(),
  duration: text("duration").notNull(),
  difficulty: difficultyEnum("difficulty").notNull(),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertExerciseSchema = createInsertSchema(exercises).omit({
  id: true,
  createdAt: true,
});

export type InsertExercise = z.infer<typeof insertExerciseSchema>;
export type Exercise = typeof exercises.$inferSelect;

// Patient Exercise Assignments table (many-to-many)
export const patientExercises = pgTable("patient_exercises", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  exerciseId: varchar("exercise_id").notNull().references(() => exercises.id, { onDelete: "cascade" }),
  completed: integer("completed").notNull().default(0), // Number of times completed
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
});

export const insertPatientExerciseSchema = createInsertSchema(patientExercises).omit({
  id: true,
  assignedAt: true,
});

export type InsertPatientExercise = z.infer<typeof insertPatientExerciseSchema>;
export type PatientExercise = typeof patientExercises.$inferSelect;

// Patient Feedback/Surveys table
export const patientFeedback = pgTable("patient_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  appointmentId: varchar("appointment_id").references(() => appointments.id, { onDelete: "set null" }),
  category: text("category").notNull(), // "Atención", "Instalaciones", "Resultados", "Puntualidad", "Comunicación"
  score: decimal("score", { precision: 3, scale: 1 }).notNull(), // 0.0 to 5.0
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPatientFeedbackSchema = createInsertSchema(patientFeedback).omit({
  id: true,
  createdAt: true,
});

export type InsertPatientFeedback = z.infer<typeof insertPatientFeedbackSchema>;
export type PatientFeedback = typeof patientFeedback.$inferSelect;

// Google Calendar Settings table
export const googleCalendarSettings = pgTable("google_calendar_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiryDate: timestamp("expiry_date"),
  scope: text("scope"),
  tokenType: text("token_type"),
  isActive: integer("is_active").notNull().default(1), // 1 = active, 0 = inactive
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertGoogleCalendarSettingsSchema = createInsertSchema(googleCalendarSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertGoogleCalendarSettings = z.infer<typeof insertGoogleCalendarSettingsSchema>;
export type GoogleCalendarSettings = typeof googleCalendarSettings.$inferSelect;
