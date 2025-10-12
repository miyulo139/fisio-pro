import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Circle, Play, Clock, Target, Maximize2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface AssignedExercise {
  id: string;
  name: string;
  category: string;
  duration: string;
  difficulty: 'Fácil' | 'Moderado' | 'Avanzado';
  videoUrl: string;
  instructions: string;
  completed: boolean;
}

export default function PortalPaciente() {
  const patientName = "Ana Martínez";
  const therapistName = "Dr. García Rodríguez";

  const [exercises, setExercises] = useState<AssignedExercise[]>([
    {
      id: '1',
      name: 'Estiramiento de cuello lateral',
      category: 'Cervical',
      duration: '5 min',
      difficulty: 'Fácil',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      instructions: 'Inclina suavemente la cabeza hacia un lado, manteniendo los hombros relajados. Mantén la posición 20-30 segundos.',
      completed: true,
    },
    {
      id: '2',
      name: 'Puente de glúteos',
      category: 'Lumbar',
      duration: '8 min',
      difficulty: 'Moderado',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      instructions: 'Acostado boca arriba, rodillas dobladas, eleva la cadera formando una línea recta. Mantén 3-5 segundos y baja.',
      completed: true,
    },
    {
      id: '3',
      name: 'Rotación cervical controlada',
      category: 'Cervical',
      duration: '8 min',
      difficulty: 'Moderado',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      instructions: 'Gira la cabeza lentamente de un lado a otro, manteniendo la barbilla paralela al suelo. 10 repeticiones por lado.',
      completed: false,
    },
    {
      id: '4',
      name: 'Plancha abdominal modificada',
      category: 'Lumbar',
      duration: '7 min',
      difficulty: 'Moderado',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      instructions: 'Apoya antebrazos y rodillas, mantén la espalda recta. Mantén la posición 20-30 segundos, descansa y repite.',
      completed: false,
    },
    {
      id: '5',
      name: 'Círculos de hombro',
      category: 'Hombro',
      duration: '5 min',
      difficulty: 'Fácil',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      instructions: 'Realiza círculos lentos con los hombros hacia adelante y hacia atrás. 15 repeticiones en cada dirección.',
      completed: false,
    },
  ]);

  const completedCount = exercises.filter(e => e.completed).length;
  const totalCount = exercises.length;
  const progressPercentage = (completedCount / totalCount) * 100;

  const toggleComplete = (exerciseId: string) => {
    setExercises(prev =>
      prev.map(ex =>
        ex.id === exerciseId ? { ...ex, completed: !ex.completed } : ex
      )
    );
  };

  const getDifficultyColor = (difficulty: AssignedExercise['difficulty']) => {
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
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Portal del Paciente</h1>
              <p className="text-muted-foreground mt-1">Bienvenido/a, {patientName}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Tu Fisioterapeuta</p>
              <p className="font-semibold">{therapistName}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Tu Progreso</CardTitle>
            <p className="text-sm text-muted-foreground">
              Has completado {completedCount} de {totalCount} ejercicios asignados
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Progress value={progressPercentage} className="h-3" />
              <p className="text-sm text-muted-foreground text-right">
                {Math.round(progressPercentage)}% completado
              </p>
            </div>
          </CardContent>
        </Card>

        <div>
          <h2 className="text-xl font-semibold mb-4">Ejercicios Asignados</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {exercises.map((exercise) => (
              <Card 
                key={exercise.id} 
                className={exercise.completed ? 'border-green-200 dark:border-green-800' : ''}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-lg" data-testid={`exercise-title-${exercise.id}`}>
                          {exercise.name}
                        </CardTitle>
                        {exercise.completed && (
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
                      variant={exercise.completed ? "outline" : "default"}
                      size="icon"
                      onClick={() => toggleComplete(exercise.id)}
                      data-testid={`button-toggle-complete-${exercise.id}`}
                    >
                      {exercise.completed ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      <span>{exercise.duration}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Target className="h-4 w-4" />
                      <span>{exercise.difficulty}</span>
                    </div>
                  </div>

                  <div className="relative aspect-video bg-black rounded-md overflow-hidden group">
                    <iframe
                      width="100%"
                      height="100%"
                      src={exercise.videoUrl}
                      title={exercise.name}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="pointer-events-none"
                    ></iframe>
                    <Dialog>
                      <DialogTrigger asChild>
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center">
                          <div className="bg-primary text-primary-foreground rounded-full p-4">
                            <Maximize2 className="h-6 w-6" />
                          </div>
                        </div>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl">
                        <DialogHeader>
                          <DialogTitle>{exercise.name}</DialogTitle>
                          <DialogDescription>
                            {exercise.category} • {exercise.duration} • {exercise.difficulty}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="aspect-video bg-black rounded-md overflow-hidden">
                          <iframe
                            width="100%"
                            height="100%"
                            src={exercise.videoUrl}
                            title={exercise.name}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          ></iframe>
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-semibold">Instrucciones:</h4>
                          <p className="text-sm text-muted-foreground">{exercise.instructions}</p>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {completedCount === totalCount && totalCount > 0 && (
          <Card className="mt-8 border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                <div>
                  <h3 className="font-semibold text-green-900 dark:text-green-100">
                    ¡Excelente trabajo!
                  </h3>
                  <p className="text-sm text-green-700 dark:text-green-300">
                    Has completado todos los ejercicios asignados. Tu fisioterapeuta será notificado de tu progreso.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}