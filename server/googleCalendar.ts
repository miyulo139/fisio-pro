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
