import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, Circle, Play, Clock, Target } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Patient, Exercise } from '@shared/schema';

import neckStretchImg from '@assets/image_1760280776983.png';
import bridgeImg from '@assets/image_1760280715573.png';
import neckRotationImg from '@assets/image_1760281143378.png';
import plankImg from '@assets/image_1760280605008.png';
import shoulderImg from '@assets/image_1760280684928.png';

interface PatientExercise {
  id: string;
  patientId: string;
  exerciseId: string;
  completed: number;
  assignedAt: string;
  exercise: Exercise;
}

const exerciseImages: Record<string, string> = {
  'Estiramiento de cuello lateral': neckStretchImg,
  'Puente de glúteos': bridgeImg,
  'Rotación cervical controlada': neckRotationImg,
  'Plancha abdominal modificada': plankImg,
  'Círculos de hombro': shoulderImg,
  'Estiramiento de tobillo': shoulderImg, // default
};

export default function PortalPaciente() {
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const { toast } = useToast();

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  const { data: patientExercises = [], isLoading } = useQuery<PatientExercise[]>({
    queryKey: ['/api/patient-exercises', selectedPatientId],
    enabled: !!selectedPatientId,
  });

  const updateCompletionMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: number }) => {
      return await apiRequest('PATCH', `/api/patient-exercises/${id}/completion`, { completed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patient-exercises', selectedPatientId] });
    },
  });

  const selectedPatient = patients.find(p => p.id === selectedPatientId);
  const completedCount = patientExercises.filter(e => e.completed > 0).length;
  const totalCount = patientExercises.length;
  const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  const toggleComplete = (patientExercise: PatientExercise) => {
    const newCompleted = patientExercise.completed > 0 ? 0 : 1;
    updateCompletionMutation.mutate({
      id: patientExercise.id,
      completed: newCompleted,
    }, {
      onSuccess: () => {
        toast({
          title: newCompleted > 0 ? "¡Ejercicio completado!" : "Ejercicio desmarcado",
          description: newCompleted > 0 ? "Buen trabajo, continúa así" : "Ejercicio marcado como pendiente",
        });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "No se pudo actualizar el ejercicio",
          variant: "destructive",
        });
      },
    });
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

  const getExerciseImage = (exerciseName: string) => {
    return exerciseImages[exerciseName] || shoulderImg;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">Portal del Paciente</h1>
              <p className="text-muted-foreground mt-1">
                {selectedPatient ? `Bienvenido/a, ${selectedPatient.name}` : 'Selecciona tu perfil'}
              </p>
            </div>
            <div className="w-[250px]">
              <Select value={selectedPatientId} onValueChange={setSelectedPatientId}>
                <SelectTrigger data-testid="select-patient-portal">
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
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {!selectedPatientId ? (
          <Card>
            <CardContent className="py-16 text-center">
              <p className="text-muted-foreground text-lg">
                Por favor selecciona tu perfil de paciente para ver tus ejercicios asignados
              </p>
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="space-y-4">
            <div className="animate-pulse h-32 bg-muted rounded"></div>
            <div className="animate-pulse h-64 bg-muted rounded"></div>
          </div>
        ) : patientExercises.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <p className="text-muted-foreground text-lg">
                No tienes ejercicios asignados en este momento
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Tu Progreso</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Has completado {completedCount} de {totalCount} ejercicios asignados
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Progress value={progressPercentage} className="h-3" data-testid="progress-bar" />
                  <p className="text-sm text-muted-foreground text-right">
                    {Math.round(progressPercentage)}% completado
                  </p>
                </div>
              </CardContent>
            </Card>

            <div>
              <h2 className="text-xl font-semibold mb-4">Ejercicios Asignados</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {patientExercises.map((patientExercise) => {
                  const exercise = patientExercise.exercise;
                  const isCompleted = patientExercise.completed > 0;
                  
                  return (
                    <Card 
                      key={patientExercise.id} 
                      className={isCompleted ? 'border-green-200 dark:border-green-800' : ''}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <CardTitle className="text-lg" data-testid={`exercise-title-${patientExercise.id}`}>
                                {exercise.name}
                              </CardTitle>
                              {isCompleted && (
                                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Badge variant="outline">{exercise.category}</Badge>
                              <Badge className={getDifficultyColor(exercise.difficulty)}>
                                {exercise.difficulty}
                              </Badge>
                            </div>
                          </div>
                          <Button
                            variant={isCompleted ? "outline" : "default"}
                            size="icon"
                            onClick={() => toggleComplete(patientExercise)}
                            data-testid={`button-toggle-${patientExercise.id}`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : (
                              <Circle className="h-5 w-5" />
                            )}
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                            <img 
                              src={getExerciseImage(exercise.name)}
                              alt={exercise.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {exercise.duration}
                            </div>
                            {patientExercise.completed > 0 && (
                              <div className="flex items-center gap-1">
                                <Target className="h-4 w-4" />
                                Completado {patientExercise.completed} {patientExercise.completed === 1 ? 'vez' : 'veces'}
                              </div>
                            )}
                          </div>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" className="w-full" data-testid={`button-view-${patientExercise.id}`}>
                                <Play className="h-4 w-4 mr-2" />
                                Ver Instrucciones
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>{exercise.name}</DialogTitle>
                                <DialogDescription>
                                  {exercise.category} - {exercise.difficulty} - {exercise.duration}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4 mt-4">
                                <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                                  <img 
                                    src={getExerciseImage(exercise.name)}
                                    alt={exercise.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div>
                                  <h4 className="font-semibold mb-2">Instrucciones:</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {exercise.name === 'Estiramiento de cuello lateral' && 'Inclina suavemente la cabeza hacia un lado, manteniendo los hombros relajados. Mantén la posición 20-30 segundos.'}
                                    {exercise.name === 'Puente de glúteos' && 'Acostado boca arriba, rodillas dobladas, eleva la cadera formando una línea recta. Mantén 3-5 segundos y baja.'}
                                    {exercise.name === 'Rotación cervical controlada' && 'Gira la cabeza lentamente de un lado a otro, manteniendo la barbilla paralela al suelo. 10 repeticiones por lado.'}
                                    {exercise.name === 'Plancha abdominal modificada' && 'Apoya antebrazos y rodillas, mantén la espalda recta. Mantén la posición 20-30 segundos, descansa y repite.'}
                                    {exercise.name === 'Círculos de hombro' && 'Realiza círculos lentos con los hombros hacia adelante y hacia atrás. 15 repeticiones en cada dirección.'}
                                    {!['Estiramiento de cuello lateral', 'Puente de glúteos', 'Rotación cervical controlada', 'Plancha abdominal modificada', 'Círculos de hombro'].includes(exercise.name) && 
                                      'Sigue las instrucciones de tu fisioterapeuta para realizar este ejercicio correctamente.'
                                    }
                                  </p>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}