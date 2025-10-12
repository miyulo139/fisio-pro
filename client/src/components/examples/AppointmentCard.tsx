import AppointmentCard from '../AppointmentCard';

export default function AppointmentCardExample() {
  return (
    <div className="space-y-4 p-6">
      <AppointmentCard 
        id="1"
        patientName="María González"
        date="15 Oct 2025"
        time="10:00"
        status="scheduled"
        price={150}
        onComplete={(id) => console.log('Completar cita:', id)}
        onCancel={(id) => console.log('Cancelar cita:', id)}
      />
      <AppointmentCard 
        id="2"
        patientName="Carlos Rodríguez"
        date="14 Oct 2025"
        time="11:30"
        status="completed"
        price={150}
      />
      <AppointmentCard 
        id="3"
        patientName="Ana Martínez"
        date="13 Oct 2025"
        time="15:00"
        status="cancelled"
        price={150}
      />
    </div>
  );
}