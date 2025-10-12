import { useState } from 'react';
import PatientCard from '@/components/PatientCard';
import AddPatientDialog from '@/components/AddPatientDialog';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

export default function Pacientes() {
  const [searchTerm, setSearchTerm] = useState('');

  const patients = [
    { id: '1', name: 'María González', phone: '+34 612 345 678', email: 'maria.gonzalez@email.com', lastVisit: '15 Oct 2025', totalSessions: 12 },
    { id: '2', name: 'Carlos Rodríguez', phone: '+34 623 456 789', email: 'carlos.rodriguez@email.com', lastVisit: '10 Oct 2025', totalSessions: 8 },
    { id: '3', name: 'Ana Martínez', phone: '+34 634 567 890', email: 'ana.martinez@email.com', lastVisit: '12 Oct 2025', totalSessions: 15 },
    { id: '4', name: 'Juan López', phone: '+34 645 678 901', email: 'juan.lopez@email.com', lastVisit: '08 Oct 2025', totalSessions: 6 },
    { id: '5', name: 'Laura Fernández', phone: '+34 656 789 012', email: 'laura.fernandez@email.com', lastVisit: '14 Oct 2025', totalSessions: 10 },
    { id: '6', name: 'Pedro Sánchez', phone: '+34 667 890 123', email: 'pedro.sanchez@email.com', lastVisit: '11 Oct 2025', totalSessions: 7 },
  ];

  const filteredPatients = patients.filter(patient =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Pacientes</h1>
          <p className="text-muted-foreground mt-1">Gestiona tus pacientes</p>
        </div>
        <AddPatientDialog 
          onAddPatient={(patient) => console.log('Nuevo paciente:', patient)}
        />
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscar pacientes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
          data-testid="input-search-patients"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPatients.map(patient => (
          <PatientCard 
            key={patient.id}
            {...patient}
            onViewDetails={(id) => console.log('Ver detalles:', id)}
          />
        ))}
      </div>

      {filteredPatients.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No se encontraron pacientes</p>
        </div>
      )}
    </div>
  );
}