import { Users, DollarSign, Calendar, TrendingUp } from 'lucide-react';
import StatCard from '@/components/StatCard';
import RevenueChart from '@/components/RevenueChart';
import OccupancyChart from '@/components/OccupancyChart';
import AppointmentCard from '@/components/AppointmentCard';
import AddPatientDialog from '@/components/AddPatientDialog';
import AddAppointmentDialog from '@/components/AddAppointmentDialog';

export default function Dashboard() {
  const revenueData = [
    { date: '1 Oct', revenue: 450 },
    { date: '5 Oct', revenue: 600 },
    { date: '10 Oct', revenue: 800 },
    { date: '15 Oct', revenue: 550 },
    { date: '20 Oct', revenue: 900 },
    { date: '25 Oct', revenue: 750 },
    { date: '30 Oct', revenue: 650 },
  ];

  const occupancyData = [
    { day: 'Lun', sessions: 5 },
    { day: 'Mar', sessions: 8 },
    { day: 'Mié', sessions: 6 },
    { day: 'Jue', sessions: 9 },
    { day: 'Vie', sessions: 7 },
    { day: 'Sáb', sessions: 4 },
    { day: 'Dom', sessions: 0 },
  ];

  const recentAppointments = [
    { id: '1', patientName: 'María González', date: '15 Oct 2025', time: '10:00', status: 'scheduled' as const, price: 150 },
    { id: '2', patientName: 'Carlos Rodríguez', date: '14 Oct 2025', time: '11:30', status: 'completed' as const, price: 150 },
    { id: '3', patientName: 'Ana Martínez', date: '13 Oct 2025', time: '15:00', status: 'scheduled' as const, price: 150 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Resumen de tu práctica de fisioterapia</p>
        </div>
        <div className="flex gap-2">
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
          value={45} 
          icon={Users}
          trend={{ value: "+12% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Ingresos" 
          value="$18,500" 
          icon={DollarSign}
          trend={{ value: "+8% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Sesiones" 
          value={132} 
          icon={Calendar}
          trend={{ value: "+15% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Promedio/día" 
          value={6.6} 
          icon={TrendingUp}
          trend={{ value: "+0.8 vs mes anterior", isPositive: true }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart data={revenueData} />
        <OccupancyChart data={occupancyData} />
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Citas Recientes</h2>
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