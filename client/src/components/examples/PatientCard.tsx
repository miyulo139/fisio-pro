import PatientCard from '../PatientCard';

export default function PatientCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
      <PatientCard 
        id="1"
        name="María González"
        phone="+34 612 345 678"
        email="maria.gonzalez@email.com"
        lastVisit="15 Oct 2025"
        totalSessions={12}
        onViewDetails={(id) => console.log('Ver detalles del paciente:', id)}
      />
      <PatientCard 
        id="2"
        name="Carlos Rodríguez"
        phone="+34 623 456 789"
        email="carlos.rodriguez@email.com"
        lastVisit="10 Oct 2025"
        totalSessions={8}
        onViewDetails={(id) => console.log('Ver detalles del paciente:', id)}
      />
      <PatientCard 
        id="3"
        name="Ana Martínez"
        phone="+34 634 567 890"
        email="ana.martinez@email.com"
        lastVisit="12 Oct 2025"
        totalSessions={15}
        onViewDetails={(id) => console.log('Ver detalles del paciente:', id)}
      />
    </div>
  );
}