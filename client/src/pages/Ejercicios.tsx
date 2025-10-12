import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Send } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

interface Exercise {
  id: string;
  name: string;
  category: string;
  duration: string;
  difficulty: 'Fácil' | 'Moderado' | 'Avanzado';
}

const exercises: Exercise[] = [
  { id: '1', name: 'Estiramiento de cuello lateral', category: 'Cervical', duration: '5 min', difficulty: 'Fácil' },
  { id: '2', name: 'Rotación cervical controlada', category: 'Cervical', duration: '8 min', difficulty: 'Moderado' },
  { id: '3', name: 'Fortalecimiento trapecio superior', category: 'Cervical', duration: '10 min', difficulty: 'Avanzado' },
  { id: '4', name: 'Estiramiento lumbar en flexión', category: 'Lumbar', duration: '6 min', difficulty: 'Fácil' },
  { id: '5', name: 'Puente de glúteos', category: 'Lumbar', duration: '8 min', difficulty: 'Moderado' },
  { id: '6', name: 'Plancha abdominal modificada', category: 'Lumbar', duration: '7 min', difficulty: 'Moderado' },
  { id: '7', name: 'Elevación de rodilla al pecho', category: 'Rodilla', duration: '5 min', difficulty: 'Fácil' },
  { id: '8', name: 'Sentadillas isométricas', category: 'Rodilla', duration: '10 min', difficulty: 'Avanzado' },
  { id: '9', name: 'Flexión plantar con banda', category: 'Tobillo', duration: '6 min', difficulty: 'Moderado' },
  { id: '10', name: 'Equilibrio en una pierna', category: 'Tobillo', duration: '8 min', difficulty: 'Avanzado' },
  { id: '11', name: 'Círculos de hombro', category: 'Hombro', duration: '5 min', difficulty: 'Fácil' },
  { id: '12', name: 'Rotación externa con banda', category: 'Hombro', duration: '9 min', difficulty: 'Moderado' },
];

export default function Ejercicios() {
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedPatient, setSelectedPatient] = useState<string>('');
  const { toast } = useToast();

  const patients = [
    { id: '1', name: 'Ana Martínez' },
    { id: '2', name: 'Carlos Rodríguez' },
    { id: '3', name: 'María González' },
    { id: '4', name: 'Juan López' },
  ];

  const filteredExercises = exercises.filter(exercise => {
    const matchesSearch = exercise.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         exercise.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || exercise.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(exercises.map(e => e.category)));

  const toggleExercise = (exerciseId: string) => {
    setSelectedExercises(prev =>
      prev.includes(exerciseId)
        ? prev.filter(id => id !== exerciseId)
        : [...prev, exerciseId]
    );
  };

  const toggleAll = () => {
    if (selectedExercises.length === filteredExercises.length) {
      setSelectedExercises([]);
    } else {
      setSelectedExercises(filteredExercises.map(e => e.id));
    }
  };

  const handleSendExercises = () => {
    if (!selectedPatient) {
      toast({
        title: "Error",
        description: "Por favor selecciona un paciente",
        variant: "destructive",
      });
      return;
    }

    if (selectedExercises.length === 0) {
      toast({
        title: "Error",
        description: "Por favor selecciona al menos un ejercicio",
        variant: "destructive",
      });
      return;
    }

    const patient = patients.find(p => p.id === selectedPatient);
    toast({
      title: "Ejercicios enviados",
      description: `${selectedExercises.length} ejercicio(s) enviados a ${patient?.name}`,
    });

    setSelectedExercises([]);
    setSelectedPatient('');
  };

  const getDifficultyColor = (difficulty: Exercise['difficulty']) => {
    switch (difficulty) {
      case 'Fácil':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'Moderado':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'Avanzado':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-foreground">Biblioteca de Ejercicios</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Selecciona ejercicios para enviar a tus pacientes
        </p>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar ejercicios..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-12 text-base"
            data-testid="input-search-exercises"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[200px] h-12" data-testid="select-category">
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            {categories.map(cat => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedExercises.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 p-6 bg-primary/10 border-2 border-primary/30 rounded-lg">
          <div className="flex-1">
            <p className="font-semibold text-base">
              {selectedExercises.length} ejercicio(s) seleccionado(s)
            </p>
          </div>
          <Select value={selectedPatient} onValueChange={setSelectedPatient}>
            <SelectTrigger className="w-[250px] h-12" data-testid="select-patient">
              <SelectValue placeholder="Seleccionar paciente" />
            </SelectTrigger>
            <SelectContent>
              {patients.map(patient => (
                <SelectItem key={patient.id} value={patient.id}>
                  {patient.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button 
            onClick={handleSendExercises}
            size="lg"
            data-testid="button-send-exercises"
          >
            <Send className="h-5 w-5 mr-2" />
            Enviar Ejercicios
          </Button>
        </div>
      )}

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-12">
                <Checkbox
                  checked={selectedExercises.length === filteredExercises.length && filteredExercises.length > 0}
                  onCheckedChange={toggleAll}
                  data-testid="checkbox-select-all"
                />
              </TableHead>
              <TableHead className="font-semibold">Ejercicio</TableHead>
              <TableHead className="font-semibold">Categoría</TableHead>
              <TableHead className="font-semibold">Duración</TableHead>
              <TableHead className="font-semibold">Dificultad</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredExercises.map((exercise) => (
              <TableRow 
                key={exercise.id}
                className="hover-elevate cursor-pointer"
                onClick={() => toggleExercise(exercise.id)}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedExercises.includes(exercise.id)}
                    onCheckedChange={() => toggleExercise(exercise.id)}
                    data-testid={`checkbox-exercise-${exercise.id}`}
                  />
                </TableCell>
                <TableCell className="font-medium" data-testid={`exercise-name-${exercise.id}`}>
                  {exercise.name}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{exercise.category}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {exercise.duration}
                </TableCell>
                <TableCell>
                  <Badge className={getDifficultyColor(exercise.difficulty)}>
                    {exercise.difficulty}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {filteredExercises.length === 0 && (
        <div className="text-center py-16">
          <p className="text-muted-foreground text-lg">No se encontraron ejercicios</p>
        </div>
      )}
    </div>
  );
}