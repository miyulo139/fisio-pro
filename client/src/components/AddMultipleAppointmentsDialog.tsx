import { useState } from "react";
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CalendarPlus, Calendar as CalendarIcon, Clock, AlertCircle, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Patient, InsertAppointment, Appointment } from '@shared/schema';

interface TimeSlot {
  time: string;
  isAvailable: boolean;
  conflictDate?: string;
}

export default function AddMultipleAppointmentsDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'patient' | 'dates' | 'times' | 'review'>('patient');
  const [patientId, setPatientId] = useState('');
  const [price, setPrice] = useState(150);
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [timesByDate, setTimesByDate] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  const { data: existingAppointments = [] } = useQuery<Appointment[]>({
    queryKey: ['/api/appointments'],
  });

  const createMultipleAppointmentsMutation = useMutation({
    mutationFn: async (appointments: InsertAppointment[]) => {
      return await apiRequest('POST', '/api/appointments/bulk', appointments);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      toast({
        title: "Citas agendadas",
        description: `${selectedDates.length} citas agendadas exitosamente`,
      });
      resetForm();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudieron crear las citas",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setPatientId('');
    setPrice(150);
    setSelectedDates([]);
    setTimesByDate({});
    setStep('patient');
    setOpen(false);
  };

  // Get appointments count for a specific date
  const getAppointmentsForDate = (date: Date): Appointment[] => {
    const dateStr = date.toISOString().split('T')[0];
    return existingAppointments.filter(apt => apt.date === dateStr);
  };

  // Get occupied times for a specific date
  const getOccupiedTimes = (date: Date): Set<string> => {
    const appointments = getAppointmentsForDate(date);
    return new Set(appointments.map(apt => apt.time));
  };

  // Check if a time slot is available
  const isTimeAvailable = (date: Date, time: string): boolean => {
    const occupiedTimes = getOccupiedTimes(date);
    return !occupiedTimes.has(time);
  };

  // Common time slots (8am to 6pm)
  const generateTimeSlots = (): string[] => {
    const slots: string[] = [];
    for (let hour = 8; hour <= 18; hour++) {
      slots.push(`${hour.toString().padStart(2, '0')}:00`);
      if (hour < 18) {
        slots.push(`${hour.toString().padStart(2, '0')}:30`);
      }
    }
    return slots;
  };

  const handleDateSelect = (dates: Date[] | undefined) => {
    if (dates) {
      setSelectedDates(dates);
      // Initialize times for new dates
      const newTimesByDate = { ...timesByDate };
      dates.forEach(date => {
        const dateStr = formatDateKey(date);
        if (!newTimesByDate[dateStr]) {
          newTimesByDate[dateStr] = '';
        }
      });
      // Remove times for dates that were deselected
      Object.keys(newTimesByDate).forEach(dateStr => {
        if (!dates.some(d => formatDateKey(d) === dateStr)) {
          delete newTimesByDate[dateStr];
        }
      });
      setTimesByDate(newTimesByDate);
    }
  };

  const handleTimeChange = (date: Date, time: string) => {
    const dateStr = formatDateKey(date);
    
    // Check for conflicts
    if (!isTimeAvailable(date, time)) {
      toast({
        title: "Horario ocupado",
        description: `El horario ${time} ya está ocupado para ${formatDate(date)}`,
        variant: "destructive",
      });
      return;
    }

    setTimesByDate(prev => ({
      ...prev,
      [dateStr]: time,
    }));
  };

  const canProceedToTimes = () => {
    return patientId && selectedDates.length > 0;
  };

  const canProceedToReview = () => {
    return selectedDates.every(date => {
      const dateStr = formatDateKey(date);
      return timesByDate[dateStr] && timesByDate[dateStr].length > 0;
    });
  };

  const handleSubmit = () => {
    if (!canProceedToReview()) {
      toast({
        title: "Error",
        description: "Por favor completa todos los horarios",
        variant: "destructive",
      });
      return;
    }

    // Final conflict check
    const conflicts: string[] = [];
    selectedDates.forEach(date => {
      const dateStr = formatDateKey(date);
      const time = timesByDate[dateStr];
      if (time && !isTimeAvailable(date, time)) {
        conflicts.push(`${formatDate(date)} - ${time}`);
      }
    });

    if (conflicts.length > 0) {
      toast({
        title: "Conflicto de horarios",
        description: `Los siguientes horarios ya están ocupados: ${conflicts.join(', ')}`,
        variant: "destructive",
      });
      return;
    }

    const appointments: InsertAppointment[] = selectedDates.map(date => {
      const dateStr = formatDateKey(date);
      return {
        patientId,
        date: date.toISOString().split('T')[0],
        time: timesByDate[dateStr],
        price: price.toString(),
        status: 'scheduled' as const,
      };
    });

    createMultipleAppointmentsMutation.mutate(appointments);
  };

  const formatDateKey = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('es-ES', { 
      weekday: 'short',
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  const selectedPatient = patients.find(p => p.id === patientId);

  // Navigation button handlers and renderers
  const renderFooterButtons = () => {
    if (step === 'patient') {
      return (
        <>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={() => setStep('dates')}
            disabled={!patientId}
            data-testid="button-next-to-dates"
          >
            Continuar a Fechas
          </Button>
        </>
      );
    }

    if (step === 'dates') {
      return (
        <>
          <Button type="button" variant="outline" onClick={() => setStep('patient')}>
            Atrás
          </Button>
          <Button 
            onClick={() => setStep('times')}
            disabled={selectedDates.length === 0}
            data-testid="button-next-to-times"
          >
            Continuar a Horarios ({selectedDates.length})
          </Button>
        </>
      );
    }

    if (step === 'times') {
      return (
        <>
          <Button type="button" variant="outline" onClick={() => setStep('dates')}>
            Atrás
          </Button>
          <Button 
            onClick={() => setStep('review')}
            disabled={!canProceedToReview()}
            data-testid="button-next-to-review"
          >
            Revisar Citas
          </Button>
        </>
      );
    }

    if (step === 'review') {
      return (
        <>
          <Button type="button" variant="outline" onClick={() => setStep('times')}>
            Atrás
          </Button>
          <Button 
            onClick={handleSubmit}
            size="lg"
            data-testid="button-submit-multiple-appointments"
            disabled={createMultipleAppointmentsMutation.isPending}
          >
            {createMultipleAppointmentsMutation.isPending 
              ? 'Confirmando...' 
              : `Confirmar ${selectedDates.length} ${selectedDates.length === 1 ? 'Cita' : 'Citas'}`
            }
          </Button>
        </>
      );
    }

    return null;
  };

  // Custom day renderer for calendar to show appointment count
  const modifiers = {
    hasAppointments: (date: Date) => {
      const appointments = getAppointmentsForDate(date);
      return appointments.length > 0;
    },
    fullyBooked: (date: Date) => {
      const appointments = getAppointmentsForDate(date);
      return appointments.length >= 10; // Consider fully booked after 10 appointments
    },
  };

  const modifiersClassNames = {
    hasAppointments: 'bg-primary/10 font-semibold',
    fullyBooked: 'bg-destructive/20 text-destructive font-bold',
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) {
        resetForm();
      }
    }}>
      <DialogTrigger asChild>
        <Button size="lg" data-testid="button-add-multiple-appointments">
          <CalendarPlus className="h-5 w-5 mr-2" />
          Agendar Múltiples Citas
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl">Agendar Múltiples Citas</DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            {step === 'patient' && 'Paso 1: Selecciona el paciente'}
            {step === 'dates' && 'Paso 2: Selecciona las fechas en el calendario'}
            {step === 'times' && 'Paso 3: Asigna horarios para cada fecha'}
            {step === 'review' && 'Paso 4: Revisa y confirma'}
          </p>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto mt-4">
          <div className="space-y-6 px-1">
          {/* Step 1: Patient Selection */}
          {step === 'patient' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="patient" className="text-base font-semibold">Paciente</Label>
                <Select value={patientId} onValueChange={setPatientId}>
                  <SelectTrigger className="h-12" data-testid="select-patient-multiple">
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

              <div className="space-y-2">
                <Label htmlFor="price" className="text-base font-semibold">Precio por sesión ($)</Label>
                <Input
                  id="price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="h-12"
                  data-testid="input-appointment-price-multiple"
                />
              </div>
            </div>
          )}

          {/* Step 2: Date Selection with Calendar */}
          {step === 'dates' && (
            <div className="space-y-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Selecciona múltiples fechas haciendo clic en cada día. Los días con fondo azul tienen citas programadas.
                  Días en rojo están casi completos (10+ citas).
                </AlertDescription>
              </Alert>

              <div className="flex justify-center">
                <Calendar
                  mode="multiple"
                  selected={selectedDates}
                  onSelect={handleDateSelect}
                  modifiers={modifiers}
                  modifiersClassNames={modifiersClassNames}
                  className="rounded-md border"
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                />
              </div>

              {selectedDates.length > 0 && (
                <Card className="bg-primary/5 border-primary/20">
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <Label className="text-base font-semibold">Fechas seleccionadas</Label>
                      <div className="flex flex-wrap gap-2">
                        {selectedDates.sort((a, b) => a.getTime() - b.getTime()).map((date, idx) => (
                          <Badge key={idx} variant="secondary" className="text-sm">
                            {formatDate(date)}
                            <span className="ml-2 text-xs text-muted-foreground">
                              ({getAppointmentsForDate(date).length} citas)
                            </span>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Step 3: Time Selection */}
          {step === 'times' && (
            <div className="space-y-6">
              <Alert>
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  Asigna un horario para cada fecha. Los horarios ocupados aparecerán deshabilitados.
                </AlertDescription>
              </Alert>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {selectedDates.sort((a, b) => a.getTime() - b.getTime()).map((date, idx) => {
                  const dateStr = formatDateKey(date);
                  const occupiedTimes = getOccupiedTimes(date);
                  const availableSlots = generateTimeSlots().filter(time => !occupiedTimes.has(time));

                  return (
                    <Card key={idx} className="border-2">
                      <CardContent className="pt-6 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CalendarIcon className="h-4 w-4 text-primary" />
                            <Label className="text-base font-semibold">
                              {formatDate(date)}
                            </Label>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {availableSlots.length} horarios disponibles
                          </Badge>
                        </div>

                        <Select
                          value={timesByDate[dateStr] || ''}
                          onValueChange={(time) => handleTimeChange(date, time)}
                        >
                          <SelectTrigger 
                            className="h-12" 
                            data-testid={`select-time-${idx}`}
                          >
                            <SelectValue placeholder="Seleccionar horario" />
                          </SelectTrigger>
                          <SelectContent>
                            {generateTimeSlots().map(time => {
                              const isOccupied = occupiedTimes.has(time);
                              return (
                                <SelectItem 
                                  key={time} 
                                  value={time}
                                  disabled={isOccupied}
                                >
                                  {time} {isOccupied && '(Ocupado)'}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>

                        {occupiedTimes.size > 0 && (
                          <p className="text-xs text-muted-foreground">
                            Horarios ocupados: {Array.from(occupiedTimes).sort().join(', ')}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 4: Review and Confirm */}
          {step === 'review' && (
            <div className="space-y-6">
              <Card className="bg-muted/30">
                <CardContent className="pt-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <Label className="text-base font-semibold">Paciente</Label>
                      <p className="text-lg mt-1">{selectedPatient?.name}</p>
                    </div>
                    <Badge variant="secondary" className="text-lg px-4 py-2">
                      {selectedDates.length} {selectedDates.length === 1 ? 'cita' : 'citas'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-3">
                <Label className="text-base font-semibold">Citas programadas</Label>
                <div className="space-y-2 max-h-64 overflow-y-auto border rounded-lg p-4 bg-card">
                  {selectedDates.sort((a, b) => a.getTime() - b.getTime()).map((date, idx) => {
                    const dateStr = formatDateKey(date);
                    const time = timesByDate[dateStr];
                    const isConflict = time && !isTimeAvailable(date, time);

                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between p-3 border rounded-lg ${
                          isConflict ? 'border-destructive bg-destructive/10' : ''
                        }`}
                        data-testid={`review-appointment-${idx}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="bg-primary/10 p-2 rounded-lg">
                            <CalendarIcon className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium">{formatDate(date)}</div>
                            <div className="text-sm text-muted-foreground">{time}</div>
                          </div>
                        </div>
                        {isConflict && (
                          <div className="flex items-center gap-2 text-destructive text-sm">
                            <AlertCircle className="h-4 w-4" />
                            Conflicto
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Paciente:</span>
                      <span className="font-semibold">{selectedPatient?.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total de citas:</span>
                      <span className="font-semibold">{selectedDates.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Precio por cita:</span>
                      <span className="font-semibold">${price}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold border-t pt-2 mt-2">
                      <span>Total:</span>
                      <span className="text-primary">${price * selectedDates.length}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          </div>
        </div>

        {/* Fixed Footer with Navigation Buttons */}
        <div className="flex justify-between gap-3 pt-4 px-6 pb-6 border-t bg-background">
          {renderFooterButtons()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
