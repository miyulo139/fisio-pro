import { db } from "./db";
import {
  type User,
  type InsertUser,
  type Patient,
  type InsertPatient,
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
  users,
  patients,
  appointments,
  exercises,
  patientExercises,
  patientFeedback,
  googleCalendarSettings,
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
}

export const storage = new DatabaseStorage();
