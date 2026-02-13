import { google, calendar_v3 } from 'googleapis';

// ============ REPLIT GOOGLE CALENDAR INTEGRATION ============
// This uses the Replit connector for Google Calendar authentication

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-calendar',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings?.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Google Calendar not connected');
  }
  return accessToken;
}

export async function getGoogleCalendarClient(): Promise<calendar_v3.Calendar> {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });

  return google.calendar({ version: 'v3', auth: oauth2Client });
}

export async function isCalendarConnected(): Promise<boolean> {
  try {
    const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
    const xReplitToken = process.env.REPL_IDENTITY 
      ? 'repl ' + process.env.REPL_IDENTITY 
      : process.env.WEB_REPL_RENEWAL 
      ? 'depl ' + process.env.WEB_REPL_RENEWAL 
      : null;

    if (!xReplitToken || !hostname) {
      return false;
    }

    const response = await fetch(
      'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-calendar',
      {
        headers: {
          'Accept': 'application/json',
          'X_REPLIT_TOKEN': xReplitToken
        }
      }
    );
    
    const data = await response.json();
    const connection = data.items?.[0];
    
    return !!(connection?.settings?.access_token || connection?.settings?.oauth?.credentials?.access_token);
  } catch (error) {
    console.error('Error checking calendar connection:', error);
    return false;
  }
}

// ============ CALENDAR EVENT OPERATIONS ============

export interface CalendarEventData {
  summary: string;
  description?: string;
  startDateTime: string;
  endDateTime: string;
  timeZone?: string;
  attendees?: string[];
}

export async function createCalendarEvent(eventData: CalendarEventData): Promise<string | null> {
  try {
    const calendar = await getGoogleCalendarClient();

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
          { method: 'email' as const, minutes: 24 * 60 },
          { method: 'popup' as const, minutes: 30 },
        ],
      },
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
    });

    return response.data.id || null;
  } catch (error) {
    console.error('Error creating calendar event:', error);
    return null;
  }
}

export async function updateCalendarEvent(
  eventId: string,
  eventData: Partial<CalendarEventData>
): Promise<string | null> {
  try {
    const calendar = await getGoogleCalendarClient();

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

    return response.data.id || eventId;
  } catch (error) {
    console.error('Error updating calendar event:', error);
    return null;
  }
}

export async function deleteCalendarEvent(eventId: string): Promise<boolean> {
  try {
    const calendar = await getGoogleCalendarClient();

    await calendar.events.delete({
      calendarId: 'primary',
      eventId: eventId,
    });

    return true;
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    return false;
  }
}

export async function listUpcomingEvents(maxResults: number = 50): Promise<calendar_v3.Schema$Event[]> {
  try {
    const calendar = await getGoogleCalendarClient();

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: new Date().toISOString(),
      maxResults,
      singleEvents: true,
      orderBy: 'startTime',
    });

    return response.data.items || [];
  } catch (error) {
    console.error('Error listing calendar events:', error);
    return [];
  }
}

export async function listEventsInRange(
  startDate: Date,
  endDate: Date,
  maxResults: number = 100
): Promise<calendar_v3.Schema$Event[]> {
  try {
    const calendar = await getGoogleCalendarClient();

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: startDate.toISOString(),
      timeMax: endDate.toISOString(),
      maxResults,
      singleEvents: true,
      orderBy: 'startTime',
    });

    return response.data.items || [];
  } catch (error) {
    console.error('Error listing calendar events in range:', error);
    return [];
  }
}

// ============ SYNC FUNCTIONS ============

export async function syncAppointmentToCalendar(
  appointment: {
    id: string;
    patientName: string;
    date: string;
    time: string;
    duration: number;
    status: string;
    googleCalendarEventId?: string | null;
    therapistName?: string;
  }
): Promise<string | null> {
  try {
    const connected = await isCalendarConnected();
    if (!connected) {
      console.log('Google Calendar not connected, skipping sync');
      return null;
    }

    const [hours, minutes] = appointment.time.split(':').map(Number);
    
    const endHours = hours + Math.floor((minutes + appointment.duration) / 60);
    const endMinutes = (minutes + appointment.duration) % 60;

    const startDateTime = `${appointment.date}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00-05:00`;
    const endDateTime = `${appointment.date}T${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}:00-05:00`;

    const therapistInfo = appointment.therapistName ? ` (${appointment.therapistName})` : '';
    const eventData: CalendarEventData = {
      summary: `Fisioterapia - ${appointment.patientName}${therapistInfo}`,
      description: `Cita de fisioterapia con ${appointment.patientName}${appointment.therapistName ? `\nFisioterapeuta: ${appointment.therapistName}` : ''}\nEstado: ${appointment.status}`,
      startDateTime: startDateTime,
      endDateTime: endDateTime,
    };

    if (appointment.googleCalendarEventId) {
      return await updateCalendarEvent(appointment.googleCalendarEventId, eventData);
    } else {
      return await createCalendarEvent(eventData);
    }
  } catch (error) {
    console.error('Error syncing appointment to Google Calendar:', error);
    return null;
  }
}

export async function deleteAppointmentFromCalendar(
  googleCalendarEventId: string
): Promise<boolean> {
  try {
    const connected = await isCalendarConnected();
    if (!connected) {
      return false;
    }

    return await deleteCalendarEvent(googleCalendarEventId);
  } catch (error) {
    console.error('Error deleting appointment from Google Calendar:', error);
    return false;
  }
}

// ============ BIDIRECTIONAL SYNC FUNCTIONS ============

export interface CalendarSyncResult {
  synced: boolean;
  deletedFromLocal: string[];
  errors: string[];
  lastSyncTime: string;
}

export async function getAllCalendarEventIds(): Promise<Set<string>> {
  try {
    const connected = await isCalendarConnected();
    if (!connected) {
      return new Set();
    }

    const calendar = await getGoogleCalendarClient();
    
    const now = new Date();
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
    const threeMonthsAhead = new Date(now.getFullYear(), now.getMonth() + 3, 0);

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: threeMonthsAgo.toISOString(),
      timeMax: threeMonthsAhead.toISOString(),
      maxResults: 2500,
      singleEvents: true,
      orderBy: 'startTime',
    });

    const eventIds = new Set<string>();
    (response.data.items || []).forEach(event => {
      if (event.id) {
        eventIds.add(event.id);
      }
    });

    return eventIds;
  } catch (error) {
    console.error('Error getting calendar event IDs:', error);
    return new Set();
  }
}

export async function checkEventExists(eventId: string): Promise<boolean> {
  try {
    const calendar = await getGoogleCalendarClient();
    
    await calendar.events.get({
      calendarId: 'primary',
      eventId: eventId,
    });
    
    return true;
  } catch (error: any) {
    if (error?.code === 404 || error?.status === 404) {
      return false;
    }
    console.error('Error checking event existence:', error);
    return true;
  }
}

// ============ WEBHOOK FUNCTIONS ============

export interface WatchResponse {
  id: string;
  resourceId: string;
  resourceUri: string;
  expiration: string;
}

let currentWatch: WatchResponse | null = null;

export function getCurrentWatch(): WatchResponse | null {
  return currentWatch;
}

export function setCurrentWatch(watch: WatchResponse | null): void {
  currentWatch = watch;
}

export async function setupCalendarWatch(webhookUrl: string): Promise<WatchResponse | null> {
  try {
    const connected = await isCalendarConnected();
    if (!connected) {
      console.log('Google Calendar not connected, cannot setup watch');
      return null;
    }

    const calendar = await getGoogleCalendarClient();
    
    // Generate unique channel ID
    const channelId = `guia-calendar-${Date.now()}`;
    
    const response = await calendar.events.watch({
      calendarId: 'primary',
      requestBody: {
        id: channelId,
        type: 'web_hook',
        address: webhookUrl,
        params: {
          ttl: '604800', // 7 days in seconds
        },
      },
    });

    if (response.data.id && response.data.resourceId) {
      currentWatch = {
        id: response.data.id,
        resourceId: response.data.resourceId,
        resourceUri: response.data.resourceUri || '',
        expiration: response.data.expiration || '',
      };
      
      console.log(`Calendar watch created: ${channelId}, expires: ${new Date(parseInt(currentWatch.expiration)).toISOString()}`);
      return currentWatch;
    }
    
    return null;
  } catch (error: any) {
    console.error('Error setting up calendar watch:', error?.message || error);
    return null;
  }
}

export async function stopCalendarWatch(): Promise<boolean> {
  try {
    if (!currentWatch) {
      return true;
    }

    const calendar = await getGoogleCalendarClient();
    
    await calendar.channels.stop({
      requestBody: {
        id: currentWatch.id,
        resourceId: currentWatch.resourceId,
      },
    });

    console.log(`Calendar watch stopped: ${currentWatch.id}`);
    currentWatch = null;
    return true;
  } catch (error: any) {
    console.error('Error stopping calendar watch:', error?.message || error);
    return false;
  }
}

export async function renewCalendarWatch(webhookUrl: string): Promise<WatchResponse | null> {
  await stopCalendarWatch();
  return await setupCalendarWatch(webhookUrl);
}
