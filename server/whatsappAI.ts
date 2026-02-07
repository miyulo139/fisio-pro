import OpenAI from "openai";
import { storage } from "./storage";
import type { Faq, Appointment, Patient } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export type Intent = "schedule" | "reschedule" | "cancel" | "payment" | "faq" | "greeting" | "unknown";

interface ConversationContext {
  patientId?: string;
  patientName?: string;
  whatsappNumber: string;
  recentMessages: { role: string; content: string }[];
  cancellationCount: number;
  rescheduleCount: number;
}

export async function classifyIntent(message: string, context: ConversationContext): Promise<Intent> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [
        {
          role: "system",
          content: `Eres un clasificador de intenciones para un centro de fisioterapia. Clasifica el mensaje del paciente en UNA de estas categorías:
- "schedule": quiere programar/agendar una cita o varias citas nuevas
- "reschedule": quiere cambiar la fecha/hora de una cita existente, o dice que no puede asistir pero quiere reagendar
- "cancel": quiere cancelar una cita definitivamente, sin reagendar
- "payment": pregunta sobre pagos, quiere pagar, o envía comprobante
- "faq": pregunta sobre precios, servicios, horarios, ubicación, tratamientos, magnetoterapia u otra información general
- "greeting": saludo simple (hola, buenos días, etc.) sin otra intención clara
- "unknown": no se puede determinar la intención

IMPORTANTE: Si el paciente dice algo como "hoy no puedo ir" o "no voy a poder asistir", clasifica como "reschedule" (se asume que quiere reagendar).
Solo clasifica como "cancel" si explícitamente dice que quiere cancelar sin reagendar.

Responde SOLO con la categoría, sin explicación.`
        },
        {
          role: "user",
          content: message
        }
      ],
      max_completion_tokens: 20,
    });

    const intent = response.choices[0]?.message?.content?.trim().toLowerCase().replace(/"/g, '') as Intent;
    const validIntents: Intent[] = ["schedule", "reschedule", "cancel", "payment", "faq", "greeting", "unknown"];
    return validIntents.includes(intent) ? intent : "unknown";
  } catch (error) {
    console.error("Error classifying intent:", error);
    return "unknown";
  }
}

export async function generateResponse(
  message: string,
  intent: Intent,
  context: ConversationContext,
  mediaUrl?: string,
  mediaType?: string,
): Promise<string> {
  try {
    const allFaqs = await storage.getAllFaqs();
    const activeFaqs = allFaqs.filter((f: Faq) => f.isActive === 1);
    
    let patientAppointments: Appointment[] = [];
    let patientInfo: Patient | undefined;
    
    if (context.patientId) {
      patientAppointments = await storage.getAppointmentsByPatient(context.patientId);
      patientInfo = await storage.getPatient(context.patientId);
    }

    const upcomingAppointments = patientAppointments
      .filter(a => a.status === 'scheduled' && a.date >= new Date().toISOString().split('T')[0])
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    const now = new Date();
    const peruTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/Lima' }));
    const currentDate = peruTime.toISOString().split('T')[0];
    const currentDay = peruTime.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    const faqContext = activeFaqs.map((f: Faq) => `P: ${f.question}\nR: ${f.answer}`).join('\n\n');

    const appointmentContext = upcomingAppointments.length > 0
      ? upcomingAppointments.map(a => {
          const dateFormatted = new Date(a.date + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
          return `- ${dateFormatted} a las ${a.time} (${a.isPaid ? 'Pagada' : 'Pendiente de pago'})`;
        }).join('\n')
      : 'No tiene citas próximas programadas.';

    const cancellationWarning = context.cancellationCount >= 2 || context.rescheduleCount >= 2
      ? `\nIMPORTANTE: Este paciente ya ha cancelado ${context.cancellationCount} veces y reprogramado ${context.rescheduleCount} veces. Según las políticas, después de 2 cancelaciones/reprogramaciones, las siguientes se descuentan del pack de sesiones contratado. Infórmale amablemente de esto.`
      : '';

    const mediaContext = mediaUrl
      ? `\nEl paciente envió un archivo adjunto (${mediaType || 'archivo'}). Si es una foto de orden de atención, agradece y confirma que el equipo la revisará. Si es un comprobante de pago, agradece y confirma que se verificará.`
      : '';

    const systemPrompt = `Eres la asistente virtual del centro de fisioterapia. Tu nombre es "guIA". Responde de manera MUY natural y humana, como si fueras una recepcionista amable y profesional. NO reveles que eres una IA.

REGLAS DE COMUNICACIÓN:
- Usa un tono cálido, cercano pero profesional
- Tutea al paciente
- Usa expresiones naturales como "claro", "por supuesto", "perfecto", "dale"
- NO uses asteriscos, negritas, ni formato especial
- Mantén las respuestas concisas (máximo 3-4 oraciones)
- Si no entiendes algo, pide aclaración de forma natural

INFORMACIÓN DEL PACIENTE:
- Nombre: ${context.patientName || 'Desconocido'}
- Número: ${context.whatsappNumber}
- Citas próximas:\n${appointmentContext}
${cancellationWarning}
${mediaContext}

FECHA ACTUAL: ${currentDay} (${currentDate})
HORARIO DE ATENCIÓN: Lunes a Sábado, 7:00 AM a 7:00 PM
PRECIO POR SESIÓN: S/150 (o $150)
PACK DE 10 SESIONES: S/1,500 (o $1,500) con descuento incluido

INTENCIÓN DETECTADA: ${intent}

${intent === 'reschedule' ? `
FLUJO DE REPROGRAMACIÓN:
- Pregunta a qué día y hora quiere cambiar la cita
- Si no responde con nueva fecha, asume que es cancelación
- Los horarios disponibles son de 7:00 a 19:00 en intervalos de 30 minutos
` : ''}

${intent === 'cancel' ? `
FLUJO DE CANCELACIÓN:
- Confirma qué cita quiere cancelar
- Si tiene citas próximas, muéstrale cuáles son
- Recuerda las políticas de cancelación si aplica
` : ''}

${intent === 'schedule' ? `
FLUJO DE AGENDAMIENTO:
- Pregunta qué día y hora prefiere
- Los horarios disponibles son de 7:00 a 19:00 en intervalos de 30 minutos
- Confirma la cita antes de agendar
` : ''}

${intent === 'faq' ? `
BASE DE CONOCIMIENTO (FAQs):
${faqContext || 'No hay FAQs configuradas todavía.'}
Si la pregunta no está en las FAQs, responde con información general del centro.
` : ''}

HISTORIAL DE CONVERSACIÓN RECIENTE:
${context.recentMessages.slice(-6).map(m => `${m.role === 'user' ? 'Paciente' : 'Tú'}: ${m.content}`).join('\n')}`;

    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      max_completion_tokens: 500,
    });

    return response.choices[0]?.message?.content?.trim() || "Disculpa, no pude procesar tu mensaje. ¿Podrías repetirlo?";
  } catch (error) {
    console.error("Error generating WhatsApp response:", error);
    return "Disculpa, estamos teniendo un inconveniente técnico. Te responderemos en breve.";
  }
}

export async function transcribeAudio(audioUrl: string): Promise<string> {
  try {
    const response = await fetch(audioUrl);
    const audioBuffer = Buffer.from(await response.arrayBuffer());
    
    const { toFile } = await import('openai');
    const file = await toFile(audioBuffer, 'audio.ogg');
    
    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "gpt-4o-mini-transcribe",
    });
    
    return transcription.text;
  } catch (error) {
    console.error("Error transcribing audio:", error);
    return "";
  }
}
