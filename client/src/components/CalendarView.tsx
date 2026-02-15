import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { es } from 'date-fns/locale';

interface Appointment {
  id: string;
  patientName: string;
  time: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
}

interface TimeSlot {
  time: string;
  available: boolean;
  patientName?: string;
  appointmentId?: string;
  status?: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
}

interface CalendarViewProps {
  onDateSelect?: (date: Date) => void;
  selectedDate?: Date;
  appointmentsByDate?: Record<string, number>;
  dayAppointments?: Appointment[];
}

const workingHours = [
  '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'
];

export default function CalendarView({ 
  onDateSelect, 
  selectedDate, 
  appointmentsByDate = {},
  dayAppointments = []
}: CalendarViewProps) {
  const [date, setDate] = useState<Date | undefined>(selectedDate || new Date());

  useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  const handleSelect = (newDate: Date | undefined) => {
    setDate(newDate);
    if (newDate) {
      onDateSelect?.(newDate);
    }
  };

  const timeSlots: TimeSlot[] = workingHours.map(time => {
    // Only consider non-cancelled appointments as occupied
    const appointment = dayAppointments.find(apt => apt.time === time && apt.status !== 'cancelled' && apt.status !== 'rescheduled');
    
    if (appointment) {
      return {
        time,
        available: false,
        patientName: appointment.patientName,
        appointmentId: appointment.id,
        status: appointment.status
      };
    }
    
    return {
      time,
      available: true
    };
  });

  const isFullyBooked = timeSlots.every(slot => !slot.available);

  const modifiers = {
    hasAppointments: (date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      return appointmentsByDate[dateStr] > 0 && appointmentsByDate[dateStr] < workingHours.length;
    },
    fullyBooked: (date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      return appointmentsByDate[dateStr] === workingHours.length;
    }
  };

  const modifiersStyles = {
    hasAppointments: {
      fontWeight: 'bold',
      textDecoration: 'underline',
      textDecorationColor: 'hsl(var(--primary))',
      textDecorationThickness: '2px',
    },
    fullyBooked: {
      fontWeight: 'bold',
      backgroundColor: 'hsl(var(--destructive) / 0.15)',
      color: 'hsl(var(--destructive))',
      borderRadius: '0.375rem',
    }
  };

  const getSlotStyle = (slot: TimeSlot) => {
    if (slot.available) {
      return 'bg-muted hover-elevate active-elevate-2 text-foreground';
    }
    
    switch (slot.status) {
      case 'completed':
        return 'bg-chart-2/10 text-chart-2 cursor-not-allowed';
      case 'cancelled':
        return 'bg-destructive/10 text-destructive cursor-not-allowed';
      default:
        return 'bg-primary/10 text-primary cursor-not-allowed';
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-xl font-medium">Calendario del Mes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <Calendar
          mode="single"
          selected={date}
          onSelect={handleSelect}
          locale={es}
          modifiers={modifiers}
          modifiersStyles={modifiersStyles}
          className="rounded-md border w-full"
          data-testid="calendar-month"
        />
        
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">
              Horarios - {date?.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
            </h3>
            {isFullyBooked && (
              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
                Completamente Reservado
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
            {timeSlots.map((slot) => (
              <button
                key={slot.time}
                className={`p-2 rounded-md text-sm transition-colors ${getSlotStyle(slot)}`}
                disabled={!slot.available}
                onClick={() => slot.available && console.log('Seleccionar hora:', slot.time)}
                data-testid={`timeslot-${slot.time}`}
              >
                <div className="font-medium">{slot.time}</div>
                {!slot.available && slot.patientName && (
                  <div className="text-xs truncate mt-1">{slot.patientName}</div>
                )}
                {slot.available && (
                  <Badge variant="outline" className="mt-1 text-xs bg-chart-2/10 text-chart-2 border-chart-2/20">
                    Disponible
                  </Badge>
                )}
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}