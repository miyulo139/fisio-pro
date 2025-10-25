import { Users, DollarSign, Calendar, TrendingUp } from 'lucide-react';
import StatCard from '@/components/StatCard';
import RevenueChart from '@/components/RevenueChart';
import OccupancyChart from '@/components/OccupancyChart';
import PatientFeedbackChart from '@/components/PatientFeedbackChart';
import AppointmentCard from '@/components/AppointmentCard';
import AddPatientDialog from '@/components/AddPatientDialog';
import AddAppointmentDialog from '@/components/AddAppointmentDialog';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { Appointment } from '@shared/schema';

interface DashboardStats {
  totalPatients: number;
  totalAppointments: number;
  completedAppointments: number;
  totalRevenue: number;
  feedbackStats: { category: string; score: number; responses: number }[];
}

export default function Dashboard() {
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/stats/dashboard'],
  });

  const { data: appointments = [], isLoading: appointmentsLoading } = useQuery<Appointment[]>({
    queryKey: ['/api/appointments'],
  });

  // Mutation to add a new patient
  const addPatientMutation = useMutation({
    mutationFn: async (patient: { name: string; phone: string; email: string }) => {
      return await apiRequest('POST', '/api/patients', patient);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      toast({
        title: "Paciente agregado",
        description: "El paciente ha sido agregado exitosamente.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo agregar el paciente. Por favor intenta de nuevo.",
        variant: "destructive",
      });
    },
  });

  const handleAddPatient = (patient: { name: string; phone: string; email: string }) => {
    addPatientMutation.mutate(patient);
  };

  // Calculate revenue data for the chart (last 10 days with data)
  const revenueData = appointments
    .filter(apt => apt.status === 'completed')
    .reduce((acc, apt) => {
      const dateStr = new Date(apt.date + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
      const existing = acc.find(item => item.date === dateStr);
      if (existing) {
        existing.revenue += Number(apt.price);
      } else {
        acc.push({ date: dateStr, revenue: Number(apt.price) });
      }
      return acc;
    }, [] as { date: string; revenue: number }[])
    .slice(-10);

  // Calculate occupancy data (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date;
  });

  const occupancyData = last7Days.map(date => {
    const dateStr = date.toISOString().split('T')[0];
    const dayName = date.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' });
    const sessionsCount = appointments.filter(apt => apt.date === dateStr).length;
    return { day: dayName, sessions: sessionsCount };
  });

  // Recent appointments (today and yesterday)
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const recentAppointments = appointments
    .filter(apt => apt.date === today || apt.date === yesterdayStr)
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.time.localeCompare(a.time);
    })
    .slice(0, 6);

  const completedCount = appointments.filter(apt => apt.status === 'completed').length;
  const avgPerDay = stats?.totalPatients ? (completedCount / 30).toFixed(1) : '0';

  if (statsLoading || appointmentsLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-muted rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-2 text-lg">Resumen de tu práctica de fisioterapia</p>
        </div>
        <div className="flex gap-3">
          <AddAppointmentDialog />
          <AddPatientDialog 
            onAddPatient={handleAddPatient}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Pacientes" 
          value={stats?.totalPatients || 0} 
          icon={Users}
          trend={{ value: "+12% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Ingresos" 
          value={`$${stats?.totalRevenue.toLocaleString() || 0}`} 
          icon={DollarSign}
          trend={{ value: "+8% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Sesiones" 
          value={stats?.completedAppointments || 0} 
          icon={Calendar}
          trend={{ value: "+15% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Promedio/día" 
          value={avgPerDay} 
          icon={TrendingUp}
          trend={{ value: "+0.5 vs mes anterior", isPositive: true }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart data={revenueData} />
        <OccupancyChart data={occupancyData} />
      </div>

      <PatientFeedbackChart data={stats?.feedbackStats || []} />

      <div>
        <h2 className="text-2xl font-semibold mb-6">Citas Recientes (Hoy y Ayer)</h2>
        {recentAppointments.length > 0 ? (
          <div className="space-y-3">
            {recentAppointments.map(appointment => (
              <AppointmentCard 
                key={appointment.id}
                id={appointment.id}
                patientName="Paciente" // We'll need to join with patient data later
                date={new Date(appointment.date + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                time={appointment.time}
                status={appointment.status}
                price={Number(appointment.price)}
                onComplete={(id) => console.log('Completar:', id)}
                onCancel={(id) => console.log('Cancelar:', id)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border rounded-lg bg-card">
            <p className="text-muted-foreground text-lg">No hay citas recientes</p>
          </div>
        )}
      </div>
    </div>
  );
}