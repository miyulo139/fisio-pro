import { useState } from 'react';
import AppointmentCard from '@/components/AppointmentCard';
import AddAppointmentDialog from '@/components/AddAppointmentDialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Citas() {
  const [activeTab, setActiveTab] = useState('all');

  const appointments = [
    { id: '1', patientName: 'María González', date: '15 Oct 2025', time: '10:00', status: 'scheduled' as const, price: 150 },
    { id: '2', patientName: 'Carlos Rodríguez', date: '14 Oct 2025', time: '11:30', status: 'completed' as const, price: 150 },
    { id: '3', patientName: 'Ana Martínez', date: '13 Oct 2025', time: '15:00', status: 'scheduled' as const, price: 150 },
    { id: '4', patientName: 'Juan López', date: '12 Oct 2025', time: '09:00', status: 'completed' as const, price: 150 },
    { id: '5', patientName: 'Laura Fernández', date: '11 Oct 2025', time: '16:00', status: 'cancelled' as const, price: 150 },
    { id: '6', patientName: 'Pedro Sánchez', date: '16 Oct 2025', time: '14:00', status: 'scheduled' as const, price: 150 },
  ];

  const filteredAppointments = appointments.filter(apt => {
    if (activeTab === 'all') return true;
    return apt.status === activeTab;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Citas</h1>
          <p className="text-muted-foreground mt-1">Gestiona tus citas programadas</p>
        </div>
        <AddAppointmentDialog 
          onAddAppointment={(appointment) => console.log('Nueva cita:', appointment)}
        />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all">Todas</TabsTrigger>
          <TabsTrigger value="scheduled" data-testid="tab-scheduled">Programadas</TabsTrigger>
          <TabsTrigger value="completed" data-testid="tab-completed">Completadas</TabsTrigger>
          <TabsTrigger value="cancelled" data-testid="tab-cancelled">Canceladas</TabsTrigger>
        </TabsList>
        
        <TabsContent value={activeTab} className="mt-6">
          <div className="space-y-3">
            {filteredAppointments.map(appointment => (
              <AppointmentCard 
                key={appointment.id}
                {...appointment}
                onComplete={(id) => console.log('Completar:', id)}
                onCancel={(id) => console.log('Cancelar:', id)}
              />
            ))}
          </div>
          
          {filteredAppointments.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No hay citas en esta categoría</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}