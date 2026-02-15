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
  type MedicalProfessional,
  type InsertMedicalProfessional,
  type MedicalAvailability,
  type InsertMedicalAvailability,
  type MedicalAppointment,
  type InsertMedicalAppointment,
  type ParkingSpot,
  type InsertParkingSpot,
  type TherapistAvailability,
  type InsertTherapistAvailability,
  type ParkingReservation,
  type InsertParkingReservation,
  type PricingConfig,
  type InsertPricingConfig,
  type Equipment,
  type InsertEquipment,
  type InsurancePlan,
  type InsertInsurancePlan,
  type InsuranceEquipmentPricing,
  type InsertInsuranceEquipmentPricing,
  users,
  patients,
  therapists,
  therapistAvailability,
  appointments,
  exercises,
  patientExercises,
  patientFeedback,
  googleCalendarSettings,
  faqs,
  sessionPacks,
  whatsappConversations,
  whatsappMessages,
  medicalProfessionals,
  medicalAvailability,
  medicalAppointments,
  parkingSpots,
  parkingReservations,
  pricingConfig,
  equipment,
  insurancePlans,
  insuranceEquipmentPricing,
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
  getAllActiveSessionPacks(): Promise<SessionPack[]>;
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

  // Medical Professional methods
  getAllMedicalProfessionals(): Promise<MedicalProfessional[]>;
  getMedicalProfessional(id: string): Promise<MedicalProfessional | undefined>;
  createMedicalProfessional(professional: InsertMedicalProfessional): Promise<MedicalProfessional>;
  updateMedicalProfessional(id: string, professional: Partial<InsertMedicalProfessional>): Promise<MedicalProfessional | undefined>;
  deleteMedicalProfessional(id: string): Promise<boolean>;

  // Therapist Availability methods
  getTherapistAvailability(therapistId: string): Promise<TherapistAvailability[]>;
  setTherapistAvailability(therapistId: string, availabilities: Omit<InsertTherapistAvailability, 'therapistId'>[]): Promise<TherapistAvailability[]>;

  // Medical Availability methods
  getMedicalAvailability(professionalId: string): Promise<MedicalAvailability[]>;
  setMedicalAvailability(professionalId: string, availabilities: Omit<InsertMedicalAvailability, 'professionalId'>[]): Promise<MedicalAvailability[]>;

  // Medical Appointment methods
  getAllMedicalAppointments(): Promise<MedicalAppointment[]>;
  createMedicalAppointment(appointment: InsertMedicalAppointment): Promise<MedicalAppointment>;
  updateMedicalAppointment(id: string, appointment: Partial<InsertMedicalAppointment>): Promise<MedicalAppointment | undefined>;
  deleteMedicalAppointment(id: string): Promise<boolean>;

  // Parking Spot methods
  getAllParkingSpots(): Promise<ParkingSpot[]>;
  getParkingSpot(id: string): Promise<ParkingSpot | undefined>;
  createParkingSpot(spot: InsertParkingSpot): Promise<ParkingSpot>;
  updateParkingSpot(id: string, spot: Partial<InsertParkingSpot>): Promise<ParkingSpot | undefined>;
  deleteParkingSpot(id: string): Promise<boolean>;

  // Parking Reservation methods
  getAllParkingReservations(): Promise<ParkingReservation[]>;
  getParkingReservationsByAppointment(appointmentId: string): Promise<ParkingReservation[]>;
  createParkingReservation(reservation: InsertParkingReservation): Promise<ParkingReservation>;
  updateParkingReservation(id: string, reservation: Partial<InsertParkingReservation>): Promise<ParkingReservation | undefined>;
  deleteParkingReservation(id: string): Promise<boolean>;
  deleteParkingReservationsByAppointment(appointmentId: string): Promise<boolean>;

  // Pricing Config methods
  getPricingConfig(): Promise<PricingConfig | undefined>;
  upsertPricingConfig(config: InsertPricingConfig): Promise<PricingConfig>;

  // Equipment methods
  getAllEquipment(): Promise<Equipment[]>;
  getEquipment(id: string): Promise<Equipment | undefined>;
  createEquipment(item: InsertEquipment): Promise<Equipment>;
  updateEquipment(id: string, item: Partial<InsertEquipment>): Promise<Equipment | undefined>;
  deleteEquipment(id: string): Promise<boolean>;

  // Insurance Plan methods
  getAllInsurancePlans(): Promise<InsurancePlan[]>;
  getInsurancePlan(id: string): Promise<InsurancePlan | undefined>;
  createInsurancePlan(plan: InsertInsurancePlan): Promise<InsurancePlan>;
  updateInsurancePlan(id: string, plan: Partial<InsertInsurancePlan>): Promise<InsurancePlan | undefined>;
  deleteInsurancePlan(id: string): Promise<boolean>;

  // Insurance Equipment Pricing methods
  getInsuranceEquipmentPricing(insurancePlanId: string): Promise<InsuranceEquipmentPricing[]>;
  upsertInsuranceEquipmentPricing(data: InsertInsuranceEquipmentPricing): Promise<InsuranceEquipmentPricing>;
  deleteInsuranceEquipmentPricing(id: string): Promise<boolean>;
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

  async getAllActiveSessionPacks(): Promise<SessionPack[]> {
    return await db.select().from(sessionPacks)
      .where(eq(sessionPacks.status, 'active'));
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

  // Medical Professional methods
  async getAllMedicalProfessionals(): Promise<MedicalProfessional[]> {
    return await db.select().from(medicalProfessionals).orderBy(medicalProfessionals.name);
  }

  async getMedicalProfessional(id: string): Promise<MedicalProfessional | undefined> {
    const result = await db.select().from(medicalProfessionals).where(eq(medicalProfessionals.id, id)).limit(1);
    return result[0];
  }

  async createMedicalProfessional(professional: InsertMedicalProfessional): Promise<MedicalProfessional> {
    const result = await db.insert(medicalProfessionals).values(professional).returning();
    return result[0];
  }

  async updateMedicalProfessional(id: string, professional: Partial<InsertMedicalProfessional>): Promise<MedicalProfessional | undefined> {
    const result = await db.update(medicalProfessionals).set(professional).where(eq(medicalProfessionals.id, id)).returning();
    return result[0];
  }

  async deleteMedicalProfessional(id: string): Promise<boolean> {
    const result = await db.delete(medicalProfessionals).where(eq(medicalProfessionals.id, id)).returning();
    return result.length > 0;
  }

  // Therapist Availability methods
  async getTherapistAvailability(therapistId: string): Promise<TherapistAvailability[]> {
    return await db.select().from(therapistAvailability)
      .where(eq(therapistAvailability.therapistId, therapistId))
      .orderBy(therapistAvailability.dayOfWeek);
  }

  async setTherapistAvailability(therapistId: string, availabilities: Omit<InsertTherapistAvailability, 'therapistId'>[]): Promise<TherapistAvailability[]> {
    await db.delete(therapistAvailability).where(eq(therapistAvailability.therapistId, therapistId));
    if (availabilities.length === 0) return [];
    const values = availabilities.map(a => ({ ...a, therapistId }));
    const result = await db.insert(therapistAvailability).values(values).returning();
    return result;
  }

  // Medical Availability methods
  async getMedicalAvailability(professionalId: string): Promise<MedicalAvailability[]> {
    return await db.select().from(medicalAvailability)
      .where(eq(medicalAvailability.professionalId, professionalId))
      .orderBy(medicalAvailability.dayOfWeek);
  }

  async setMedicalAvailability(professionalId: string, availabilities: Omit<InsertMedicalAvailability, 'professionalId'>[]): Promise<MedicalAvailability[]> {
    await db.delete(medicalAvailability).where(eq(medicalAvailability.professionalId, professionalId));
    if (availabilities.length === 0) return [];
    const values = availabilities.map(a => ({ ...a, professionalId }));
    const result = await db.insert(medicalAvailability).values(values).returning();
    return result;
  }

  // Medical Appointment methods
  async getAllMedicalAppointments(): Promise<MedicalAppointment[]> {
    return await db.select().from(medicalAppointments).orderBy(desc(medicalAppointments.date), medicalAppointments.time);
  }

  async createMedicalAppointment(appointment: InsertMedicalAppointment): Promise<MedicalAppointment> {
    const result = await db.insert(medicalAppointments).values(appointment).returning();
    return result[0];
  }

  async updateMedicalAppointment(id: string, appointment: Partial<InsertMedicalAppointment>): Promise<MedicalAppointment | undefined> {
    const result = await db.update(medicalAppointments).set(appointment).where(eq(medicalAppointments.id, id)).returning();
    return result[0];
  }

  async deleteMedicalAppointment(id: string): Promise<boolean> {
    const result = await db.delete(medicalAppointments).where(eq(medicalAppointments.id, id)).returning();
    return result.length > 0;
  }

  // Parking Spot methods
  async getAllParkingSpots(): Promise<ParkingSpot[]> {
    return await db.select().from(parkingSpots).orderBy(parkingSpots.name);
  }

  async getParkingSpot(id: string): Promise<ParkingSpot | undefined> {
    const result = await db.select().from(parkingSpots).where(eq(parkingSpots.id, id)).limit(1);
    return result[0];
  }

  async createParkingSpot(spot: InsertParkingSpot): Promise<ParkingSpot> {
    const result = await db.insert(parkingSpots).values(spot).returning();
    return result[0];
  }

  async updateParkingSpot(id: string, spot: Partial<InsertParkingSpot>): Promise<ParkingSpot | undefined> {
    const result = await db.update(parkingSpots).set(spot).where(eq(parkingSpots.id, id)).returning();
    return result[0];
  }

  async deleteParkingSpot(id: string): Promise<boolean> {
    const result = await db.delete(parkingSpots).where(eq(parkingSpots.id, id)).returning();
    return result.length > 0;
  }

  // Parking Reservation methods
  async getAllParkingReservations(): Promise<ParkingReservation[]> {
    return await db.select().from(parkingReservations).orderBy(desc(parkingReservations.date), parkingReservations.time);
  }

  async getParkingReservationsByAppointment(appointmentId: string): Promise<ParkingReservation[]> {
    return await db.select().from(parkingReservations)
      .where(eq(parkingReservations.appointmentId, appointmentId));
  }

  async createParkingReservation(reservation: InsertParkingReservation): Promise<ParkingReservation> {
    const result = await db.insert(parkingReservations).values(reservation).returning();
    return result[0];
  }

  async updateParkingReservation(id: string, reservation: Partial<InsertParkingReservation>): Promise<ParkingReservation | undefined> {
    const result = await db.update(parkingReservations).set(reservation).where(eq(parkingReservations.id, id)).returning();
    return result[0];
  }

  async deleteParkingReservation(id: string): Promise<boolean> {
    const result = await db.delete(parkingReservations).where(eq(parkingReservations.id, id)).returning();
    return result.length > 0;
  }

  async deleteParkingReservationsByAppointment(appointmentId: string): Promise<boolean> {
    await db.delete(parkingReservations).where(eq(parkingReservations.appointmentId, appointmentId));
    return true;
  }

  // Pricing Config methods
  async getPricingConfig(): Promise<PricingConfig | undefined> {
    const result = await db.select().from(pricingConfig).limit(1);
    return result[0];
  }

  async upsertPricingConfig(config: InsertPricingConfig): Promise<PricingConfig> {
    const existing = await this.getPricingConfig();
    if (existing) {
      const result = await db.update(pricingConfig).set({ ...config, updatedAt: new Date() }).where(eq(pricingConfig.id, existing.id)).returning();
      return result[0];
    }
    const result = await db.insert(pricingConfig).values(config).returning();
    return result[0];
  }

  // Equipment methods
  async getAllEquipment(): Promise<Equipment[]> {
    return await db.select().from(equipment).orderBy(equipment.name);
  }

  async getEquipment(id: string): Promise<Equipment | undefined> {
    const result = await db.select().from(equipment).where(eq(equipment.id, id)).limit(1);
    return result[0];
  }

  async createEquipment(item: InsertEquipment): Promise<Equipment> {
    const result = await db.insert(equipment).values(item).returning();
    return result[0];
  }

  async updateEquipment(id: string, item: Partial<InsertEquipment>): Promise<Equipment | undefined> {
    const result = await db.update(equipment).set(item).where(eq(equipment.id, id)).returning();
    return result[0];
  }

  async deleteEquipment(id: string): Promise<boolean> {
    const result = await db.delete(equipment).where(eq(equipment.id, id)).returning();
    return result.length > 0;
  }

  // Insurance Plan methods
  async getAllInsurancePlans(): Promise<InsurancePlan[]> {
    return await db.select().from(insurancePlans).orderBy(insurancePlans.name);
  }

  async getInsurancePlan(id: string): Promise<InsurancePlan | undefined> {
    const result = await db.select().from(insurancePlans).where(eq(insurancePlans.id, id)).limit(1);
    return result[0];
  }

  async createInsurancePlan(plan: InsertInsurancePlan): Promise<InsurancePlan> {
    const result = await db.insert(insurancePlans).values(plan).returning();
    return result[0];
  }

  async updateInsurancePlan(id: string, plan: Partial<InsertInsurancePlan>): Promise<InsurancePlan | undefined> {
    const result = await db.update(insurancePlans).set(plan).where(eq(insurancePlans.id, id)).returning();
    return result[0];
  }

  async deleteInsurancePlan(id: string): Promise<boolean> {
    const result = await db.delete(insurancePlans).where(eq(insurancePlans.id, id)).returning();
    return result.length > 0;
  }

  // Insurance Equipment Pricing methods
  async getInsuranceEquipmentPricing(insurancePlanId: string): Promise<InsuranceEquipmentPricing[]> {
    return await db.select().from(insuranceEquipmentPricing)
      .where(eq(insuranceEquipmentPricing.insurancePlanId, insurancePlanId));
  }

  async upsertInsuranceEquipmentPricing(data: InsertInsuranceEquipmentPricing): Promise<InsuranceEquipmentPricing> {
    const existing = await db.select().from(insuranceEquipmentPricing)
      .where(and(
        eq(insuranceEquipmentPricing.insurancePlanId, data.insurancePlanId),
        eq(insuranceEquipmentPricing.equipmentId, data.equipmentId)
      )).limit(1);
    if (existing[0]) {
      const result = await db.update(insuranceEquipmentPricing)
        .set({ pricePerSession: data.pricePerSession })
        .where(eq(insuranceEquipmentPricing.id, existing[0].id))
        .returning();
      return result[0];
    }
    const result = await db.insert(insuranceEquipmentPricing).values(data).returning();
    return result[0];
  }

  async deleteInsuranceEquipmentPricing(id: string): Promise<boolean> {
    const result = await db.delete(insuranceEquipmentPricing).where(eq(insuranceEquipmentPricing.id, id)).returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
