import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import AppointmentCard from '@/components/AppointmentCard';
import CalendarView from '@/components/CalendarView';
import AddAppointmentDialog from '@/components/AddAppointmentDialog';
import AddMultipleAppointmentsDialog from '@/components/AddMultipleAppointmentsDialog';
import GoogleCalendarConnect from '@/components/GoogleCalendarConnect';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Check, X, Trash2, Filter, CheckSquare, Square } from "lucide-react";
import type { Appointment, Patient } from '@shared/schema';

interface AppointmentWithPatient extends Appointment {
  patientName?: string;
}

export default function Citas() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(2025, 9, 15));
  const [filterPatient, setFilterPatient] = useState<string>('all');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');
  const [selectedAppointments, setSelectedAppointments] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<'complete' | 'cancel' | 'delete' | null>(null);
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const { toast } = useToast();

  const { data: appointments = [], isLoading: appointmentsLoading } = useQuery<Appointment[]>({
    queryKey: ['/api/appointments'],
  });

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  // Reset selection when filters or date change
  useEffect(() => {
    setSelectedAppointments(new Set());
  }, [selectedDate, filterPatient, filterDateFrom, filterDateTo]);

  const updateAppointmentMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Appointment['status'] }) => {
      return await apiRequest('PATCH', `/api/appointments/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar la cita",
        variant: "destructive",
      });
    },
  });

  const deleteAppointmentMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest('DELETE', `/api/appointments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar la cita",
        variant: "destructive",
      });
    },
  });

  // Enrich appointments with patient names
  const appointmentsWithPatients: AppointmentWithPatient[] = appointments.map(apt => {
    const patient = patients.find(p => p.id === apt.patientId);
    return {
      ...apt,
      patientName: patient?.name || 'Paciente Desconocido',
    };
  });

  // Helper to format date as YYYY-MM-DD in local timezone
  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Calculate appointments by date for calendar (exclude cancelled)
  const appointmentsByDate = appointmentsWithPatients
    .filter(apt => apt.status !== 'cancelled')
    .reduce((acc, apt) => {
      acc[apt.date] = (acc[apt.date] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  // Filter appointments
  let filteredAppointments = [...appointmentsWithPatients];

  // If date range filters are active, use them; otherwise use selected date
  const hasDateRangeFilter = filterDateFrom || filterDateTo;
  
  if (!hasDateRangeFilter) {
    // Filter by selected date from calendar - compare as strings to avoid timezone issues
    const selectedDateStr = formatDateLocal(selectedDate);
    filteredAppointments = filteredAppointments.filter(apt => apt.date === selectedDateStr);
  } else {
    // Apply date range filters
    if (filterDateFrom) {
      filteredAppointments = filteredAppointments.filter(apt => {
        const aptDate = new Date(apt.date);
        const fromDate = new Date(filterDateFrom);
        return aptDate >= fromDate;
      });
    }

    if (filterDateTo) {
      filteredAppointments = filteredAppointments.filter(apt => {
        const aptDate = new Date(apt.date);
        const toDate = new Date(filterDateTo);
        return aptDate <= toDate;
      });
    }
  }

  // Apply patient filter
  if (filterPatient !== 'all') {
    filteredAppointments = filteredAppointments.filter(apt => apt.patientId === filterPatient);
  }

  // Sort by time
  const todayAppointments = filteredAppointments.sort((a, b) => {
    return a.time.localeCompare(b.time);
  });

  const dayAppointmentsForCalendar = todayAppointments.map(apt => ({
    id: apt.id,
    patientName: apt.patientName || 'Paciente Desconocido',
    time: apt.time,
    status: apt.status
  }));

  const scheduledCount = todayAppointments.filter(apt => apt.status === 'scheduled').length;
  const completedCount = todayAppointments.filter(apt => apt.status === 'completed').length;
  const dayRevenue = todayAppointments
    .filter(apt => apt.status === 'completed')
    .reduce((sum, apt) => {
      const price = typeof apt.price === 'string' ? parseFloat(apt.price) : apt.price;
      return sum + price;
    }, 0);

  const handleComplete = (id: string) => {
    updateAppointmentMutation.mutate({ id, status: 'completed' }, {
      onSuccess: () => {
        toast({
          title: "Cita completada",
          description: "La cita ha sido marcada como completada",
        });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "No se pudo completar la cita",
          variant: "destructive",
        });
      },
    });
  };

  const handleCancel = (id: string) => {
    updateAppointmentMutation.mutate({ id, status: 'cancelled' }, {
      onSuccess: () => {
        toast({
          title: "Cita cancelada",
          description: "La cita ha sido cancelada",
        });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "No se pudo cancelar la cita",
          variant: "destructive",
        });
      },
    });
  };

  const formatDateForCard = (date: string) => {
    const d = new Date(date);
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Bulk actions
  const toggleSelectAll = () => {
    if (selectedAppointments.size === todayAppointments.length) {
      setSelectedAppointments(new Set());
    } else {
      setSelectedAppointments(new Set(todayAppointments.map(apt => apt.id)));
    }
  };

  const toggleSelectAppointment = (id: string) => {
    const newSelected = new Set(selectedAppointments);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedAppointments(newSelected);
  };

  const handleBulkAction = (action: 'complete' | 'cancel' | 'delete') => {
    if (selectedAppointments.size === 0) {
      toast({
        title: "No hay citas seleccionadas",
        description: "Por favor selecciona al menos una cita",
        variant: "destructive",
      });
      return;
    }
    setBulkAction(action);
    setShowBulkConfirm(true);
  };

  const confirmBulkAction = async () => {
    if (!bulkAction) return;

    const appointmentIds = Array.from(selectedAppointments);
    
    try {
      if (bulkAction === 'delete') {
        await Promise.all(
          appointmentIds.map(id => deleteAppointmentMutation.mutateAsync(id))
        );
        toast({
          title: "Citas eliminadas",
          description: `${appointmentIds.length} citas han sido eliminadas`,
        });
      } else {
        const status = bulkAction === 'complete' ? 'completed' : 'cancelled';
        await Promise.all(
          appointmentIds.map(id => updateAppointmentMutation.mutateAsync({ id, status }))
        );
        toast({
          title: `Citas ${bulkAction === 'complete' ? 'completadas' : 'canceladas'}`,
          description: `${appointmentIds.length} citas han sido actualizadas`,
        });
      }
      setSelectedAppointments(new Set());
    } catch (error) {
      toast({
        title: "Error",
        description: "Ocurrió un error al procesar las citas",
        variant: "destructive",
      });
    }

    setShowBulkConfirm(false);
    setBulkAction(null);
  };

  const clearFilters = () => {
    setFilterPatient('all');
    setFilterDateFrom('');
    setFilterDateTo('');
  };

  if (appointmentsLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-8">
          <div className="h-12 bg-muted rounded w-1/3"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Citas</h1>
          <p className="text-muted-foreground mt-2 text-lg">Gestiona tus citas y horarios</p>
        </div>
        <div className="flex gap-3">
          <AddAppointmentDialog />
          <AddMultipleAppointmentsDialog />
        </div>
      </div>

      <GoogleCalendarConnect />

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Paciente</label>
              <Select value={filterPatient} onValueChange={setFilterPatient}>
                <SelectTrigger data-testid="select-patient-filter">
                  <SelectValue placeholder="Todos los pacientes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los pacientes</SelectItem>
                  {patients.map(patient => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Desde</label>
              <Input 
                type="date" 
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                data-testid="input-date-from"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Hasta</label>
              <Input 
                type="date" 
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                data-testid="input-date-to"
              />
            </div>
            <div className="flex items-end">
              <Button 
                variant="outline" 
                onClick={clearFilters}
                className="w-full"
                data-testid="button-clear-filters"
              >
                Limpiar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Acciones en grupo */}
      {selectedAppointments.size > 0 && (
        <Card className="border-primary">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-primary" />
                <span className="font-medium">
                  {selectedAppointments.size} cita{selectedAppointments.size !== 1 ? 's' : ''} seleccionada{selectedAppointments.size !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkAction('complete')}
                  data-testid="button-bulk-complete"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Completar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkAction('cancel')}
                  data-testid="button-bulk-cancel"
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleBulkAction('delete')}
                  data-testid="button-bulk-delete"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Eliminar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CalendarView 
            selectedDate={selectedDate}
            onDateSelect={setSelectedDate}
            appointmentsByDate={appointmentsByDate}
            dayAppointments={dayAppointmentsForCalendar}
          />
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {hasDateRangeFilter ? 'Resumen Filtrado' : 'Resumen del Día'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Agendadas</span>
                  <span className="text-2xl font-bold text-primary" data-testid="count-scheduled">{scheduledCount}</span>
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Completadas</span>
                  <span className="text-2xl font-bold text-green-600" data-testid="count-completed">{completedCount}</span>
                </div>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Total</span>
                  <span className="text-2xl font-bold" data-testid="count-total">{todayAppointments.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {hasDateRangeFilter ? 'Ingresos Filtrados' : 'Ingresos del Día'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary" data-testid="revenue-amount">
                ${dayRevenue.toFixed(2)}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                De {completedCount} sesiones completadas
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">
            {hasDateRangeFilter ? 'Citas Filtradas' : 'Citas del Día'}
          </h2>
          {todayAppointments.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSelectAll}
              data-testid="button-select-all"
            >
              {selectedAppointments.size === todayAppointments.length ? (
                <>
                  <Square className="h-4 w-4 mr-2" />
                  Deseleccionar Todas
                </>
              ) : (
                <>
                  <CheckSquare className="h-4 w-4 mr-2" />
                  Seleccionar Todas
                </>
              )}
            </Button>
          )}
        </div>
        {todayAppointments.length > 0 ? (
          <div className="space-y-3">
            {todayAppointments.map(appointment => (
              <div key={appointment.id} className="flex items-start gap-3">
                <div className="pt-4">
                  <Checkbox
                    checked={selectedAppointments.has(appointment.id)}
                    onCheckedChange={() => toggleSelectAppointment(appointment.id)}
                    data-testid={`checkbox-appointment-${appointment.id}`}
                  />
                </div>
                <div className="flex-1">
                  <AppointmentCard 
                    id={appointment.id}
                    patientName={appointment.patientName || 'Paciente Desconocido'}
                    date={formatDateForCard(appointment.date)}
                    time={appointment.time}
                    status={appointment.status}
                    price={typeof appointment.price === 'string' ? parseFloat(appointment.price) : appointment.price}
                    onComplete={handleComplete}
                    onCancel={handleCancel}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border rounded-lg bg-card">
            <p className="text-muted-foreground text-lg">No hay citas para este día</p>
          </div>
        )}
      </div>

      {/* Diálogo de confirmación para acciones en grupo */}
      <AlertDialog open={showBulkConfirm} onOpenChange={setShowBulkConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {bulkAction === 'delete' ? '¿Eliminar citas?' : 
               bulkAction === 'complete' ? '¿Completar citas?' : '¿Cancelar citas?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {bulkAction === 'delete' 
                ? `Estás a punto de eliminar ${selectedAppointments.size} cita${selectedAppointments.size !== 1 ? 's' : ''}. Esta acción no se puede deshacer.`
                : `Estás a punto de ${bulkAction === 'complete' ? 'completar' : 'cancelar'} ${selectedAppointments.size} cita${selectedAppointments.size !== 1 ? 's' : ''}.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-bulk">Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmBulkAction}
              data-testid="button-confirm-bulk"
              className={bulkAction === 'delete' ? 'bg-destructive hover:bg-destructive/90' : ''}
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
