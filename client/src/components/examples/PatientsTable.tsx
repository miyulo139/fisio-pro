import PatientsTable from '../PatientsTable';

export default function PatientsTableExample() {
  const patients = [
    { id: '1', name: 'Ana Martínez', phone: '+34 634 567 890', email: 'ana.martinez@email.com', lastVisit: '12 Oct 2025', totalSessions: 15 },
    { id: '2', name: 'Carlos Rodríguez', phone: '+34 623 456 789', email: 'carlos.rodriguez@email.com', lastVisit: '10 Oct 2025', totalSessions: 8 },
    { id: '3', name: 'María González', phone: '+34 612 345 678', email: 'maria.gonzalez@email.com', lastVisit: '11 Oct 2025', totalSessions: 12 },
  ];

  return (
    <div className="p-6">
      <PatientsTable 
        patients={patients}
        onViewDetails={(id) => console.log('Ver detalles:', id)}
      />
    </div>
  );
}