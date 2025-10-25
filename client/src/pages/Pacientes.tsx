import { useState, useMemo } from 'react';
import PatientsTable from '@/components/PatientsTable';
import AddPatientDialog from '@/components/AddPatientDialog';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import type { Patient, InsertPatient } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

export default function Pacientes() {
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  const { data: patients = [], isLoading } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  const createPatientMutation = useMutation({
    mutationFn: async (patient: InsertPatient) => {
      return await apiRequest('POST', '/api/patients', patient);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
      toast({
        title: "Paciente creado",
        description: "El paciente ha sido agregado exitosamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear el paciente",
        variant: "destructive",
      });
    },
  });

  const filteredAndSortedPatients = useMemo(() => {
    const filtered = patients.filter(patient =>
      patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.phone.includes(searchTerm)
    );

    return filtered.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [patients, searchTerm]);

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-muted rounded w-1/3"></div>
          <div className="h-12 bg-muted rounded"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Pacientes</h1>
          <p className="text-muted-foreground mt-2 text-lg">{filteredAndSortedPatients.length} pacientes registrados</p>
        </div>
        <AddPatientDialog 
          onAddPatient={(patient) => createPatientMutation.mutate(patient)}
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