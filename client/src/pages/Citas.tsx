import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import AppointmentCard from '@/components/AppointmentCard';
import CalendarView from '@/components/CalendarView';
import AddAppointmentDialog from '@/components/AddAppointmentDialog';
import AddMultipleAppointmentsDialog from '@/components/AddMultipleAppointmentsDialog';
import GoogleCalendarConnect from '@/components/GoogleCalendarConnect';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import type { Appointment, Patient } from '@shared/schema';

interface AppointmentWithPatient extends Appointment {
  patientName?: string;
}

export default function Citas() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(2025, 9, 15));
  const { toast } = useToast();

  const { data: appointments = [], isLoading: appointmentsLoading } = useQuery<Appointment[]>({
    queryKey: ['/api/appointments'],
  });

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  const updateAppointmentMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Appointment['status'] }) => {
      return await apiRequest('PATCH', `/api/appointments/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar la cita",
        variant: "destructive",
      });
    },
  });

  // Enrich appointments with patient names
  const appointmentsWithPatients: AppointmentWithPatient[] = appointments.map(apt => {
    const patient = patients.find(p => p.id === apt.patientId);
    return {
      ...apt,
      patientName: patient?.name || 'Paciente Desconocido',
    };
  });

  // Calculate appointments by date for calendar
  const appointmentsByDate = appointmentsWithPatients.reduce((acc, apt) => {
    const date = new Date(apt.date);
    const dateStr = date.toISOString().split('T')[0];
    acc[dateStr] = (acc[dateStr] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Filter appointments for selected date
  const todayAppointments = appointmentsWithPatients.filter(apt => {
    const aptDate = new Date(apt.date);
    return aptDate.toDateString() === selectedDate.toDateString();
  }).sort((a, b) => {
    // Sort by time
    return a.time.localeCompare(b.time);
  });

  const dayAppointmentsForCalendar = todayAppointments.map(apt => ({
    id: apt.id,
    patientName: apt.patientName || 'Paciente Desconocido',
    time: apt.time,
    status: apt.status
  }));

  const scheduledCount = todayAppointments.filter(apt => apt.status === 'scheduled').length;
  const completedCount = todayAppointments.filter(apt => apt.status === 'completed').length;
  const dayRevenue = todayAppointments
    .filter(apt => apt.status === 'completed')
    .reduce((sum, apt) => {
      const price = typeof apt.price === 'string' ? parseFloat(apt.price) : apt.price;
      return sum + price;
    }, 0);

  const handleComplete = (id: string) => {
    updateAppointmentMutation.mutate({ id, status: 'completed' }, {
      onSuccess: () => {
        toast({
          title: "Cita completada",
          description: "La cita ha sido marcada como completada",
        });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "No se pudo completar la cita",
          variant: "destructive",
        });
      },
    });
  };

  const handleCancel = (id: string) => {
    updateAppointmentMutation.mutate({ id, status: 'cancelled' }, {
      onSuccess: () => {
        toast({
          title: "Cita cancelada",
          description: "La cita ha sido cancelada",
        });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "No se pudo cancelar la cita",
          variant: "destructive",
        });
      },
    });
  };

  const formatDateForCard = (date: string) => {
    const d = new Date(date);
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (appointmentsLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-muted rounded w-1/3"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Citas</h1>
          <p className="text-muted-foreground mt-2 text-lg">Gestiona tus citas y horarios</p>
        </div>
        <div className="flex gap-3">
          <AddAppointmentDialog />
          <AddMultipleAppointmentsDialog />
        </div>
      </div>

      <GoogleCalendarConnect />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CalendarView 
            selectedDate={selectedDate}
            onDateSelect={setSelectedDate}
            appointmentsByDate={appointmentsByDate}
            dayAppointments={dayAppointmentsForCalendar}
          />
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Resumen del Día</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Agendadas</span>
                  <span className="text-2xl font-bold text-primary" data-testid="count-scheduled">{scheduledCount}</span>
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Completadas</span>
                  <span className="text-2xl font-bold text-green-600" data-testid="count-completed">{completedCount}</span>
                </div>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Total</span>
                  <span className="text-2xl font-bold" data-testid="count-total">{todayAppointments.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ingresos del Día</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary" data-testid="revenue-amount">
                ${dayRevenue.toFixed(2)}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                De {completedCount} sesiones completadas
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-semibold mb-6">Citas del Día</h2>
        {todayAppointments.length > 0 ? (
          <div className="space-y-3">
            {todayAppointments.map(appointment => (
              <AppointmentCard 
                key={appointment.id}
                id={appointment.id}
                patientName={appointment.patientName || 'Paciente Desconocido'}
                date={formatDateForCard(appointment.date)}
                time={appointment.time}
                status={appointment.status}
                price={typeof appointment.price === 'string' ? parseFloat(appointment.price) : appointment.price}
                onComplete={handleComplete}
                onCancel={handleCancel}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border rounded-lg bg-card">
            <p className="text-muted-foreground text-lg">No hay citas para este día</p>
          </div>
        )}
      </div>
    </div>
  );
}