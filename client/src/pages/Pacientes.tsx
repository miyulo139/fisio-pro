import { useState, useMemo } from 'react';
import PatientsTable from '@/components/PatientsTable';
import AddPatientDialog from '@/components/AddPatientDialog';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

export default function Pacientes() {
  const [searchTerm, setSearchTerm] = useState('');

  const patients = [
    { id: '1', name: 'María González', phone: '+34 612 345 678', email: 'maria.gonzalez@email.com', lastVisit: '11 Oct 2025', totalSessions: 12 },
    { id: '2', name: 'Carlos Rodríguez', phone: '+34 623 456 789', email: 'carlos.rodriguez@email.com', lastVisit: '10 Oct 2025', totalSessions: 8 },
    { id: '3', name: 'Ana Martínez', phone: '+34 634 567 890', email: 'ana.martinez@email.com', lastVisit: '12 Oct 2025', totalSessions: 15 },
    { id: '4', name: 'Juan López', phone: '+34 645 678 901', email: 'juan.lopez@email.com', lastVisit: '08 Oct 2025', totalSessions: 6 },
    { id: '5', name: 'Laura Fernández', phone: '+34 656 789 012', email: 'laura.fernandez@email.com', lastVisit: '11 Oct 2025', totalSessions: 10 },
    { id: '6', name: 'Pedro Sánchez', phone: '+34 667 890 123', email: 'pedro.sanchez@email.com', lastVisit: '09 Oct 2025', totalSessions: 7 },
    { id: '7', name: 'Isabel Torres', phone: '+34 678 901 234', email: 'isabel.torres@email.com', lastVisit: '12 Oct 2025', totalSessions: 9 },
    { id: '8', name: 'Miguel Ruiz', phone: '+34 689 012 345', email: 'miguel.ruiz@email.com', lastVisit: '10 Oct 2025', totalSessions: 11 },
    { id: '9', name: 'Carmen Díaz', phone: '+34 690 123 456', email: 'carmen.diaz@email.com', lastVisit: '11 Oct 2025', totalSessions: 14 },
    { id: '10', name: 'Roberto García', phone: '+34 601 234 567', email: 'roberto.garcia@email.com', lastVisit: '09 Oct 2025', totalSessions: 5 },
    { id: '11', name: 'Lucía Moreno', phone: '+34 612 345 789', email: 'lucia.moreno@email.com', lastVisit: '08 Oct 2025', totalSessions: 13 },
    { id: '12', name: 'David Jiménez', phone: '+34 623 456 890', email: 'david.jimenez@email.com', lastVisit: '12 Oct 2025', totalSessions: 8 },
  ];

  const filteredAndSortedPatients = useMemo(() => {
    const filtered = patients.filter(patient =>
      patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.phone.includes(searchTerm)
    );

    return filtered.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [searchTerm]);

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Pacientes</h1>
          <p className="text-muted-foreground mt-2 text-lg">{filteredAndSortedPatients.length} pacientes registrados</p>
        </div>
        <AddPatientDialog 
          onAddPatient={(patient) => console.log('Nuevo paciente:', patient)}
        />
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscar por nombre, email o teléfono..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 h-12 text-base"
          data-testid="input-search-patients"
        />
      </div>

      {filteredAndSortedPatients.length > 0 ? (
        <PatientsTable 
          patients={filteredAndSortedPatients}
          onViewDetails={(id) => console.log('Ver detalles:', id)}
        />
      ) : (
        <div className="text-center py-16 border rounded-lg bg-card">
          <p className="text-muted-foreground text-lg">No se encontraron pacientes</p>
        </div>
      )}
    </div>
  );
}