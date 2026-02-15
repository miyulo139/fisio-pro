import { useParams, Link } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ArrowLeft, Calendar, CheckCircle2, XCircle, Clock, DollarSign } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Appointment, Patient, PatientExercise, Exercise, SessionPack } from '@shared/schema';

interface PatientHistory {
  patient: Patient;
  appointments: Appointment[];
  exercises: (PatientExercise & { exercise: Exercise })[];
}

export default function PatientDetail() {
  const { id } = useParams();
  const { toast } = useToast();
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesText, setNotesText] = useState('');

  const { data: history, isLoading } = useQuery<PatientHistory>({
    queryKey: ['/api/patients', id, 'history'],
    queryFn: async () => {
      const response = await fetch(`/api/patients/${id}/history`);
      if (!response.ok) throw new Error('Failed to fetch patient history');
      return response.json();
    },
  });

  const updateNotesMutation = useMutation({
    mutationFn: async ({ 
      appointmentId, 
      treatmentNotes 
    }: { 
      appointmentId: string; 
      treatmentNotes: string; 
    }) => {
      return await apiRequest('PATCH', `/api/appointments/${appointmentId}/treatment`, {
        treatmentNotes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients', id, 'history'] });
      setEditingNotes(null);
      toast({
        title: "Notas guardadas",
        description: "Las notas de tratamiento se guardaron correctamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudieron guardar las notas",
        variant: "destructive",
      });
    },
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async ({ 
      appointmentId, 
      isPaid 
    }: { 
      appointmentId: string; 
      isPaid: number 
    }) => {
      return await apiRequest('PATCH', `/api/appointments/${appointmentId}/treatment`, {
        isPaid,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients', id, 'history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      toast({
        title: "Estado actualizado",
        description: "El estado de pago se actualizó correctamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado de pago",
        variant: "destructive",
      });
    },
  });

  const updateExclusiveMutation = useMutation({
    mutationFn: async (exclusive: number) => {
      return await apiRequest('PATCH', `/api/patients/${id}`, {
        requiresExclusiveSlot: exclusive,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients', id, 'history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
      toast({
        title: "Paciente actualizado",
      });
    },
  });

  const { data: sessionPacks = [] } = useQuery<SessionPack[]>({
    queryKey: ['/api/session-packs', id],
    queryFn: async () => {
      const response = await fetch(`/api/session-packs/${id}`);
      if (!response.ok) throw new Error('Failed to fetch session packs');
      return response.json();
    },
    enabled: !!id,
  });

  const activeSessionPack = sessionPacks.find(sp => sp.status === 'active');

  const createSessionPackMutation = useMutation({
    mutationFn: async (data: { totalSessions: number; maxReschedules: number }) => {
      return await apiRequest('POST', '/api/session-packs', {
        patientId: id,
        totalSessions: data.totalSessions,
        maxReschedules: data.maxReschedules,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/session-packs', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/session-packs'] });
      toast({ title: "Paquete de sesiones creado" });
    },
  });

  const updateSessionPackMutation = useMutation({
    mutationFn: async ({ packId, data }: { packId: string; data: Record<string, unknown> }) => {
      return await apiRequest('PATCH', `/api/session-packs/${packId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/session-packs', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/session-packs'] });
      toast({ title: "Paquete actualizado" });
    },
  });

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-muted rounded w-1/3"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  if (!history) {
    return (
      <div className="p-8">
        <div className="text-center py-16">
          <p className="text-muted-foreground text-lg">Paciente no encontrado</p>
          <Link href="/pacientes">
            <Button variant="outline" className="mt-4" data-testid="button-back-to-patients">
              Volver a Pacientes
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const { patient, appointments } = history;
  
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  
  const upcomingAppointments = appointments
    .filter(apt => apt.date >= today && apt.status === 'scheduled')
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  
  const pastAppointments = appointments
    .filter(apt => apt.date < today || apt.status !== 'scheduled')
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('es-MX', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      scheduled: { label: 'Agendada', variant: 'default' },
      completed: { label: 'Completada', variant: 'secondary' },
      cancelled: { label: 'Cancelada', variant: 'destructive' },
      rescheduled: { label: 'Reprogramada', variant: 'outline' },
    };
    
    const config = statusConfig[status] || statusConfig.scheduled;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const handleSaveNotes = (appointmentId: string) => {
    updateNotesMutation.mutate({
      appointmentId,
      treatmentNotes: notesText,
    });
  };

  const handleTogglePaid = (appointmentId: string, currentPaid: number) => {
    updatePaymentMutation.mutate({
      appointmentId,
      isPaid: currentPaid === 1 ? 0 : 1,
    });
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/pacientes">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex items-center gap-4 flex-1">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xl">
              {getInitials(patient.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-4xl font-bold text-foreground" data-testid="patient-name">{patient.name}</h1>
              {patient.requiresExclusiveSlot === 1 && (
                <Badge variant="outline" data-testid="badge-exclusive">Atención exclusiva</Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-4 mt-2 text-muted-foreground">
              <span data-testid="patient-phone">{patient.phone}</span>
              <span>·</span>
              <span data-testid="patient-email">{patient.email}</span>
              <span>·</span>
              <button
                className="text-sm underline underline-offset-2 cursor-pointer"
                onClick={() => updateExclusiveMutation.mutate(patient.requiresExclusiveSlot === 1 ? 0 : 1)}
                data-testid="button-toggle-exclusive"
              >
                {patient.requiresExclusiveSlot === 1 ? 'Desactivar atención exclusiva' : 'Activar atención exclusiva'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Próximas Citas ({upcomingAppointments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingAppointments.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No hay citas próximas agendadas</p>
            ) : (
              upcomingAppointments.map((apt) => (
                <div 
                  key={apt.id} 
                  className="border rounded-lg p-4 space-y-3"
                  data-testid={`upcoming-appointment-${apt.id}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold">{formatDate(apt.date)}</span>
                      <span className="text-muted-foreground">• {apt.time}</span>
                    </div>
                    {getStatusBadge(apt.status)}
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">${apt.price}</span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Total de Citas</p>
                <p className="text-2xl font-bold" data-testid="total-appointments">{appointments.length}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Completadas</p>
                <p className="text-2xl font-bold text-green-600" data-testid="completed-appointments">
                  {appointments.filter(a => a.status === 'completed').length}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Ingresos Totales</p>
                <p className="text-2xl font-bold" data-testid="total-revenue">
                  ${appointments
                    .filter(a => a.isPaid === 1)
                    .reduce((sum, a) => sum + parseFloat(a.price), 0)
                    .toFixed(2)}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Pendiente de Pago</p>
                <p className="text-2xl font-bold text-orange-600" data-testid="pending-payment">
                  ${appointments
                    .filter(a => a.isPaid === 0 && a.status === 'completed')
                    .reduce((sum, a) => sum + parseFloat(a.price), 0)
                    .toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Paquete de Sesiones
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activeSessionPack ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Sesiones Completadas</p>
                  <p className="text-2xl font-bold" data-testid="session-pack-used">
                    {activeSessionPack.usedSessions}/{activeSessionPack.totalSessions}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Reprogramaciones</p>
                  <p className="text-2xl font-bold text-destructive" data-testid="session-pack-reschedules">
                    {activeSessionPack.rescheduleCount}/{activeSessionPack.maxReschedules}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Cancelaciones</p>
                  <p className="text-2xl font-bold" data-testid="session-pack-cancelled">
                    {activeSessionPack.cancelledSessions}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Estado</p>
                  <Badge variant="outline" className="mt-1" data-testid="session-pack-status">
                    {activeSessionPack.status === 'active' ? 'Activo' : activeSessionPack.status === 'completed' ? 'Completado' : 'Expirado'}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2 border-t flex-wrap">
                <span className="text-sm text-muted-foreground">Máximo de reprogramaciones:</span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={activeSessionPack.maxReschedules <= 0}
                    onClick={() => updateSessionPackMutation.mutate({
                      packId: activeSessionPack.id,
                      data: { maxReschedules: activeSessionPack.maxReschedules - 1 },
                    })}
                    data-testid="button-decrease-max-reschedules"
                  >
                    -
                  </Button>
                  <span className="font-bold text-lg min-w-[2ch] text-center" data-testid="text-max-reschedules">
                    {activeSessionPack.maxReschedules}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateSessionPackMutation.mutate({
                      packId: activeSessionPack.id,
                      data: { maxReschedules: activeSessionPack.maxReschedules + 1 },
                    })}
                    data-testid="button-increase-max-reschedules"
                  >
                    +
                  </Button>
                </div>
                <span className="text-xs text-muted-foreground">(Expandir si faltó por motivos de salud)</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-muted-foreground text-sm">Este paciente no tiene un paquete de sesiones activo.</p>
              <Button
                variant="outline"
                onClick={() => createSessionPackMutation.mutate({ totalSessions: 10, maxReschedules: 2 })}
                disabled={createSessionPackMutation.isPending}
                data-testid="button-create-session-pack"
              >
                Crear Paquete (10 sesiones)
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            Historial de Atenciones ({pastAppointments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {pastAppointments.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No hay atenciones previas registradas</p>
          ) : (
            pastAppointments.map((apt) => (
              <div 
                key={apt.id} 
                className="border rounded-lg p-4 space-y-3"
                data-testid={`past-appointment-${apt.id}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{formatDate(apt.date)}</span>
                    <span className="text-muted-foreground">• {apt.time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(apt.status)}
                    {apt.status === 'completed' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className={apt.isPaid === 1 ? "text-green-600" : "text-orange-600"}
                        onClick={() => handleTogglePaid(apt.id, apt.isPaid)}
                        data-testid={`button-toggle-paid-${apt.id}`}
                      >
                        {apt.isPaid === 1 ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Pagada
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 mr-1" />
                            No Pagada
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">${apt.price}</span>
                </div>

                {editingNotes === apt.id ? (
                  <div className="space-y-2">
                    <Textarea
                      value={notesText}
                      onChange={(e) => setNotesText(e.target.value)}
                      placeholder="Escribir notas del tratamiento..."
                      className="min-h-[100px]"
                      data-testid={`textarea-notes-${apt.id}`}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleSaveNotes(apt.id)}
                        data-testid={`button-save-notes-${apt.id}`}
                      >
                        Guardar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingNotes(null)}
                        data-testid={`button-cancel-notes-${apt.id}`}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {apt.treatmentNotes ? (
                      <div className="bg-muted/50 rounded-md p-3">
                        <p className="text-sm font-medium mb-1">Notas del Tratamiento:</p>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid={`notes-content-${apt.id}`}>
                          {apt.treatmentNotes}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">Sin notas de tratamiento</p>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingNotes(apt.id);
                        setNotesText(apt.treatmentNotes || '');
                      }}
                      data-testid={`button-edit-notes-${apt.id}`}
                    >
                      {apt.treatmentNotes ? 'Editar Notas' : 'Agregar Notas'}
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
