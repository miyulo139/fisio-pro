import { useState } from 'react';
import AppointmentCard from '@/components/AppointmentCard';
import CalendarView from '@/components/CalendarView';
import AddAppointmentDialog from '@/components/AddAppointmentDialog';
import AddMultipleAppointmentsDialog from '@/components/AddMultipleAppointmentsDialog';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Citas() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(2025, 9, 15));

  const appointments = [
    { id: '1', patientName: 'María González', date: '15 Oct 2025', time: '09:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '2', patientName: 'Carlos Rodríguez', date: '15 Oct 2025', time: '09:30', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '3', patientName: 'Ana Martínez', date: '15 Oct 2025', time: '10:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '4', patientName: 'Juan López', date: '15 Oct 2025', time: '10:30', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '5', patientName: 'Laura Fernández', date: '15 Oct 2025', time: '11:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '6', patientName: 'Pedro Sánchez', date: '15 Oct 2025', time: '11:30', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '7', patientName: 'Isabel Torres', date: '15 Oct 2025', time: '12:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '8', patientName: 'Miguel Ruiz', date: '15 Oct 2025', time: '12:30', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '9', patientName: 'Carmen Díaz', date: '15 Oct 2025', time: '14:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '10', patientName: 'Roberto García', date: '15 Oct 2025', time: '14:30', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '11', patientName: 'Lucía Moreno', date: '15 Oct 2025', time: '15:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '12', patientName: 'David Jiménez', date: '15 Oct 2025', time: '15:30', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '13', patientName: 'Elena Castro', date: '15 Oct 2025', time: '16:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '14', patientName: 'Francisco Ramos', date: '15 Oct 2025', time: '16:30', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '15', patientName: 'Patricia Vega', date: '15 Oct 2025', time: '17:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '16', patientName: 'Antonio Silva', date: '15 Oct 2025', time: '17:30', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 15) },
    { id: '17', patientName: 'Alberto Rosas', date: '10 Oct 2025', time: '11:30', status: 'completed' as const, price: 150, dateObj: new Date(2025, 9, 10) },
    { id: '18', patientName: 'Sofía Mendoza', date: '16 Oct 2025', time: '14:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 16) },
    { id: '19', patientName: 'Diego Herrera', date: '11 Oct 2025', time: '15:00', status: 'completed' as const, price: 150, dateObj: new Date(2025, 9, 11) },
    { id: '20', patientName: 'Valentina Cruz', date: '16 Oct 2025', time: '10:00', status: 'scheduled' as const, price: 150, dateObj: new Date(2025, 9, 16) },
    { id: '21', patientName: 'Raúl Medina', date: '12 Oct 2025', time: '09:00', status: 'completed' as const, price: 150, dateObj: new Date(2025, 9, 12) },
    { id: '22', patientName: 'Gabriela Ortiz', date: '12 Oct 2025', time: '10:30', status: 'completed' as const, price: 150, dateObj: new Date(2025, 9, 12) },
    { id: '23', patientName: 'Andrés Vargas', date: '09 Oct 2025', time: '16:00', status: 'completed' as const, price: 150, dateObj: new Date(2025, 9, 9) },
    { id: '24', patientName: 'Beatriz Luna', date: '08 Oct 2025', time: '14:30', status: 'cancelled' as const, price: 150, dateObj: new Date(2025, 9, 8) },
  ];

  const appointmentsByDate = appointments.reduce((acc, apt) => {
    const dateStr = apt.dateObj.toISOString().split('T')[0];
    acc[dateStr] = (acc[dateStr] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const todayAppointments = appointments.filter(apt => {
    return apt.dateObj.toDateString() === selectedDate.toDateString();
  });

  const dayAppointmentsForCalendar = todayAppointments.map(apt => ({
    id: apt.id,
    patientName: apt.patientName,
    time: apt.time,
    status: apt.status
  }));

  const scheduledCount = todayAppointments.filter(apt => apt.status === 'scheduled').length;
  const completedCount = todayAppointments.filter(apt => apt.status === 'completed').length;

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Citas</h1>
          <p className="text-muted-foreground mt-2 text-lg">Gestiona tus citas y horarios</p>
        </div>
        <div className="flex gap-3">
          <AddAppointmentDialog 
            onAddAppointment={(appointment) => console.log('Nueva cita:', appointment)}
          />
          <AddMultipleAppointmentsDialog 
            onAddAppointments={(appointments) => console.log('Múltiples citas:', appointments)}
          />
        </div>
      </div>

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
                  <span className="text-2xl font-bold text-primary">{scheduledCount}</span>
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Completadas</span>
                  <span className="text-2xl font-bold text-green-600">{completedCount}</span>
                </div>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Total</span>
                  <span className="text-2xl font-bold">{todayAppointments.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ingresos del Día</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">
                ${completedCount * 150}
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
                {...appointment}
                onComplete={(id) => console.log('Completar:', id)}
                onCancel={(id) => console.log('Cancelar:', id)}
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