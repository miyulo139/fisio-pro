import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, decimal, pgEnum, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/chat";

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
  requiresExclusiveSlot: integer("requires_exclusive_slot").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPatientSchema = createInsertSchema(patients).omit({
  id: true,
  createdAt: true,
});

export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patients.$inferSelect;

// Therapists table
export const therapists = pgTable("therapists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  specialty: text("specialty"),
  color: text("color").notNull().default("#64B6AC"),
  googleCalendarId: text("google_calendar_id"),
  isActive: integer("is_active").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTherapistSchema = createInsertSchema(therapists).omit({
  id: true,
  createdAt: true,
});

export type InsertTherapist = z.infer<typeof insertTherapistSchema>;
export type Therapist = typeof therapists.$inferSelect;

export const therapistAvailability = pgTable("therapist_availability", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  therapistId: varchar("therapist_id").notNull().references(() => therapists.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
});

export const insertTherapistAvailabilitySchema = createInsertSchema(therapistAvailability).omit({
  id: true,
});

export type InsertTherapistAvailability = z.infer<typeof insertTherapistAvailabilitySchema>;
export type TherapistAvailability = typeof therapistAvailability.$inferSelect;

// Appointment status enum
export const appointmentStatusEnum = pgEnum("appointment_status", ["scheduled", "completed", "cancelled", "rescheduled"]);

// Appointments table
export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  therapistId: varchar("therapist_id").references(() => therapists.id, { onDelete: "set null" }),
  date: text("date").notNull(), // Format: YYYY-MM-DD
  time: text("time").notNull(), // Format: HH:MM
  status: appointmentStatusEnum("status").notNull().default("scheduled"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull().default("150.00"),
  isPaid: integer("is_paid").notNull().default(0), // 0 = not paid, 1 = paid
  treatmentNotes: text("treatment_notes"),
  googleCalendarEventId: text("google_calendar_event_id"),
  equipmentIds: text("equipment_ids").array(),
  insurancePlanId: varchar("insurance_plan_id").references(() => insurancePlans.id, { onDelete: "set null" }),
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
  therapistId: z.string().optional().nullable(),
  equipmentIds: z.array(z.string()).optional().nullable(),
  insurancePlanId: z.string().optional().nullable(),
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

// Session Packs table - tracks packs of sessions purchased by patients
export const sessionPacks = pgTable("session_packs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  totalSessions: integer("total_sessions").notNull().default(10),
  usedSessions: integer("used_sessions").notNull().default(0),
  cancelledSessions: integer("cancelled_sessions").notNull().default(0),
  rescheduleCount: integer("reschedule_count").notNull().default(0),
  maxReschedules: integer("max_reschedules").notNull().default(2),
  pricePerSession: decimal("price_per_session", { precision: 10, scale: 2 }).notNull().default("150.00"),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull().default("1500.00"),
  status: text("status").notNull().default("active"), // active, completed, expired
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSessionPackSchema = createInsertSchema(sessionPacks).omit({
  id: true,
  createdAt: true,
}).extend({
  pricePerSession: z.string().or(z.number().transform(n => n.toString())).optional(),
  totalPrice: z.string().or(z.number().transform(n => n.toString())).optional(),
});

export type InsertSessionPack = z.infer<typeof insertSessionPackSchema>;
export type SessionPack = typeof sessionPacks.$inferSelect;

// FAQs table - customizable frequently asked questions
export const faqs = pgTable("faqs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: text("category").notNull().default("General"), // Precios, Servicios, Horarios, General
  isActive: integer("is_active").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertFaqSchema = createInsertSchema(faqs).omit({
  id: true,
  createdAt: true,
});

export type InsertFaq = z.infer<typeof insertFaqSchema>;
export type Faq = typeof faqs.$inferSelect;

// Medical Professionals table (doctors and licensed professionals for diagnosis)
export const medicalProfessionals = pgTable("medical_professionals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  role: text("role").notNull().default("doctor"), // doctor, licensed
  specialty: text("specialty"),
  color: text("color").notNull().default("#9B59B6"),
  isActive: integer("is_active").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMedicalProfessionalSchema = createInsertSchema(medicalProfessionals).omit({
  id: true,
  createdAt: true,
});

export type InsertMedicalProfessional = z.infer<typeof insertMedicalProfessionalSchema>;
export type MedicalProfessional = typeof medicalProfessionals.$inferSelect;

// Medical Availability table (configurable schedules per professional)
export const medicalAvailability = pgTable("medical_availability", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  professionalId: varchar("professional_id").notNull().references(() => medicalProfessionals.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week").notNull(), // 1=Monday, 2=Tuesday, ..., 6=Saturday
  startTime: text("start_time").notNull(), // Format: HH:MM
  endTime: text("end_time").notNull(), // Format: HH:MM
});

export const insertMedicalAvailabilitySchema = createInsertSchema(medicalAvailability).omit({
  id: true,
});

export type InsertMedicalAvailability = z.infer<typeof insertMedicalAvailabilitySchema>;
export type MedicalAvailability = typeof medicalAvailability.$inferSelect;

// Medical Appointments table (separate from therapy appointments)
export const medicalAppointments = pgTable("medical_appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  professionalId: varchar("professional_id").notNull().references(() => medicalProfessionals.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // Format: YYYY-MM-DD
  time: text("time").notNull(), // Format: HH:MM
  status: text("status").notNull().default("scheduled"), // scheduled, completed, cancelled
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMedicalAppointmentSchema = createInsertSchema(medicalAppointments).omit({
  id: true,
  createdAt: true,
});

export type InsertMedicalAppointment = z.infer<typeof insertMedicalAppointmentSchema>;
export type MedicalAppointment = typeof medicalAppointments.$inferSelect;

// Parking Spots table
export const parkingSpots = pgTable("parking_spots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // e.g., "Estacionamiento 1"
  color: text("color").notNull().default("#E67E22"),
  isActive: integer("is_active").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertParkingSpotSchema = createInsertSchema(parkingSpots).omit({
  id: true,
  createdAt: true,
});

export type InsertParkingSpot = z.infer<typeof insertParkingSpotSchema>;
export type ParkingSpot = typeof parkingSpots.$inferSelect;

// Parking Reservations table (linked to therapy appointments)
export const parkingReservations = pgTable("parking_reservations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  appointmentId: varchar("appointment_id").references(() => appointments.id, { onDelete: "cascade" }),
  spotId: varchar("spot_id").notNull().references(() => parkingSpots.id, { onDelete: "cascade" }),
  patientId: varchar("patient_id").notNull().references(() => patients.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // Format: YYYY-MM-DD
  time: text("time").notNull(), // Format: HH:MM
  status: text("status").notNull().default("reserved"), // reserved, completed, cancelled
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertParkingReservationSchema = createInsertSchema(parkingReservations).omit({
  id: true,
  createdAt: true,
});

export type InsertParkingReservation = z.infer<typeof insertParkingReservationSchema>;
export type ParkingReservation = typeof parkingReservations.$inferSelect;

// Pricing Configuration table - singleton for base pricing
export const pricingConfig = pgTable("pricing_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  individualSessionPrice: decimal("individual_session_price", { precision: 10, scale: 2 }).notNull().default("150.00"),
  packSessionCount: integer("pack_session_count").notNull().default(10),
  packPrice: decimal("pack_price", { precision: 10, scale: 2 }).notNull().default("1500.00"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPricingConfigSchema = createInsertSchema(pricingConfig).omit({
  id: true,
  updatedAt: true,
}).extend({
  individualSessionPrice: z.string().or(z.number().transform(n => n.toString())).optional(),
  packPrice: z.string().or(z.number().transform(n => n.toString())).optional(),
});

export type InsertPricingConfig = z.infer<typeof insertPricingConfigSchema>;
export type PricingConfig = typeof pricingConfig.$inferSelect;

// Equipment/Agents table - additional items that can be used in sessions
export const equipment = pgTable("equipment", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  basePricePerSession: decimal("base_price_per_session", { precision: 10, scale: 2 }).notNull().default("0.00"),
  isActive: integer("is_active").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertEquipmentSchema = createInsertSchema(equipment).omit({
  id: true,
  createdAt: true,
}).extend({
  basePricePerSession: z.string().or(z.number().transform(n => n.toString())).optional(),
});

export type InsertEquipment = z.infer<typeof insertEquipmentSchema>;
export type Equipment = typeof equipment.$inferSelect;

// Insurance Plans table - different insurance/convenio plans with custom pricing
export const insurancePlans = pgTable("insurance_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  individualSessionPrice: decimal("individual_session_price", { precision: 10, scale: 2 }),
  packPrice: decimal("pack_price", { precision: 10, scale: 2 }),
  packSessionCount: integer("pack_session_count"),
  isActive: integer("is_active").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertInsurancePlanSchema = createInsertSchema(insurancePlans).omit({
  id: true,
  createdAt: true,
}).extend({
  individualSessionPrice: z.string().or(z.number().transform(n => n.toString())).nullable().optional(),
  packPrice: z.string().or(z.number().transform(n => n.toString())).nullable().optional(),
});

export type InsertInsurancePlan = z.infer<typeof insertInsurancePlanSchema>;
export type InsurancePlan = typeof insurancePlans.$inferSelect;

// Insurance Equipment Pricing - custom equipment prices per insurance plan
export const insuranceEquipmentPricing = pgTable("insurance_equipment_pricing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  insurancePlanId: varchar("insurance_plan_id").notNull().references(() => insurancePlans.id, { onDelete: "cascade" }),
  equipmentId: varchar("equipment_id").notNull().references(() => equipment.id, { onDelete: "cascade" }),
  pricePerSession: decimal("price_per_session", { precision: 10, scale: 2 }).notNull().default("0.00"),
});

export const insertInsuranceEquipmentPricingSchema = createInsertSchema(insuranceEquipmentPricing).omit({
  id: true,
}).extend({
  pricePerSession: z.string().or(z.number().transform(n => n.toString())).optional(),
});

export type InsertInsuranceEquipmentPricing = z.infer<typeof insertInsuranceEquipmentPricingSchema>;
export type InsuranceEquipmentPricing = typeof insuranceEquipmentPricing.$inferSelect;

// WhatsApp message direction enum
export const messageDirectionEnum = pgEnum("message_direction", ["inbound", "outbound"]);

// WhatsApp Conversations table
export const whatsappConversations = pgTable("whatsapp_conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => patients.id, { onDelete: "set null" }),
  whatsappNumber: text("whatsapp_number").notNull(),
  patientName: text("patient_name"),
  lastMessage: text("last_message"),
  lastMessageAt: timestamp("last_message_at").defaultNow(),
  intent: text("intent"), // schedule, reschedule, cancel, payment, faq, unknown
  status: text("status").notNull().default("active"), // active, resolved, waiting
  cancellationCount: integer("cancellation_count").notNull().default(0),
  rescheduleCount: integer("reschedule_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertWhatsappConversationSchema = createInsertSchema(whatsappConversations).omit({
  id: true,
  createdAt: true,
});

export type InsertWhatsappConversation = z.infer<typeof insertWhatsappConversationSchema>;
export type WhatsappConversation = typeof whatsappConversations.$inferSelect;

// WhatsApp Messages table
export const whatsappMessages = pgTable("whatsapp_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => whatsappConversations.id, { onDelete: "cascade" }),
  direction: messageDirectionEnum("direction").notNull(),
  content: text("content").notNull(),
  mediaUrl: text("media_url"),
  mediaType: text("media_type"), // image, audio, document
  twilioSid: text("twilio_sid"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertWhatsappMessageSchema = createInsertSchema(whatsappMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertWhatsappMessage = z.infer<typeof insertWhatsappMessageSchema>;
export type WhatsappMessage = typeof whatsappMessages.$inferSelect;
