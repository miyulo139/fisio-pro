import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertPatientSchema,
  insertAppointmentSchema,
  insertExerciseSchema,
  insertPatientExerciseSchema,
  insertPatientFeedbackSchema,
} from "@shared/schema";
import { z } from "zod";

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
      
      // Sync to Google Calendar if connected
      const { syncAppointmentToCalendar } = require('./googleCalendar');
      const patient = await storage.getPatient(appointment.patientId);
      
      if (patient) {
        const eventId = await syncAppointmentToCalendar(storage, {
          id: appointment.id,
          patientName: patient.name,
          date: appointment.date,
          time: appointment.time,
          duration: 60, // 60 minutes default duration
          status: appointment.status,
          googleCalendarEventId: appointment.googleCalendarEventId,
        });
        
        // Update appointment with Google Calendar event ID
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
      
      // Sync each appointment to Google Calendar if connected (don't fail if sync fails)
      try {
        const { syncAppointmentToCalendar } = require('./googleCalendar');
        
        for (const appointment of appointments) {
          const patient = await storage.getPatient(appointment.patientId);
          
          if (patient) {
            const eventId = await syncAppointmentToCalendar(storage, {
              id: appointment.id,
              patientName: patient.name,
              date: appointment.date,
              time: appointment.time,
              duration: 60, // 60 minutes default duration
              status: appointment.status,
              googleCalendarEventId: appointment.googleCalendarEventId,
            });
            
            // Update appointment with Google Calendar event ID
            if (eventId && !appointment.googleCalendarEventId) {
              await storage.updateAppointment(appointment.id, {
                googleCalendarEventId: eventId,
              });
            }
          }
        }
      } catch (syncError) {
        console.error('Google Calendar bulk sync failed:', syncError);
        // Continue anyway - appointments were created successfully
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
      
      // Sync to Google Calendar if connected (don't fail if sync fails)
      try {
        const { syncAppointmentToCalendar } = require('./googleCalendar');
        const patient = await storage.getPatient(appointment.patientId);
        
        if (patient && appointment.googleCalendarEventId) {
          await syncAppointmentToCalendar(storage, {
            id: appointment.id,
            patientName: patient.name,
            date: appointment.date,
            time: appointment.time,
            duration: 60, // 60 minutes default duration
            status: appointment.status,
            googleCalendarEventId: appointment.googleCalendarEventId,
          });
        }
      } catch (syncError) {
        console.error('Google Calendar sync failed:', syncError);
        // Continue anyway - appointment was updated successfully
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
        const { deleteAppointmentFromCalendar } = require('./googleCalendar');
        await deleteAppointmentFromCalendar(storage, appointment.googleCalendarEventId);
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

  // ============ GOOGLE CALENDAR AUTH ROUTES ============
  
  // Get Google Calendar authorization URL
  app.get("/api/auth/google/url", (req, res) => {
    try {
      const { getAuthUrl } = require('./googleCalendar');
      const authUrl = getAuthUrl();
      res.json({ authUrl });
    } catch (error) {
      console.error('Error generating auth URL:', error);
      res.status(500).json({ error: "Failed to generate authorization URL" });
    }
  });

  // Handle OAuth callback from Google
  app.get("/api/auth/google/callback", async (req, res) => {
    try {
      const { code } = req.query;
      
      if (!code || typeof code !== 'string') {
        return res.status(400).json({ error: "Authorization code is required" });
      }

      const { getTokensFromCode } = require('./googleCalendar');
      const tokens = await getTokensFromCode(code);

      // Save tokens to database
      const existingSettings = await storage.getGoogleCalendarSettings();
      
      if (existingSettings) {
        await storage.updateGoogleCalendarSettings({
          accessToken: tokens.access_token!,
          refreshToken: tokens.refresh_token || existingSettings.refreshToken,
          expiryDate: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          scope: tokens.scope || null,
          tokenType: tokens.token_type || null,
          isActive: 1,
        });
      } else {
        await storage.saveGoogleCalendarSettings({
          accessToken: tokens.access_token!,
          refreshToken: tokens.refresh_token!,
          expiryDate: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          scope: tokens.scope || null,
          tokenType: tokens.token_type || null,
          isActive: 1,
        });
      }

      // Redirect to success page in frontend
      res.redirect('/?google_calendar=connected');
    } catch (error) {
      console.error('Error handling OAuth callback:', error);
      res.redirect('/?google_calendar=error');
    }
  });

  // Check if Google Calendar is connected
  app.get("/api/google-calendar/status", async (req, res) => {
    try {
      const settings = await storage.getGoogleCalendarSettings();
      res.json({ 
        connected: !!settings && settings.isActive === 1,
        hasTokens: !!settings
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to check Google Calendar status" });
    }
  });

  // Disconnect Google Calendar
  app.post("/api/google-calendar/disconnect", async (req, res) => {
    try {
      await storage.disconnectGoogleCalendar();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to disconnect Google Calendar" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
