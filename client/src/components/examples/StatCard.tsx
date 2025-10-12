import StatCard from '../StatCard';
import { Users, DollarSign, Calendar, TrendingUp } from 'lucide-react';

export default function StatCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6">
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
  );
}