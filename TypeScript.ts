const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SCOPES = [
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/calendar.events',
].join(' ');

let accessToken: string | null = null;
let tokenClient: any = null;

export function requestGoogleToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!(window as any).google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services script is not loaded yet.'));
      return;
    }
    if (!CLIENT_ID) {
      reject(new Error('Missing VITE_GOOGLE_CLIENT_ID in .env'));
      return;
    }

    tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: (response: any) => {
        if (response.error) {
          reject(response);
        } else {
          accessToken = response.access_token;
          resolve(response.access_token);
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: accessToken ? '' : 'consent' });
  });
}

export interface RehearsalSyncPayload {
  taskTitle: string;
  taskNotes?: string;
  taskDueDate?: string;       // YYYY-MM-DD (Google Tasks uses date-only due dates)
  eventName: string;          // e.g., "Annual Day Choir Rehearsal"
  eventDate: string;          // YYYY-MM-DD
  eventStartTime?: string;    // HH:mm (optional; creates an all-day event if omitted)
  eventEndTime?: string;      // HH:mm
  tag?: string;               // Assembly | Choir | Annual Day | Admin
}

export async function syncTaskAndEvent(payload: RehearsalSyncPayload) {
  if (!accessToken) {
    await requestGoogleToken();
  }

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // 1. Create Google Task (what needs to be done)
  const taskBody: Record<string, any> = {
    title: payload.tag ? `[${payload.tag}] ${payload.taskTitle}` : payload.taskTitle,
    notes: payload.taskNotes || `Prep for event: ${payload.eventName}`,
  };
  if (payload.taskDueDate) {
    taskBody.due = `${payload.taskDueDate}T00:00:00.000Z`;
  }

  const taskRes = await fetch(
    'https://tasks.googleapis.com/tasks/v1/lists/@default/tasks',
    { method: 'POST', headers, body: JSON.stringify(taskBody) }
  );
  if (!taskRes.ok) throw new Error(`Google Tasks API error: ${await taskRes.text()}`);

  // 2. Create Google Calendar Event (the event you are training students for)
  const isTimed = Boolean(payload.eventStartTime && payload.eventEndTime);
  const eventBody = {
    summary: payload.tag ? `[${payload.tag}] ${payload.eventName}` : payload.eventName,
    description: `Linked Prep Task: ${payload.taskTitle}\n${payload.taskNotes || ''}`,
    start: isTimed
      ? { dateTime: `${payload.eventDate}T${payload.eventStartTime}:00+05:30` }
      : { date: payload.eventDate },
    end: isTimed
      ? { dateTime: `${payload.eventDate}T${payload.eventEndTime}:00+05:30` }
      : { date: payload.eventDate },
  };

  const calRes = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    { method: 'POST', headers, body: JSON.stringify(eventBody) }
  );
  if (!calRes.ok) throw new Error(`Google Calendar API error: ${await calRes.text()}`);

  return {
    task: await taskRes.json(),
    event: await calRes.json(),
  };
}