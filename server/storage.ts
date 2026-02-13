import { db } from "./db";
import {
  type User,
  type InsertUser,
  type Patient,
  type InsertPatient,
  type Therapist,
  type InsertTherapist,
  type Appointment,
  type InsertAppointment,
  type Exercise,
  type InsertExercise,
  type PatientExercise,
  type InsertPatientExercise,
  type PatientFeedback,
  type InsertPatientFeedback,
  type GoogleCalendarSettings,
  type InsertGoogleCalendarSettings,
  type Faq,
  type InsertFaq,
  type SessionPack,
  type InsertSessionPack,
  type WhatsappConversation,
  type InsertWhatsappConversation,
  type WhatsappMessage,
  type InsertWhatsappMessage,
  users,
  patients,
  therapists,
  appointments,
  exercises,
  patientExercises,
  patientFeedback,
  googleCalendarSettings,
  faqs,
  sessionPacks,
  whatsappConversations,
  whatsappMessages,
} from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Patient methods
  getAllPatients(): Promise<Patient[]>;
  getPatient(id: string): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  updatePatient(id: string, patient: Partial<InsertPatient>): Promise<Patient | undefined>;
  deletePatient(id: string): Promise<boolean>;

  // Therapist methods
  getAllTherapists(): Promise<Therapist[]>;
  getTherapist(id: string): Promise<Therapist | undefined>;
  createTherapist(therapist: InsertTherapist): Promise<Therapist>;
  updateTherapist(id: string, therapist: Partial<InsertTherapist>): Promise<Therapist | undefined>;
  deleteTherapist(id: string): Promise<boolean>;

  // Appointment methods
  getAllAppointments(): Promise<Appointment[]>;
  getAppointment(id: string): Promise<Appointment | undefined>;
  getAppointmentsByPatient(patientId: string): Promise<Appointment[]>;
  getAppointmentsByDateRange(startDate: string, endDate: string): Promise<Appointment[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  createMultipleAppointments(appointments: InsertAppointment[]): Promise<Appointment[]>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined>;
  deleteAppointment(id: string): Promise<boolean>;

  // Exercise methods
  getAllExercises(): Promise<Exercise[]>;
  getExercise(id: string): Promise<Exercise | undefined>;
  createExercise(exercise: InsertExercise): Promise<Exercise>;
  updateExercise(id: string, exercise: Partial<InsertExercise>): Promise<Exercise | undefined>;
  deleteExercise(id: string): Promise<boolean>;

  // Patient Exercise Assignment methods
  getPatientExercises(patientId: string): Promise<(PatientExercise & { exercise: Exercise })[]>;
  assignExercisesToPatient(patientId: string, exerciseIds: string[]): Promise<PatientExercise[]>;
  updatePatientExerciseCompletion(id: string, completed: number): Promise<PatientExercise | undefined>;
  removePatientExercise(id: string): Promise<boolean>;

  // Patient Feedback methods
  getAllFeedback(): Promise<PatientFeedback[]>;
  getFeedbackByPatient(patientId: string): Promise<PatientFeedback[]>;
  createFeedback(feedback: InsertPatientFeedback): Promise<PatientFeedback>;
  getFeedbackStats(): Promise<{ category: string; score: number; responses: number }[]>;

  // Google Calendar Settings methods
  getGoogleCalendarSettings(): Promise<GoogleCalendarSettings | undefined>;
  saveGoogleCalendarSettings(settings: InsertGoogleCalendarSettings): Promise<GoogleCalendarSettings>;
  updateGoogleCalendarSettings(settings: Partial<InsertGoogleCalendarSettings>): Promise<GoogleCalendarSettings | undefined>;
  disconnectGoogleCalendar(): Promise<boolean>;

  // FAQ methods
  getAllFaqs(): Promise<Faq[]>;
  getFaq(id: string): Promise<Faq | undefined>;
  createFaq(faq: InsertFaq): Promise<Faq>;
  updateFaq(id: string, faq: Partial<InsertFaq>): Promise<Faq | undefined>;
  deleteFaq(id: string): Promise<boolean>;

  // Session Pack methods
  getSessionPacksByPatient(patientId: string): Promise<SessionPack[]>;
  getActiveSessionPack(patientId: string): Promise<SessionPack | undefined>;
  createSessionPack(pack: InsertSessionPack): Promise<SessionPack>;
  updateSessionPack(id: string, pack: Partial<InsertSessionPack>): Promise<SessionPack | undefined>;

  // WhatsApp Conversation methods
  getAllWhatsappConversations(): Promise<WhatsappConversation[]>;
  getWhatsappConversation(id: string): Promise<WhatsappConversation | undefined>;
  getWhatsappConversationByNumber(whatsappNumber: string): Promise<WhatsappConversation | undefined>;
  createWhatsappConversation(conversation: InsertWhatsappConversation): Promise<WhatsappConversation>;
  updateWhatsappConversation(id: string, conversation: Partial<InsertWhatsappConversation>): Promise<WhatsappConversation | undefined>;

  // WhatsApp Message methods
  getWhatsappMessages(conversationId: string): Promise<WhatsappMessage[]>;
  createWhatsappMessage(message: InsertWhatsappMessage): Promise<WhatsappMessage>;

  // Patient lookup by phone
  getPatientByPhone(phone: string): Promise<Patient | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  // Patient methods
  async getAllPatients(): Promise<Patient[]> {
    return await db.select().from(patients).orderBy(patients.name);
  }

  async getPatient(id: string): Promise<Patient | undefined> {
    const result = await db.select().from(patients).where(eq(patients.id, id)).limit(1);
    return result[0];
  }

  async createPatient(patient: InsertPatient): Promise<Patient> {
    const result = await db.insert(patients).values(patient).returning();
    return result[0];
  }

  async updatePatient(id: string, patient: Partial<InsertPatient>): Promise<Patient | undefined> {
    const result = await db.update(patients).set(patient).where(eq(patients.id, id)).returning();
    return result[0];
  }

  async deletePatient(id: string): Promise<boolean> {
    const result = await db.delete(patients).where(eq(patients.id, id)).returning();
    return result.length > 0;
  }

  // Therapist methods
  async getAllTherapists(): Promise<Therapist[]> {
    return await db.select().from(therapists).orderBy(therapists.name);
  }

  async getTherapist(id: string): Promise<Therapist | undefined> {
    const result = await db.select().from(therapists).where(eq(therapists.id, id)).limit(1);
    return result[0];
  }

  async createTherapist(therapist: InsertTherapist): Promise<Therapist> {
    const result = await db.insert(therapists).values(therapist).returning();
    return result[0];
  }

  async updateTherapist(id: string, therapist: Partial<InsertTherapist>): Promise<Therapist | undefined> {
    const result = await db.update(therapists).set(therapist).where(eq(therapists.id, id)).returning();
    return result[0];
  }

  async deleteTherapist(id: string): Promise<boolean> {
    const result = await db.delete(therapists).where(eq(therapists.id, id)).returning();
    return result.length > 0;
  }

  // Appointment methods
  async getAllAppointments(): Promise<Appointment[]> {
    return await db.select().from(appointments).orderBy(desc(appointments.date), appointments.time);
  }

  async getAppointment(id: string): Promise<Appointment | undefined> {
    const result = await db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
    return result[0];
  }

  async getAppointmentsByPatient(patientId: string): Promise<Appointment[]> {
    return await db.select().from(appointments)
      .where(eq(appointments.patientId, patientId))
      .orderBy(desc(appointments.date), appointments.time);
  }

  async getAppointmentsByDateRange(startDate: string, endDate: string): Promise<Appointment[]> {
    return await db.select().from(appointments)
      .where(and(
        sql`${appointments.date} >= ${startDate}`,
        sql`${appointments.date} <= ${endDate}`
      ))
      .orderBy(appointments.date, appointments.time);
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const result = await db.insert(appointments).values(appointment).returning();
    return result[0];
  }

  async createMultipleAppointments(appointmentList: InsertAppointment[]): Promise<Appointment[]> {
    const result = await db.insert(appointments).values(appointmentList).returning();
    return result;
  }

  async updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const result = await db.update(appointments).set(appointment).where(eq(appointments.id, id)).returning();
    return result[0];
  }

  async deleteAppointment(id: string): Promise<boolean> {
    const result = await db.delete(appointments).where(eq(appointments.id, id)).returning();
    return result.length > 0;
  }

  // Exercise methods
  async getAllExercises(): Promise<Exercise[]> {
    return await db.select().from(exercises).orderBy(exercises.category, exercises.name);
  }

  async getExercise(id: string): Promise<Exercise | undefined> {
    const result = await db.select().from(exercises).where(eq(exercises.id, id)).limit(1);
    return result[0];
  }

  async createExercise(exercise: InsertExercise): Promise<Exercise> {
    const result = await db.insert(exercises).values(exercise).returning();
    return result[0];
  }

  async updateExercise(id: string, exercise: Partial<InsertExercise>): Promise<Exercise | undefined> {
    const result = await db.update(exercises).set(exercise).where(eq(exercises.id, id)).returning();
    return result[0];
  }

  async deleteExercise(id: string): Promise<boolean> {
    const result = await db.delete(exercises).where(eq(exercises.id, id)).returning();
    return result.length > 0;
  }

  // Patient Exercise Assignment methods
  async getPatientExercises(patientId: string): Promise<(PatientExercise & { exercise: Exercise })[]> {
    const result = await db.select({
      id: patientExercises.id,
      patientId: patientExercises.patientId,
      exerciseId: patientExercises.exerciseId,
      completed: patientExercises.completed,
      assignedAt: patientExercises.assignedAt,
      exercise: exercises,
    })
    .from(patientExercises)
    .innerJoin(exercises, eq(patientExercises.exerciseId, exercises.id))
    .where(eq(patientExercises.patientId, patientId))
    .orderBy(desc(patientExercises.assignedAt));

    return result;
  }

  async assignExercisesToPatient(patientId: string, exerciseIds: string[]): Promise<PatientExercise[]> {
    const assignments = exerciseIds.map(exerciseId => ({
      patientId,
      exerciseId,
      completed: 0,
    }));
    const result = await db.insert(patientExercises).values(assignments).returning();
    return result;
  }

  async updatePatientExerciseCompletion(id: string, completed: number): Promise<PatientExercise | undefined> {
    const result = await db.update(patientExercises)
      .set({ completed })
      .where(eq(patientExercises.id, id))
      .returning();
    return result[0];
  }

  async removePatientExercise(id: string): Promise<boolean> {
    const result = await db.delete(patientExercises).where(eq(patientExercises.id, id)).returning();
    return result.length > 0;
  }

  // Patient Feedback methods
  async getAllFeedback(): Promise<PatientFeedback[]> {
    return await db.select().from(patientFeedback).orderBy(desc(patientFeedback.createdAt));
  }

  async getFeedbackByPatient(patientId: string): Promise<PatientFeedback[]> {
    return await db.select().from(patientFeedback)
      .where(eq(patientFeedback.patientId, patientId))
      .orderBy(desc(patientFeedback.createdAt));
  }

  async createFeedback(feedback: InsertPatientFeedback): Promise<PatientFeedback> {
    const result = await db.insert(patientFeedback).values(feedback).returning();
    return result[0];
  }

  async getFeedbackStats(): Promise<{ category: string; score: number; responses: number }[]> {
    const result = await db.select({
      category: patientFeedback.category,
      score: sql<number>`AVG(CAST(${patientFeedback.score} AS DECIMAL))`,
      responses: sql<number>`COUNT(*)`,
    })
    .from(patientFeedback)
    .groupBy(patientFeedback.category);

    return result.map(r => ({
      category: r.category,
      score: Number(r.score),
      responses: Number(r.responses),
    }));
  }

  // Google Calendar Settings methods
  async getGoogleCalendarSettings(): Promise<GoogleCalendarSettings | undefined> {
    const result = await db.select().from(googleCalendarSettings).where(eq(googleCalendarSettings.isActive, 1)).limit(1);
    return result[0];
  }

  async saveGoogleCalendarSettings(settings: InsertGoogleCalendarSettings): Promise<GoogleCalendarSettings> {
    const result = await db.insert(googleCalendarSettings).values(settings).returning();
    return result[0];
  }

  async updateGoogleCalendarSettings(settings: Partial<InsertGoogleCalendarSettings>): Promise<GoogleCalendarSettings | undefined> {
    // Get the active settings
    const existing = await this.getGoogleCalendarSettings();
    if (!existing) return undefined;

    const result = await db
      .update(googleCalendarSettings)
      .set({ ...settings, updatedAt: new Date() })
      .where(eq(googleCalendarSettings.id, existing.id))
      .returning();
    
    return result[0];
  }

  async disconnectGoogleCalendar(): Promise<boolean> {
    const existing = await this.getGoogleCalendarSettings();
    if (!existing) return false;

    await db
      .update(googleCalendarSettings)
      .set({ isActive: 0, updatedAt: new Date() })
      .where(eq(googleCalendarSettings.id, existing.id));
    
    return true;
  }

  // FAQ methods
  async getAllFaqs(): Promise<Faq[]> {
    return await db.select().from(faqs).orderBy(faqs.sortOrder, faqs.category);
  }

  async getFaq(id: string): Promise<Faq | undefined> {
    const result = await db.select().from(faqs).where(eq(faqs.id, id)).limit(1);
    return result[0];
  }

  async createFaq(faq: InsertFaq): Promise<Faq> {
    const result = await db.insert(faqs).values(faq).returning();
    return result[0];
  }

  async updateFaq(id: string, faq: Partial<InsertFaq>): Promise<Faq | undefined> {
    const result = await db.update(faqs).set(faq).where(eq(faqs.id, id)).returning();
    return result[0];
  }

  async deleteFaq(id: string): Promise<boolean> {
    const result = await db.delete(faqs).where(eq(faqs.id, id)).returning();
    return result.length > 0;
  }

  // Session Pack methods
  async getSessionPacksByPatient(patientId: string): Promise<SessionPack[]> {
    return await db.select().from(sessionPacks)
      .where(eq(sessionPacks.patientId, patientId))
      .orderBy(desc(sessionPacks.createdAt));
  }

  async getActiveSessionPack(patientId: string): Promise<SessionPack | undefined> {
    const result = await db.select().from(sessionPacks)
      .where(and(eq(sessionPacks.patientId, patientId), eq(sessionPacks.status, 'active')))
      .limit(1);
    return result[0];
  }

  async createSessionPack(pack: InsertSessionPack): Promise<SessionPack> {
    const result = await db.insert(sessionPacks).values(pack).returning();
    return result[0];
  }

  async updateSessionPack(id: string, pack: Partial<InsertSessionPack>): Promise<SessionPack | undefined> {
    const result = await db.update(sessionPacks).set(pack).where(eq(sessionPacks.id, id)).returning();
    return result[0];
  }

  // WhatsApp Conversation methods
  async getAllWhatsappConversations(): Promise<WhatsappConversation[]> {
    return await db.select().from(whatsappConversations)
      .orderBy(desc(whatsappConversations.lastMessageAt));
  }

  async getWhatsappConversation(id: string): Promise<WhatsappConversation | undefined> {
    const result = await db.select().from(whatsappConversations)
      .where(eq(whatsappConversations.id, id)).limit(1);
    return result[0];
  }

  async getWhatsappConversationByNumber(whatsappNumber: string): Promise<WhatsappConversation | undefined> {
    const result = await db.select().from(whatsappConversations)
      .where(eq(whatsappConversations.whatsappNumber, whatsappNumber))
      .orderBy(desc(whatsappConversations.createdAt))
      .limit(1);
    return result[0];
  }

  async createWhatsappConversation(conversation: InsertWhatsappConversation): Promise<WhatsappConversation> {
    const result = await db.insert(whatsappConversations).values(conversation).returning();
    return result[0];
  }

  async updateWhatsappConversation(id: string, conversation: Partial<InsertWhatsappConversation>): Promise<WhatsappConversation | undefined> {
    const result = await db.update(whatsappConversations)
      .set(conversation)
      .where(eq(whatsappConversations.id, id))
      .returning();
    return result[0];
  }

  // WhatsApp Message methods
  async getWhatsappMessages(conversationId: string): Promise<WhatsappMessage[]> {
    return await db.select().from(whatsappMessages)
      .where(eq(whatsappMessages.conversationId, conversationId))
      .orderBy(whatsappMessages.createdAt);
  }

  async createWhatsappMessage(message: InsertWhatsappMessage): Promise<WhatsappMessage> {
    const result = await db.insert(whatsappMessages).values(message).returning();
    return result[0];
  }

  // Patient lookup by phone
  async getPatientByPhone(phone: string): Promise<Patient | undefined> {
    const cleanPhone = phone.replace(/\D/g, '');
    const result = await db.select().from(patients)
      .where(sql`REPLACE(REPLACE(REPLACE(${patients.phone}, '+', ''), '-', ''), ' ', '') LIKE ${'%' + cleanPhone.slice(-9)}`);
    return result[0];
  }
}

export const storage = new DatabaseStorage();
