import { Users, DollarSign, Calendar, TrendingUp } from 'lucide-react';
import StatCard from '@/components/StatCard';
import RevenueChart from '@/components/RevenueChart';
import OccupancyChart from '@/components/OccupancyChart';
import PatientFeedbackChart from '@/components/PatientFeedbackChart';
import AppointmentCard from '@/components/AppointmentCard';
import AddPatientDialog from '@/components/AddPatientDialog';
import AddAppointmentDialog from '@/components/AddAppointmentDialog';

export default function Dashboard() {
  const revenueData = [
    { date: '1 Oct', revenue: 300 },
    { date: '2 Oct', revenue: 450 },
    { date: '3 Oct', revenue: 600 },
    { date: '4 Oct', revenue: 450 },
    { date: '5 Oct', revenue: 750 },
    { date: '8 Oct', revenue: 600 },
    { date: '9 Oct', revenue: 450 },
    { date: '10 Oct', revenue: 900 },
    { date: '11 Oct', revenue: 750 },
    { date: '12 Oct', revenue: 600 },
  ];

  const occupancyData = [
    { day: 'Lun 7', sessions: 5 },
    { day: 'Mar 8', sessions: 4 },
    { day: 'Mié 9', sessions: 3 },
    { day: 'Jue 10', sessions: 6 },
    { day: 'Vie 11', sessions: 5 },
    { day: 'Sáb 12', sessions: 4 },
    { day: 'Dom 13', sessions: 0 },
  ];

  const feedbackData = [
    { category: 'Atención', score: 4.8, responses: 32 },
    { category: 'Instalaciones', score: 4.5, responses: 30 },
    { category: 'Resultados', score: 4.7, responses: 35 },
    { category: 'Puntualidad', score: 4.9, responses: 33 },
    { category: 'Comunicación', score: 4.6, responses: 31 },
  ];

  const recentAppointments = [
    { id: '1', patientName: 'Diego Herrera', date: '11 Oct 2025', time: '09:30', status: 'completed' as const, price: 150 },
    { id: '2', patientName: 'Laura Fernández', date: '11 Oct 2025', time: '14:00', status: 'completed' as const, price: 150 },
    { id: '3', patientName: 'Ana Martínez', date: '11 Oct 2025', time: '16:00', status: 'completed' as const, price: 150 },
    { id: '4', patientName: 'Raúl Medina', date: '12 Oct 2025', time: '09:00', status: 'completed' as const, price: 150 },
    { id: '5', patientName: 'Gabriela Ortiz', date: '12 Oct 2025', time: '10:30', status: 'completed' as const, price: 150 },
    { id: '6', patientName: 'Carlos Rodríguez', date: '12 Oct 2025', time: '14:00', status: 'scheduled' as const, price: 150 },
  ];

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-2 text-lg">Resumen de tu práctica de fisioterapia</p>
        </div>
        <div className="flex gap-3">
          <AddAppointmentDialog 
            onAddAppointment={(appointment) => console.log('Nueva cita:', appointment)}
          />
          <AddPatientDialog 
            onAddPatient={(patient) => console.log('Nuevo paciente:', patient)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Pacientes" 
          value={38} 
          icon={Users}
          trend={{ value: "+12% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Ingresos" 
          value="$5,850" 
          icon={DollarSign}
          trend={{ value: "+8% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Sesiones" 
          value={39} 
          icon={Calendar}
          trend={{ value: "+15% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Promedio/día" 
          value={3.9} 
          icon={TrendingUp}
          trend={{ value: "+0.5 vs mes anterior", isPositive: true }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart data={revenueData} />
        <OccupancyChart data={occupancyData} />
      </div>

      <PatientFeedbackChart data={feedbackData} />

      <div>
        <h2 className="text-2xl font-semibold mb-6">Citas Recientes (Hoy y Ayer)</h2>
        <div className="space-y-3">
          {recentAppointments.map(appointment => (
            <AppointmentCard 
              key={appointment.id}
              {...appointment}
              onComplete={(id) => console.log('Completar:', id)}
              onCancel={(id) => console.log('Cancelar:', id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}