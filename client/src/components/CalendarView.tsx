import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { es } from 'date-fns/locale';

interface TimeSlot {
  time: string;
  available: boolean;
  patientName?: string;
  appointmentId?: string;
}

interface CalendarViewProps {
  onDateSelect?: (date: Date) => void;
  selectedDate?: Date;
  appointmentsByDate?: Record<string, number>;
}

export default function CalendarView({ onDateSelect, selectedDate, appointmentsByDate = {} }: CalendarViewProps) {
  const [date, setDate] = useState<Date | undefined>(selectedDate || new Date());

  const handleSelect = (newDate: Date | undefined) => {
    setDate(newDate);
    if (newDate) {
      onDateSelect?.(newDate);
    }
  };

  const timeSlots: TimeSlot[] = [
    { time: '09:00', available: true },
    { time: '09:30', available: false, patientName: 'Juan López', appointmentId: '1' },
    { time: '10:00', available: false, patientName: 'María González', appointmentId: '2' },
    { time: '10:30', available: true },
    { time: '11:00', available: true },
    { time: '11:30', available: false, patientName: 'Carlos Rodríguez', appointmentId: '3' },
    { time: '12:00', available: true },
    { time: '12:30', available: true },
    { time: '14:00', available: true },
    { time: '14:30', available: true },
    { time: '15:00', available: false, patientName: 'Ana Martínez', appointmentId: '4' },
    { time: '15:30', available: true },
    { time: '16:00', available: false, patientName: 'Pedro Sánchez', appointmentId: '5' },
    { time: '16:30', available: true },
    { time: '17:00', available: true },
    { time: '17:30', available: true },
  ];

  const modifiers = {
    hasAppointments: (date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      return appointmentsByDate[dateStr] > 0;
    }
  };

  const modifiersStyles = {
    hasAppointments: {
      fontWeight: 'bold',
      textDecoration: 'underline',
      textDecorationColor: 'hsl(var(--primary))',
      textDecorationThickness: '2px',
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
          <h3 className="font-semibold mb-3">
            Horarios - {date?.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
          </h3>
          <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
            {timeSlots.map((slot) => (
              <button
                key={slot.time}
                className={`p-2 rounded-md text-sm transition-colors ${
                  slot.available
                    ? 'bg-muted hover-elevate active-elevate-2 text-foreground'
                    : 'bg-primary/10 text-primary cursor-not-allowed'
                }`}
                disabled={!slot.available}
                onClick={() => console.log('Seleccionar hora:', slot.time)}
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