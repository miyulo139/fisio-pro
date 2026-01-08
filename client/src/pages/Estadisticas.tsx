import { Users, DollarSign, Calendar, TrendingUp } from 'lucide-react';
import StatCard from '@/components/StatCard';
import RevenueChart from '@/components/RevenueChart';
import OccupancyChart from '@/components/OccupancyChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Estadisticas() {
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

  const busyDays = [
    { day: 'Jueves, 10 Oct', sessions: 6 },
    { day: 'Viernes, 11 Oct', sessions: 5 },
    { day: 'Lunes, 7 Oct', sessions: 5 },
  ];

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Estadísticas del Mes</h1>
        <p className="text-muted-foreground mt-1">Análisis detallado de tu práctica - Octubre 2025 (hasta hoy 12 Oct)</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Pacientes Atendidos" 
          value={38} 
          icon={Users}
          trend={{ value: "+12% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Ingresos Totales" 
          value="$5,850" 
          icon={DollarSign}
          trend={{ value: "+8% vs mes anterior", isPositive: true }}
        />
        <StatCard 
          title="Total Sesiones" 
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RevenueChart data={revenueData} />
        </div>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xl font-medium">Días Más Ocupados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {busyDays.map((day, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{day.day}</p>
                    <p className="text-sm text-muted-foreground">{day.sessions} sesiones</p>
                  </div>
                  <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center">
                    <span className="font-bold text-primary">#{index + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <OccupancyChart data={occupancyData} />
    </div>
  );
}