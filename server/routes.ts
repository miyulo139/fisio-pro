import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertPatientSchema,
  insertTherapistSchema,
  insertAppointmentSchema,
  insertExerciseSchema,
  insertPatientExerciseSchema,
  insertPatientFeedbackSchema,
  insertFaqSchema,
  insertSessionPackSchema,
  insertMedicalProfessionalSchema,
  insertMedicalAvailabilitySchema,
  insertMedicalAppointmentSchema,
  insertParkingSpotSchema,
  insertParkingReservationSchema,
  insertPricingConfigSchema,
  insertEquipmentSchema,
  insertInsurancePlanSchema,
  insertInsuranceEquipmentPricingSchema,
} from "@shared/schema";
import { z } from "zod";
import { sendWhatsAppMessage, isTwilioConnected, getTwilioClient } from "./twilioClient";
import { classifyIntent, generateResponse, transcribeAudio } from "./whatsappAI";
import twilio from "twilio";
import {
  syncAppointmentToCalendar,
  deleteAppointmentFromCalendar,
  isCalendarConnected,
  listUpcomingEvents,
  listEventsInRange,
  getAllCalendarEventIds,
  setupCalendarWatch,
  stopCalendarWatch,
  getCurrentWatch,
  renewCalendarWatch,
  type CalendarSyncResult,
  type WatchResponse,
} from "./googleCalendar";

// Track sync state
let lastSyncTime: Date | null = null;
let syncInProgress = false;
let webhookEnabled = false;
let watchRenewalInterval: NodeJS.Timeout | null = null;

export async function registerRoutes(app: Express): Promise<Server> {
  // ============ PATIENT ROUTES ============
  
  // Get all patients
  app.get("/api/patients", async (req, res) => {
    try {
      const patients = await storage.getAllPatients();
      res.json(patients);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch patients" });
    }
  });

  // Get single patient
  app.get("/api/patients/:id", async (req, res) => {
    try {
      const patient = await storage.getPatient(req.params.id);
      if (!patient) {
        return res.status(404).json({ error: "Patient not found" });
      }
      res.json(patient);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch patient" });
    }
  });

  // Create patient
  app.post("/api/patients", async (req, res) => {
    try {
      const validatedData = insertPatientSchema.parse(req.body);
      const patient = await storage.createPatient(validatedData);
      res.status(201).json(patient);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid patient data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create patient" });
    }
  });

  // Update patient
  app.patch("/api/patients/:id", async (req, res) => {
    try {
      const validatedData = insertPatientSchema.partial().parse(req.body);
      const patient = await storage.updatePatient(req.params.id, validatedData);
      if (!patient) {
        return res.status(404).json({ error: "Patient not found" });
      }
      res.json(patient);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid patient data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update patient" });
    }
  });

  // Delete patient
  app.delete("/api/patients/:id", async (req, res) => {
    try {
      const success = await storage.deletePatient(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Patient not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete patient" });
    }
  });

  // ============ THERAPIST ROUTES ============

  app.get("/api/therapists", async (req, res) => {
    try {
      const therapists = await storage.getAllTherapists();
      res.json(therapists);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch therapists" });
    }
  });

  app.get("/api/therapists/:id", async (req, res) => {
    try {
      const therapist = await storage.getTherapist(req.params.id);
      if (!therapist) {
        return res.status(404).json({ error: "Therapist not found" });
      }
      res.json(therapist);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch therapist" });
    }
  });

  app.post("/api/therapists", async (req, res) => {
    try {
      const validatedData = insertTherapistSchema.parse(req.body);
      const therapist = await storage.createTherapist(validatedData);
      res.status(201).json(therapist);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid therapist data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create therapist" });
    }
  });

  app.patch("/api/therapists/:id", async (req, res) => {
    try {
      const validatedData = insertTherapistSchema.partial().parse(req.body);
      const therapist = await storage.updateTherapist(req.params.id, validatedData);
      if (!therapist) {
        return res.status(404).json({ error: "Therapist not found" });
      }
      res.json(therapist);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid therapist data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update therapist" });
    }
  });

  app.delete("/api/therapists/:id", async (req, res) => {
    try {
      const success = await storage.deleteTherapist(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Therapist not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete therapist" });
    }
  });

  // Get patient history (appointments and exercises)
  app.get("/api/patients/:id/history", async (req, res) => {
    try {
      const patient = await storage.getPatient(req.params.id);
      if (!patient) {
        return res.status(404).json({ error: "Patient not found" });
      }

      const appointments = await storage.getAppointmentsByPatient(req.params.id);
      const exercises = await storage.getPatientExercises(req.params.id);

      res.json({
        patient,
        appointments,
        exercises,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch patient history" });
    }
  });

  // ============ APPOINTMENT ROUTES ============
  
  // Get all appointments
  app.get("/api/appointments", async (req, res) => {
    try {
      const appointments = await storage.getAllAppointments();
      res.json(appointments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch appointments" });
    }
  });

  // Get appointments by patient
  app.get("/api/appointments/patient/:patientId", async (req, res) => {
    try {
      const appointments = await storage.getAppointmentsByPatient(req.params.patientId);
      res.json(appointments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch appointments" });
    }
  });

  // Get appointments by date range
  app.get("/api/appointments/range", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ error: "startDate and endDate are required" });
      }
      const appointments = await storage.getAppointmentsByDateRange(
        startDate as string,
        endDate as string
      );
      res.json(appointments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch appointments" });
    }
  });

  // Create single appointment
  app.post("/api/appointments", async (req, res) => {
    try {
      const validatedData = insertAppointmentSchema.parse(req.body);
      const appointment = await storage.createAppointment(validatedData);
      
      const patient = await storage.getPatient(appointment.patientId);
      const therapist = appointment.therapistId ? await storage.getTherapist(appointment.therapistId) : undefined;
      
      if (patient) {
        const eventId = await syncAppointmentToCalendar({
          id: appointment.id,
          patientName: patient.name,
          date: appointment.date,
          time: appointment.time,
          duration: 40,
          status: appointment.status,
          googleCalendarEventId: appointment.googleCalendarEventId,
          therapistName: therapist?.name,
        });
        
        if (eventId && !appointment.googleCalendarEventId) {
          await storage.updateAppointment(appointment.id, {
            googleCalendarEventId: eventId,
          });
        }
      }
      
      res.status(201).json(appointment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid appointment data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create appointment" });
    }
  });

  // Create multiple appointments
  app.post("/api/appointments/bulk", async (req, res) => {
    try {
      const appointmentsArray = z.array(insertAppointmentSchema).parse(req.body);
      const appointments = await storage.createMultipleAppointments(appointmentsArray);
      
      try {
        for (const appointment of appointments) {
          const patient = await storage.getPatient(appointment.patientId);
          const therapist = appointment.therapistId ? await storage.getTherapist(appointment.therapistId) : undefined;
          
          if (patient) {
            const eventId = await syncAppointmentToCalendar({
              id: appointment.id,
              patientName: patient.name,
              date: appointment.date,
              time: appointment.time,
              duration: 40,
              status: appointment.status,
              googleCalendarEventId: appointment.googleCalendarEventId,
              therapistName: therapist?.name,
            });
            
            if (eventId && !appointment.googleCalendarEventId) {
              await storage.updateAppointment(appointment.id, {
                googleCalendarEventId: eventId,
              });
            }
          }
        }
      } catch (syncError) {
        console.error('Google Calendar bulk sync failed:', syncError);
      }
      
      res.status(201).json(appointments);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error('Validation error:', error.errors);
        return res.status(400).json({ error: "Invalid appointments data", details: error.errors });
      }
      console.error('Failed to create appointments:', error);
      res.status(500).json({ error: "Failed to create appointments", message: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Update appointment
  app.patch("/api/appointments/:id", async (req, res) => {
    try {
      const validatedData = insertAppointmentSchema.partial().parse(req.body);
      const appointment = await storage.updateAppointment(req.params.id, validatedData);
      if (!appointment) {
        return res.status(404).json({ error: "Appointment not found" });
      }
      
      if (appointment.status === 'rescheduled') {
        try {
          const packs = await storage.getSessionPacksByPatient(appointment.patientId);
          const activePack = packs.find(p => p.status === 'active');
          if (activePack) {
            await storage.updateSessionPack(activePack.id, {
              rescheduleCount: activePack.rescheduleCount + 1,
            });
          }
        } catch (packError) {
          console.error('Failed to update session pack reschedule count:', packError);
        }
      }

      // Sync to Google Calendar if connected (don't fail if sync fails)
      try {
        if ((appointment.status === 'cancelled' || appointment.status === 'rescheduled') && appointment.googleCalendarEventId) {
          console.log(`Appointment ${appointment.id} ${appointment.status} - deleting from Google Calendar`);
          await deleteAppointmentFromCalendar(appointment.googleCalendarEventId);
          await storage.updateAppointment(appointment.id, {
            googleCalendarEventId: null,
          });
        } else if (appointment.googleCalendarEventId) {
          // For other status changes, just update the calendar event
          const patient = await storage.getPatient(appointment.patientId);
          const therapist = appointment.therapistId ? await storage.getTherapist(appointment.therapistId) : undefined;
          if (patient) {
            await syncAppointmentToCalendar({
              id: appointment.id,
              patientName: patient.name,
              date: appointment.date,
              time: appointment.time,
              duration: 40,
              status: appointment.status,
              googleCalendarEventId: appointment.googleCalendarEventId,
              therapistName: therapist?.name,
            });
          }
        }
      } catch (syncError) {
        console.error('Google Calendar sync failed:', syncError);
      }
      
      res.json(appointment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid appointment data", details: error.errors });
      }
      console.error('Failed to update appointment:', error);
      res.status(500).json({ error: "Failed to update appointment" });
    }
  });

  // Delete appointment
  app.delete("/api/appointments/:id", async (req, res) => {
    try {
      // Get appointment before deletion to access Google Calendar event ID
      const appointment = await storage.getAppointment(req.params.id);
      
      const success = await storage.deleteAppointment(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Appointment not found" });
      }
      
      // Delete from Google Calendar if it was synced
      if (appointment?.googleCalendarEventId) {
        await deleteAppointmentFromCalendar(appointment.googleCalendarEventId);
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete appointment" });
    }
  });

  // Update appointment treatment notes and payment status
  app.patch("/api/appointments/:id/treatment", async (req, res) => {
    try {
      const { treatmentNotes, isPaid } = req.body;
      const updateData: { treatmentNotes?: string; isPaid?: number } = {};
      
      if (treatmentNotes !== undefined) updateData.treatmentNotes = treatmentNotes;
      if (isPaid !== undefined) updateData.isPaid = isPaid;
      
      const appointment = await storage.updateAppointment(req.params.id, updateData);
      if (!appointment) {
        return res.status(404).json({ error: "Appointment not found" });
      }
      
      res.json(appointment);
    } catch (error) {
      res.status(500).json({ error: "Failed to update appointment treatment" });
    }
  });

  // ============ EXERCISE ROUTES ============
  
  // Get all exercises
  app.get("/api/exercises", async (req, res) => {
    try {
      const exercises = await storage.getAllExercises();
      res.json(exercises);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch exercises" });
    }
  });

  // Get single exercise
  app.get("/api/exercises/:id", async (req, res) => {
    try {
      const exercise = await storage.getExercise(req.params.id);
      if (!exercise) {
        return res.status(404).json({ error: "Exercise not found" });
      }
      res.json(exercise);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch exercise" });
    }
  });

  // Create exercise
  app.post("/api/exercises", async (req, res) => {
    try {
      const validatedData = insertExerciseSchema.parse(req.body);
      const exercise = await storage.createExercise(validatedData);
      res.status(201).json(exercise);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid exercise data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create exercise" });
    }
  });

  // Update exercise
  app.patch("/api/exercises/:id", async (req, res) => {
    try {
      const validatedData = insertExerciseSchema.partial().parse(req.body);
      const exercise = await storage.updateExercise(req.params.id, validatedData);
      if (!exercise) {
        return res.status(404).json({ error: "Exercise not found" });
      }
      res.json(exercise);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid exercise data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update exercise" });
    }
  });

  // Delete exercise
  app.delete("/api/exercises/:id", async (req, res) => {
    try {
      const success = await storage.deleteExercise(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Exercise not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete exercise" });
    }
  });

  // ============ PATIENT EXERCISE ASSIGNMENT ROUTES ============
  
  // Get exercises for a patient
  app.get("/api/patient-exercises/:patientId", async (req, res) => {
    try {
      const patientExercises = await storage.getPatientExercises(req.params.patientId);
      res.json(patientExercises);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch patient exercises" });
    }
  });

  // Assign exercises to patient
  app.post("/api/patient-exercises", async (req, res) => {
    try {
      const schema = z.object({
        patientId: z.string(),
        exerciseIds: z.array(z.string()),
      });
      const { patientId, exerciseIds } = schema.parse(req.body);
      const assignments = await storage.assignExercisesToPatient(patientId, exerciseIds);
      res.status(201).json(assignments);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to assign exercises" });
    }
  });

  // Update exercise completion
  app.patch("/api/patient-exercises/:id/completion", async (req, res) => {
    try {
      const schema = z.object({
        completed: z.number().int().min(0),
      });
      const { completed } = schema.parse(req.body);
      const patientExercise = await storage.updatePatientExerciseCompletion(req.params.id, completed);
      if (!patientExercise) {
        return res.status(404).json({ error: "Patient exercise not found" });
      }
      res.json(patientExercise);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update completion" });
    }
  });

  // Remove exercise assignment
  app.delete("/api/patient-exercises/:id", async (req, res) => {
    try {
      const success = await storage.removePatientExercise(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Patient exercise not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to remove exercise" });
    }
  });

  // ============ FEEDBACK ROUTES ============
  
  // Get all feedback
  app.get("/api/feedback", async (req, res) => {
    try {
      const feedback = await storage.getAllFeedback();
      res.json(feedback);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  // Get feedback by patient
  app.get("/api/feedback/patient/:patientId", async (req, res) => {
    try {
      const feedback = await storage.getFeedbackByPatient(req.params.patientId);
      res.json(feedback);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  // Get feedback stats
  app.get("/api/feedback/stats", async (req, res) => {
    try {
      const stats = await storage.getFeedbackStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch feedback stats" });
    }
  });

  // Create feedback
  app.post("/api/feedback", async (req, res) => {
    try {
      const validatedData = insertPatientFeedbackSchema.parse(req.body);
      const feedback = await storage.createFeedback(validatedData);
      res.status(201).json(feedback);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid feedback data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create feedback" });
    }
  });

  // ============ STATS/DASHBOARD ROUTES ============
  
  // Get dashboard stats
  app.get("/api/stats/dashboard", async (req, res) => {
    try {
      const [patients, appointments, feedbackStats] = await Promise.all([
        storage.getAllPatients(),
        storage.getAllAppointments(),
        storage.getFeedbackStats(),
      ]);

      const completedAppointments = appointments.filter(a => a.status === 'completed');
      const totalRevenue = appointments
        .filter(a => a.status === 'completed' && a.isPaid === 1)
        .reduce((sum, a) => sum + Number(a.price), 0);

      res.json({
        totalPatients: patients.length,
        totalAppointments: appointments.length,
        completedAppointments: completedAppointments.length,
        totalRevenue,
        feedbackStats,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch dashboard stats" });
    }
  });

  // ============ GOOGLE CALENDAR ROUTES (using Replit integration) ============
  
  // Check if Google Calendar is connected
  app.get("/api/google-calendar/status", async (req, res) => {
    try {
      const connected = await isCalendarConnected();
      res.json({ connected });
    } catch (error) {
      console.error('Error checking calendar status:', error);
      res.json({ connected: false });
    }
  });

  // Get upcoming events from Google Calendar
  app.get("/api/google-calendar/events", async (req, res) => {
    try {
      const connected = await isCalendarConnected();
      if (!connected) {
        return res.status(400).json({ error: "Google Calendar not connected" });
      }
      
      const maxResults = parseInt(req.query.maxResults as string) || 50;
      const events = await listUpcomingEvents(maxResults);
      
      res.json(events);
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      res.status(500).json({ error: "Failed to fetch calendar events" });
    }
  });

  // Get events in a date range from Google Calendar
  app.get("/api/google-calendar/events/range", async (req, res) => {
    try {
      const connected = await isCalendarConnected();
      if (!connected) {
        return res.status(400).json({ error: "Google Calendar not connected" });
      }
      
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ error: "startDate and endDate are required" });
      }
      
      const events = await listEventsInRange(
        new Date(startDate as string),
        new Date(endDate as string)
      );
      
      res.json(events);
    } catch (error) {
      console.error('Error fetching calendar events in range:', error);
      res.status(500).json({ error: "Failed to fetch calendar events" });
    }
  });

  // Bidirectional sync: Sync appointments with Google Calendar
  app.post("/api/google-calendar/sync", async (req, res) => {
    try {
      const result = await performBidirectionalSync();
      res.json(result);
    } catch (error) {
      console.error('Error during bidirectional sync:', error);
      res.status(500).json({ error: "Failed to sync with Google Calendar" });
    }
  });

  // Get sync status
  app.get("/api/google-calendar/sync-status", async (req, res) => {
    try {
      const connected = await isCalendarConnected();
      const currentWatch = getCurrentWatch();
      res.json({ 
        connected,
        lastSyncTime: lastSyncTime?.toISOString() || null,
        syncInProgress,
        webhookEnabled,
        webhookExpiration: currentWatch?.expiration ? new Date(parseInt(currentWatch.expiration)).toISOString() : null
      });
    } catch (error) {
      res.json({ connected: false, lastSyncTime: null, syncInProgress: false, webhookEnabled: false });
    }
  });

  // ============ WEBHOOK ENDPOINTS ============

  // Webhook endpoint to receive Google Calendar notifications
  app.post("/api/google-calendar/webhook", async (req, res) => {
    try {
      // Google sends a sync message first, then resource changes
      const channelId = req.headers['x-goog-channel-id'] as string;
      const resourceState = req.headers['x-goog-resource-state'] as string;
      const resourceId = req.headers['x-goog-resource-id'] as string;
      
      console.log(`Webhook received: state=${resourceState}, channel=${channelId}, resource=${resourceId}`);
      
      // Respond immediately to acknowledge receipt
      res.status(200).send('OK');
      
      // Process the notification asynchronously
      if (resourceState === 'sync') {
        // Initial sync verification - no action needed
        console.log('Webhook sync verification received');
      } else if (resourceState === 'exists' || resourceState === 'update') {
        // Calendar was modified - trigger sync
        console.log('Calendar change detected via webhook, triggering sync...');
        setTimeout(async () => {
          try {
            const result = await performBidirectionalSync();
            if (result.deletedFromLocal.length > 0) {
              console.log(`Webhook sync: ${result.deletedFromLocal.length} appointments removed`);
            }
          } catch (err) {
            console.error('Webhook sync error:', err);
          }
        }, 1000); // Small delay to ensure Google has committed the change
      }
    } catch (error) {
      console.error('Webhook processing error:', error);
      res.status(200).send('OK'); // Always respond OK to prevent retries
    }
  });

  // Setup webhook for real-time sync
  app.post("/api/google-calendar/webhook/setup", async (req, res) => {
    try {
      const connected = await isCalendarConnected();
      if (!connected) {
        return res.status(400).json({ error: "Google Calendar not connected" });
      }

      // Get the public URL for webhook
      // In production, use REPLIT_DEV_DOMAIN or the deployed URL
      let webhookUrl = req.body.webhookUrl;
      
      if (!webhookUrl) {
        // Try to construct from environment or request
        const host = req.headers.host;
        const protocol = req.headers['x-forwarded-proto'] || 'https';
        
        if (host && host.includes('.replit.app') || host?.includes('.repl.co')) {
          webhookUrl = `${protocol}://${host}/api/google-calendar/webhook`;
        } else {
          return res.status(400).json({ 
            error: "Public URL required for webhooks. Please deploy the app first or provide webhookUrl.",
            hint: "Deploy the app to get a public .replit.app URL"
          });
        }
      }

      console.log(`Setting up webhook at: ${webhookUrl}`);
      
      const watch = await setupCalendarWatch(webhookUrl);
      
      if (watch) {
        webhookEnabled = true;
        
        // Setup renewal before expiration (renew 1 hour before expiry)
        if (watchRenewalInterval) {
          clearInterval(watchRenewalInterval);
        }
        
        const expirationMs = parseInt(watch.expiration);
        const renewalTime = expirationMs - Date.now() - (60 * 60 * 1000); // 1 hour before expiry
        
        if (renewalTime > 0) {
          watchRenewalInterval = setTimeout(async () => {
            console.log('Renewing calendar watch...');
            await renewCalendarWatch(webhookUrl);
          }, renewalTime);
        }
        
        res.json({ 
          success: true, 
          webhookUrl,
          expiration: new Date(expirationMs).toISOString(),
          message: 'Real-time sync enabled'
        });
      } else {
        res.status(500).json({ error: "Failed to setup webhook" });
      }
    } catch (error: any) {
      console.error('Webhook setup error:', error);
      res.status(500).json({ error: error.message || "Failed to setup webhook" });
    }
  });

  // Stop webhook
  app.delete("/api/google-calendar/webhook", async (req, res) => {
    try {
      const stopped = await stopCalendarWatch();
      webhookEnabled = false;
      
      if (watchRenewalInterval) {
        clearTimeout(watchRenewalInterval);
        watchRenewalInterval = null;
      }
      
      res.json({ success: stopped, message: 'Webhook disabled, falling back to polling' });
    } catch (error) {
      console.error('Webhook stop error:', error);
      res.status(500).json({ error: "Failed to stop webhook" });
    }
  });

  // Bidirectional sync function
  async function performBidirectionalSync(): Promise<CalendarSyncResult> {
    if (syncInProgress) {
      return {
        synced: false,
        deletedFromLocal: [],
        errors: ['Sync already in progress'],
        lastSyncTime: lastSyncTime?.toISOString() || '',
      };
    }

    syncInProgress = true;
    const deletedFromLocal: string[] = [];
    const errors: string[] = [];

    try {
      const connected = await isCalendarConnected();
      if (!connected) {
        return {
          synced: false,
          deletedFromLocal: [],
          errors: ['Google Calendar not connected'],
          lastSyncTime: lastSyncTime?.toISOString() || '',
        };
      }

      // Get all appointments with Google Calendar event IDs
      const allAppointments = await storage.getAllAppointments();
      const appointmentsWithEventId = allAppointments.filter(apt => apt.googleCalendarEventId);

      // Get all current event IDs from Google Calendar (without title filter)
      const calendarEventIds = await getAllCalendarEventIds();
      console.log(`Found ${calendarEventIds.size} events in Google Calendar, checking ${appointmentsWithEventId.length} local appointments`);

      // Safety check: if calendar returns empty or very few events but we have many appointments,
      // this might be an API error - skip sync to avoid data loss
      if (calendarEventIds.size === 0 && appointmentsWithEventId.length > 0) {
        console.warn('Calendar returned 0 events but we have appointments - skipping sync to prevent data loss');
        return {
          synced: false,
          deletedFromLocal: [],
          errors: ['Calendar API returned empty results - sync skipped for safety'],
          lastSyncTime: lastSyncTime?.toISOString() || '',
        };
      }

      // Check each appointment's event - if deleted from calendar, delete from local
      for (const appointment of appointmentsWithEventId) {
        if (appointment.googleCalendarEventId && !calendarEventIds.has(appointment.googleCalendarEventId)) {
          // Event was deleted from Google Calendar, delete from local
          try {
            await storage.deleteAppointment(appointment.id);
            deletedFromLocal.push(appointment.id);
            console.log(`Deleted appointment ${appointment.id} - event ${appointment.googleCalendarEventId} was removed from Google Calendar`);
          } catch (err) {
            errors.push(`Failed to delete appointment ${appointment.id}`);
            console.error(`Failed to delete appointment ${appointment.id}:`, err);
          }
        }
      }

      lastSyncTime = new Date();
      
      return {
        synced: true,
        deletedFromLocal,
        errors,
        lastSyncTime: lastSyncTime.toISOString(),
      };
    } catch (error) {
      console.error('Bidirectional sync error:', error);
      return {
        synced: false,
        deletedFromLocal,
        errors: [...errors, 'Sync failed: ' + (error as Error).message],
        lastSyncTime: lastSyncTime?.toISOString() || '',
      };
    } finally {
      syncInProgress = false;
    }
  }

  // Start automatic sync every 2 minutes
  const SYNC_INTERVAL = 2 * 60 * 1000; // 2 minutes
  setInterval(async () => {
    try {
      const connected = await isCalendarConnected();
      if (connected) {
        console.log('Running automatic calendar sync...');
        const result = await performBidirectionalSync();
        if (result.deletedFromLocal.length > 0) {
          console.log(`Sync completed: ${result.deletedFromLocal.length} appointments removed`);
        }
      }
    } catch (error) {
      console.error('Automatic sync error:', error);
    }
  }, SYNC_INTERVAL);

  // Run initial sync after 10 seconds
  setTimeout(async () => {
    try {
      const connected = await isCalendarConnected();
      if (connected) {
        console.log('Running initial calendar sync...');
        await performBidirectionalSync();
      }
    } catch (error) {
      console.error('Initial sync error:', error);
    }
  }, 10000);

  // ============ FAQ ROUTES ============

  app.get("/api/faqs", async (req, res) => {
    try {
      const allFaqs = await storage.getAllFaqs();
      res.json(allFaqs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch FAQs" });
    }
  });

  app.post("/api/faqs", async (req, res) => {
    try {
      const parsed = insertFaqSchema.parse(req.body);
      const faq = await storage.createFaq(parsed);
      res.status(201).json(faq);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create FAQ" });
    }
  });

  app.patch("/api/faqs/:id", async (req, res) => {
    try {
      const faq = await storage.updateFaq(req.params.id, req.body);
      if (!faq) return res.status(404).json({ error: "FAQ not found" });
      res.json(faq);
    } catch (error) {
      res.status(500).json({ error: "Failed to update FAQ" });
    }
  });

  app.delete("/api/faqs/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteFaq(req.params.id);
      if (!deleted) return res.status(404).json({ error: "FAQ not found" });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete FAQ" });
    }
  });

  // ============ SESSION PACK ROUTES ============

  app.get("/api/session-packs/:patientId", async (req, res) => {
    try {
      const packs = await storage.getSessionPacksByPatient(req.params.patientId);
      res.json(packs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch session packs" });
    }
  });

  app.post("/api/session-packs", async (req, res) => {
    try {
      const parsed = insertSessionPackSchema.parse(req.body);
      const pack = await storage.createSessionPack(parsed);
      res.status(201).json(pack);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create session pack" });
    }
  });

  app.patch("/api/session-packs/:id", async (req, res) => {
    try {
      const pack = await storage.updateSessionPack(req.params.id, req.body);
      if (!pack) return res.status(404).json({ error: "Session pack not found" });
      res.json(pack);
    } catch (error) {
      res.status(500).json({ error: "Failed to update session pack" });
    }
  });

  app.get("/api/session-packs", async (req, res) => {
    try {
      const packs = await storage.getAllActiveSessionPacks();
      res.json(packs);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch session packs" });
    }
  });

  // ============ WHATSAPP ROUTES ============

  // WhatsApp status
  app.get("/api/whatsapp/status", async (req, res) => {
    try {
      const connected = await isTwilioConnected();
      res.json({ connected });
    } catch (error) {
      res.json({ connected: false });
    }
  });

  // Get all conversations
  app.get("/api/whatsapp/conversations", async (req, res) => {
    try {
      const conversations = await storage.getAllWhatsappConversations();
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Get messages for a conversation
  app.get("/api/whatsapp/conversations/:id/messages", async (req, res) => {
    try {
      const messages = await storage.getWhatsappMessages(req.params.id);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Send manual message from admin
  app.post("/api/whatsapp/send", async (req, res) => {
    try {
      const { conversationId, message } = req.body;
      const conversation = await storage.getWhatsappConversation(conversationId);
      if (!conversation) return res.status(404).json({ error: "Conversation not found" });

      const sid = await sendWhatsAppMessage(conversation.whatsappNumber, message);
      if (!sid) return res.status(500).json({ error: "Failed to send message" });

      await storage.createWhatsappMessage({
        conversationId,
        direction: "outbound",
        content: message,
        twilioSid: sid,
      });

      await storage.updateWhatsappConversation(conversationId, {
        lastMessage: message,
        lastMessageAt: new Date(),
      });

      res.json({ success: true, sid });
    } catch (error) {
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // Twilio WhatsApp webhook - receives incoming messages
  app.post("/api/whatsapp/webhook", async (req, res) => {
    try {
      const { Body, From, MediaUrl0, MediaContentType0, MessageSid } = req.body;
      const whatsappNumber = From || '';
      let messageContent = Body || '';
      let mediaUrl = MediaUrl0 || null;
      let mediaType = MediaContentType0 || null;

      console.log(`WhatsApp message received from ${whatsappNumber}: ${messageContent}`);

      // Handle audio messages - transcribe
      if (mediaType && mediaType.startsWith('audio/') && mediaUrl) {
        const transcription = await transcribeAudio(mediaUrl);
        if (transcription) {
          messageContent = transcription;
          console.log(`Audio transcribed: ${transcription}`);
        } else {
          messageContent = messageContent || "[Audio no reconocido]";
        }
      }

      // Find or create conversation
      let conversation = await storage.getWhatsappConversationByNumber(whatsappNumber);

      // Try to find patient by phone number
      const cleanNumber = whatsappNumber.replace('whatsapp:', '');
      const patient = await storage.getPatientByPhone(cleanNumber);

      if (!conversation) {
        conversation = await storage.createWhatsappConversation({
          whatsappNumber,
          patientId: patient?.id || null,
          patientName: patient?.name || null,
          lastMessage: messageContent,
          lastMessageAt: new Date(),
          status: "active",
        });
      } else {
        await storage.updateWhatsappConversation(conversation.id, {
          lastMessage: messageContent,
          lastMessageAt: new Date(),
          patientId: patient?.id || conversation.patientId,
          patientName: patient?.name || conversation.patientName,
        });
        conversation = (await storage.getWhatsappConversation(conversation.id))!;
      }

      // Store inbound message
      await storage.createWhatsappMessage({
        conversationId: conversation.id,
        direction: "inbound",
        content: messageContent,
        mediaUrl,
        mediaType: mediaType ? (mediaType.startsWith('image') ? 'image' : mediaType.startsWith('audio') ? 'audio' : 'document') : undefined,
        twilioSid: MessageSid,
      });

      // Get recent messages for context
      const recentMessages = await storage.getWhatsappMessages(conversation.id);
      const recentContext = recentMessages.slice(-10).map(m => ({
        role: m.direction === 'inbound' ? 'user' : 'assistant',
        content: m.content,
      }));

      // Classify intent
      const context = {
        patientId: conversation.patientId || undefined,
        patientName: conversation.patientName || undefined,
        whatsappNumber,
        recentMessages: recentContext,
        cancellationCount: conversation.cancellationCount,
        rescheduleCount: conversation.rescheduleCount,
      };

      const intent = await classifyIntent(messageContent, context);

      // Update conversation intent and track cancellation/reschedule counters
      const updates: Record<string, any> = { intent };
      if (intent === 'cancel') {
        updates.cancellationCount = conversation.cancellationCount + 1;
      } else if (intent === 'reschedule') {
        updates.rescheduleCount = conversation.rescheduleCount + 1;
      }
      await storage.updateWhatsappConversation(conversation.id, updates);

      // Generate AI response
      const aiResponse = await generateResponse(
        messageContent,
        intent,
        context,
        mediaUrl || undefined,
        mediaType || undefined,
      );

      // Send response via WhatsApp
      const sid = await sendWhatsAppMessage(whatsappNumber, aiResponse);

      // Store outbound message
      await storage.createWhatsappMessage({
        conversationId: conversation.id,
        direction: "outbound",
        content: aiResponse,
        twilioSid: sid || undefined,
      });

      // Update conversation
      await storage.updateWhatsappConversation(conversation.id, {
        lastMessage: aiResponse,
        lastMessageAt: new Date(),
      });

      // Respond to Twilio (must send TwiML or empty response)
      res.set('Content-Type', 'text/xml');
      res.send('<Response></Response>');
    } catch (error) {
      console.error('WhatsApp webhook error:', error);
      res.set('Content-Type', 'text/xml');
      res.send('<Response></Response>');
    }
  });

  // Twilio status callback
  app.post("/api/whatsapp/status-callback", async (req, res) => {
    console.log('WhatsApp status callback:', req.body.MessageStatus, req.body.MessageSid);
    res.sendStatus(200);
  });

  // ============ MEDICAL PROFESSIONAL ROUTES ============

  app.get("/api/medical-professionals", async (req, res) => {
    try {
      const professionals = await storage.getAllMedicalProfessionals();
      res.json(professionals);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch medical professionals" });
    }
  });

  app.post("/api/medical-professionals", async (req, res) => {
    try {
      const parsed = insertMedicalProfessionalSchema.parse(req.body);
      const professional = await storage.createMedicalProfessional(parsed);
      res.status(201).json(professional);
    } catch (error) {
      res.status(400).json({ error: "Invalid medical professional data" });
    }
  });

  app.patch("/api/medical-professionals/:id", async (req, res) => {
    try {
      const professional = await storage.updateMedicalProfessional(req.params.id, req.body);
      if (!professional) return res.status(404).json({ error: "Professional not found" });
      res.json(professional);
    } catch (error) {
      res.status(400).json({ error: "Failed to update professional" });
    }
  });

  app.delete("/api/medical-professionals/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteMedicalProfessional(req.params.id);
      if (!deleted) return res.status(404).json({ error: "Professional not found" });
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ error: "Failed to delete professional" });
    }
  });

  // ============ THERAPIST AVAILABILITY ROUTES ============

  app.get("/api/therapist-availability/:therapistId", async (req, res) => {
    try {
      const availability = await storage.getTherapistAvailability(req.params.therapistId);
      res.json(availability);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch therapist availability" });
    }
  });

  app.get("/api/therapist-availability", async (req, res) => {
    try {
      const allTherapists = await storage.getAllTherapists();
      const allAvailability: Record<string, any[]> = {};
      for (const t of allTherapists) {
        allAvailability[t.id] = await storage.getTherapistAvailability(t.id);
      }
      res.json(allAvailability);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch all therapist availability" });
    }
  });

  app.put("/api/therapist-availability/:therapistId", async (req, res) => {
    try {
      const { availabilities } = req.body;
      const result = await storage.setTherapistAvailability(req.params.therapistId, availabilities || []);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: "Failed to set therapist availability" });
    }
  });

  // ============ MEDICAL AVAILABILITY ROUTES ============

  app.get("/api/medical-availability/:professionalId", async (req, res) => {
    try {
      const availability = await storage.getMedicalAvailability(req.params.professionalId);
      res.json(availability);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch availability" });
    }
  });

  app.get("/api/medical-availability", async (req, res) => {
    try {
      const professionals = await storage.getAllMedicalProfessionals();
      const allAvailability: Record<string, any[]> = {};
      for (const p of professionals) {
        allAvailability[p.id] = await storage.getMedicalAvailability(p.id);
      }
      res.json(allAvailability);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch all availability" });
    }
  });

  app.put("/api/medical-availability/:professionalId", async (req, res) => {
    try {
      const { availabilities } = req.body;
      const result = await storage.setMedicalAvailability(req.params.professionalId, availabilities || []);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: "Failed to set availability" });
    }
  });

  // ============ MEDICAL APPOINTMENT ROUTES ============

  app.get("/api/medical-appointments", async (req, res) => {
    try {
      const appointments = await storage.getAllMedicalAppointments();
      res.json(appointments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch medical appointments" });
    }
  });

  app.post("/api/medical-appointments", async (req, res) => {
    try {
      const parsed = insertMedicalAppointmentSchema.parse(req.body);
      const appointment = await storage.createMedicalAppointment(parsed);
      res.status(201).json(appointment);
    } catch (error) {
      res.status(400).json({ error: "Invalid medical appointment data" });
    }
  });

  app.patch("/api/medical-appointments/:id", async (req, res) => {
    try {
      const appointment = await storage.updateMedicalAppointment(req.params.id, req.body);
      if (!appointment) return res.status(404).json({ error: "Appointment not found" });
      res.json(appointment);
    } catch (error) {
      res.status(400).json({ error: "Failed to update appointment" });
    }
  });

  app.delete("/api/medical-appointments/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteMedicalAppointment(req.params.id);
      if (!deleted) return res.status(404).json({ error: "Appointment not found" });
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ error: "Failed to delete appointment" });
    }
  });

  // ============ PARKING SPOT ROUTES ============

  app.get("/api/parking-spots", async (req, res) => {
    try {
      const spots = await storage.getAllParkingSpots();
      res.json(spots);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch parking spots" });
    }
  });

  app.post("/api/parking-spots", async (req, res) => {
    try {
      const parsed = insertParkingSpotSchema.parse(req.body);
      const spot = await storage.createParkingSpot(parsed);
      res.status(201).json(spot);
    } catch (error) {
      res.status(400).json({ error: "Invalid parking spot data" });
    }
  });

  app.patch("/api/parking-spots/:id", async (req, res) => {
    try {
      const spot = await storage.updateParkingSpot(req.params.id, req.body);
      if (!spot) return res.status(404).json({ error: "Parking spot not found" });
      res.json(spot);
    } catch (error) {
      res.status(400).json({ error: "Failed to update parking spot" });
    }
  });

  app.delete("/api/parking-spots/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteParkingSpot(req.params.id);
      if (!deleted) return res.status(404).json({ error: "Parking spot not found" });
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ error: "Failed to delete parking spot" });
    }
  });

  // ============ PARKING RESERVATION ROUTES ============

  app.get("/api/parking-reservations", async (req, res) => {
    try {
      const reservations = await storage.getAllParkingReservations();
      res.json(reservations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch parking reservations" });
    }
  });

  app.post("/api/parking-reservations", async (req, res) => {
    try {
      const parsed = insertParkingReservationSchema.parse(req.body);
      const reservation = await storage.createParkingReservation(parsed);
      res.status(201).json(reservation);
    } catch (error) {
      res.status(400).json({ error: "Invalid parking reservation data" });
    }
  });

  app.patch("/api/parking-reservations/:id", async (req, res) => {
    try {
      const reservation = await storage.updateParkingReservation(req.params.id, req.body);
      if (!reservation) return res.status(404).json({ error: "Reservation not found" });
      res.json(reservation);
    } catch (error) {
      res.status(400).json({ error: "Failed to update reservation" });
    }
  });

  app.delete("/api/parking-reservations/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteParkingReservation(req.params.id);
      if (!deleted) return res.status(404).json({ error: "Reservation not found" });
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ error: "Failed to delete reservation" });
    }
  });

  // ===== PRICING CONFIG ROUTES =====
  app.get("/api/pricing-config", async (_req, res) => {
    try {
      const config = await storage.getPricingConfig();
      if (!config) {
        const defaultConfig = await storage.upsertPricingConfig({
          individualSessionPrice: "150.00",
          packSessionCount: 10,
          packPrice: "1500.00",
        });
        return res.json(defaultConfig);
      }
      res.json(config);
    } catch (error) {
      res.status(500).json({ error: "Failed to get pricing config" });
    }
  });

  app.put("/api/pricing-config", async (req, res) => {
    try {
      const parsed = insertPricingConfigSchema.parse(req.body);
      const config = await storage.upsertPricingConfig(parsed);
      res.json(config);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid pricing config", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update pricing config" });
    }
  });

  // ===== EQUIPMENT ROUTES =====
  app.get("/api/equipment", async (_req, res) => {
    try {
      const items = await storage.getAllEquipment();
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to get equipment" });
    }
  });

  app.post("/api/equipment", async (req, res) => {
    try {
      const parsed = insertEquipmentSchema.parse(req.body);
      const item = await storage.createEquipment(parsed);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid equipment data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create equipment" });
    }
  });

  app.patch("/api/equipment/:id", async (req, res) => {
    try {
      const parsed = insertEquipmentSchema.partial().parse(req.body);
      const item = await storage.updateEquipment(req.params.id, parsed);
      if (!item) return res.status(404).json({ error: "Equipment not found" });
      res.json(item);
    } catch (error) {
      res.status(400).json({ error: "Failed to update equipment" });
    }
  });

  app.delete("/api/equipment/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteEquipment(req.params.id);
      if (!deleted) return res.status(404).json({ error: "Equipment not found" });
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ error: "Failed to delete equipment" });
    }
  });

  // ===== INSURANCE PLAN ROUTES =====
  app.get("/api/insurance-plans", async (_req, res) => {
    try {
      const plans = await storage.getAllInsurancePlans();
      res.json(plans);
    } catch (error) {
      res.status(500).json({ error: "Failed to get insurance plans" });
    }
  });

  app.post("/api/insurance-plans", async (req, res) => {
    try {
      const parsed = insertInsurancePlanSchema.parse(req.body);
      const plan = await storage.createInsurancePlan(parsed);
      res.status(201).json(plan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid insurance plan data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create insurance plan" });
    }
  });

  app.patch("/api/insurance-plans/:id", async (req, res) => {
    try {
      const parsed = insertInsurancePlanSchema.partial().parse(req.body);
      const plan = await storage.updateInsurancePlan(req.params.id, parsed);
      if (!plan) return res.status(404).json({ error: "Insurance plan not found" });
      res.json(plan);
    } catch (error) {
      res.status(400).json({ error: "Failed to update insurance plan" });
    }
  });

  app.delete("/api/insurance-plans/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteInsurancePlan(req.params.id);
      if (!deleted) return res.status(404).json({ error: "Insurance plan not found" });
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ error: "Failed to delete insurance plan" });
    }
  });

  // ===== INSURANCE EQUIPMENT PRICING ROUTES =====
  app.get("/api/insurance-equipment-pricing/:insurancePlanId", async (req, res) => {
    try {
      const pricing = await storage.getInsuranceEquipmentPricing(req.params.insurancePlanId);
      res.json(pricing);
    } catch (error) {
      res.status(500).json({ error: "Failed to get insurance equipment pricing" });
    }
  });

  app.put("/api/insurance-equipment-pricing", async (req, res) => {
    try {
      const { insurancePlanId, pricings } = req.body;
      if (!insurancePlanId || !Array.isArray(pricings)) {
        return res.status(400).json({ error: "insurancePlanId and pricings array required" });
      }
      const results = [];
      for (const p of pricings) {
        if (p.pricePerSession && p.pricePerSession !== "" && p.pricePerSession !== "0.00") {
          const result = await storage.upsertInsuranceEquipmentPricing({
            insurancePlanId,
            equipmentId: p.equipmentId,
            pricePerSession: p.pricePerSession,
          });
          results.push(result);
        }
      }
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: "Failed to update insurance equipment pricing" });
    }
  });

  app.delete("/api/insurance-equipment-pricing/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteInsuranceEquipmentPricing(req.params.id);
      if (!deleted) return res.status(404).json({ error: "Pricing not found" });
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ error: "Failed to delete insurance equipment pricing" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
