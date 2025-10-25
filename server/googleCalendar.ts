import { google } from 'googleapis';
import type { OAuth2Client } from 'google-auth-library';

// Google Calendar OAuth configuration
// These will be set from environment variables
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/auth/google/callback';

// OAuth scopes needed
const SCOPES = ['https://www.googleapis.com/auth/calendar'];

// Create OAuth2 client
export function getOAuth2Client(): OAuth2Client {
  return new google.auth.OAuth2(
    CLIENT_ID,
    CLIENT_SECRET,
    REDIRECT_URI
  );
}

// Generate authorization URL
export function getAuthUrl(): string {
  const oauth2Client = getOAuth2Client();
  
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent', // Forces refresh token on every auth
  });
}

// Exchange authorization code for tokens
export async function getTokensFromCode(code: string) {
  const oauth2Client = getOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

// Set credentials for the OAuth client
export function setClientCredentials(oauth2Client: OAuth2Client, tokens: any) {
  oauth2Client.setCredentials(tokens);
  return oauth2Client;
}

// Create a calendar event
export interface CalendarEventData {
  summary: string;
  description?: string;
  startDateTime: string; // ISO format
  endDateTime: string;   // ISO format
  timeZone?: string;
  attendees?: string[];  // Array of email addresses
}

export async function createCalendarEvent(
  oauth2Client: OAuth2Client,
  eventData: CalendarEventData
) {
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  const event = {
    summary: eventData.summary,
    description: eventData.description || '',
    start: {
      dateTime: eventData.startDateTime,
      timeZone: eventData.timeZone || 'America/Mexico_City',
    },
    end: {
      dateTime: eventData.endDateTime,
      timeZone: eventData.timeZone || 'America/Mexico_City',
    },
    attendees: eventData.attendees?.map(email => ({ email })) || [],
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 24 * 60 }, // 1 day before
        { method: 'popup', minutes: 30 },      // 30 minutes before
      ],
    },
  };

  const response = await calendar.events.insert({
    calendarId: 'primary',
    requestBody: event,
  });

  return response.data;
}

// Update a calendar event
export async function updateCalendarEvent(
  oauth2Client: OAuth2Client,
  eventId: string,
  eventData: Partial<CalendarEventData>
) {
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  const event: any = {};
  
  if (eventData.summary) event.summary = eventData.summary;
  if (eventData.description !== undefined) event.description = eventData.description;
  if (eventData.startDateTime) {
    event.start = {
      dateTime: eventData.startDateTime,
      timeZone: eventData.timeZone || 'America/Mexico_City',
    };
  }
  if (eventData.endDateTime) {
    event.end = {
      dateTime: eventData.endDateTime,
      timeZone: eventData.timeZone || 'America/Mexico_City',
    };
  }

  const response = await calendar.events.patch({
    calendarId: 'primary',
    eventId: eventId,
    requestBody: event,
  });

  return response.data;
}

// Delete a calendar event
export async function deleteCalendarEvent(
  oauth2Client: OAuth2Client,
  eventId: string
) {
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  await calendar.events.delete({
    calendarId: 'primary',
    eventId: eventId,
  });
}

// List upcoming events (for testing)
export async function listUpcomingEvents(
  oauth2Client: OAuth2Client,
  maxResults: number = 10
) {
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  const response = await calendar.events.list({
    calendarId: 'primary',
    timeMin: new Date().toISOString(),
    maxResults,
    singleEvents: true,
    orderBy: 'startTime',
  });

  return response.data.items || [];
}

// ============ HELPER FUNCTIONS WITH STORAGE INTEGRATION ============

/**
 * Get authenticated OAuth2 client from stored credentials
 */
export async function getAuthenticatedClient(storage: any): Promise<OAuth2Client | null> {
  const settings = await storage.getGoogleCalendarSettings();
  
  if (!settings || settings.isActive !== 1) {
    return null;
  }

  const oauth2Client = getOAuth2Client();
  
  oauth2Client.setCredentials({
    access_token: settings.accessToken,
    refresh_token: settings.refreshToken,
    expiry_date: settings.expiryDate ? new Date(settings.expiryDate).getTime() : undefined,
    scope: settings.scope || undefined,
    token_type: settings.tokenType || undefined,
  });

  // Handle token refresh automatically
  oauth2Client.on('tokens', async (tokens) => {
    if (tokens.refresh_token) {
      // Update stored refresh token
      await storage.updateGoogleCalendarSettings({
        accessToken: tokens.access_token!,
        refreshToken: tokens.refresh_token,
        expiryDate: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
      });
    } else if (tokens.access_token) {
      // Just update access token
      await storage.updateGoogleCalendarSettings({
        accessToken: tokens.access_token,
        expiryDate: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
      });
    }
  });

  return oauth2Client;
}

/**
 * Sync appointment to Google Calendar (create or update)
 */
export async function syncAppointmentToCalendar(
  storage: any,
  appointment: {
    id: string;
    patientName: string;
    date: string;
    time: string;
    duration: number;
    status: string;
    googleCalendarEventId?: string | null;
  }
): Promise<string | null> {
  try {
    const client = await getAuthenticatedClient(storage);
    if (!client) {
      console.log('Google Calendar not connected, skipping sync');
      return null;
    }

    // Parse date and time
    const [hours, minutes] = appointment.time.split(':').map(Number);
    const startDate = new Date(appointment.date);
    startDate.setHours(hours, minutes, 0, 0);
    
    const endDate = new Date(startDate);
    endDate.setMinutes(endDate.getMinutes() + appointment.duration);

    const eventData: CalendarEventData = {
      summary: `Sesión de Fisioterapia - ${appointment.patientName}`,
      description: `Cita de fisioterapia con ${appointment.patientName}\nEstado: ${appointment.status}`,
      startDateTime: startDate.toISOString(),
      endDateTime: endDate.toISOString(),
      timeZone: 'America/Mexico_City',
    };

    // If event already exists, update it
    if (appointment.googleCalendarEventId) {
      const updatedEvent = await updateCalendarEvent(
        client,
        appointment.googleCalendarEventId,
        eventData
      );
      return updatedEvent.id || appointment.googleCalendarEventId;
    } else {
      // Create new event
      const createdEvent = await createCalendarEvent(client, eventData);
      return createdEvent.id || null;
    }
  } catch (error) {
    console.error('Error syncing appointment to Google Calendar:', error);
    return null;
  }
}

/**
 * Delete appointment from Google Calendar
 */
export async function deleteAppointmentFromCalendar(
  storage: any,
  googleCalendarEventId: string
): Promise<boolean> {
  try {
    const client = await getAuthenticatedClient(storage);
    if (!client) {
      return false;
    }

    await deleteCalendarEvent(client, googleCalendarEventId);
    return true;
  } catch (error) {
    console.error('Error deleting appointment from Google Calendar:', error);
    return false;
  }
}
