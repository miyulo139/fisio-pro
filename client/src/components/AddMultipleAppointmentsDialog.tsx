import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { CalendarPlus, Calendar as CalendarIcon, Clock, AlertCircle, Info, Car, ShieldCheck, Shield, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Patient, InsertAppointment, Appointment, Therapist, TherapistAvailability, ParkingSpot, ParkingReservation, Equipment, InsurancePlan, InsuranceEquipmentPricing, PricingConfig } from '@shared/schema';

function isPatientExclusive(patientId: string, patients: Patient[]): boolean {
  const p = patients.find(pt => pt.id === patientId);
  return p?.requiresExclusiveSlot === 1;
}

const WEEKDAY_SLOTS = [
  '08:00', '08:40', '09:20', '10:00', '10:40', '11:20',
  '12:00', '12:40', '13:20', '14:00', '14:40', '15:20',
  '16:00', '16:40', '17:20', '18:00', '18:40', '19:20',
];

const SATURDAY_SLOTS = [
  '08:00', '08:40', '09:20', '10:00', '10:40', '11:20', '12:00',
];

function getTimeSlotsForDate(dateStr: string): string[] {
  if (!dateStr) return WEEKDAY_SLOTS;
  const date = new Date(dateStr + 'T12:00:00');
  const day = date.getDay();
  if (day === 0) return [];
  if (day === 6) return SATURDAY_SLOTS;
  return WEEKDAY_SLOTS;
}

interface TimeSlot {
  time: string;
  isAvailable: boolean;
  conflictDate?: string;
}

export default function AddMultipleAppointmentsDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'patient' | 'dates' | 'times' | 'review'>('patient');
  const [patientId, setPatientId] = useState('');
  const [therapistId, setTherapistId] = useState('');
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [timesByDate, setTimesByDate] = useState<Record<string, string>>({});
  const [wantParking, setWantParking] = useState(false);
  const [parkingByDate, setParkingByDate] = useState<Record<string, string>>({});
  const [selectedInsurancePlanId, setSelectedInsurancePlanId] = useState('');
  const [selectedEquipmentIds, setSelectedEquipmentIds] = useState<string[]>([]);
  const { toast } = useToast();

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  const { data: therapists = [] } = useQuery<Therapist[]>({
    queryKey: ['/api/therapists'],
  });

  const { data: existingAppointments = [] } = useQuery<Appointment[]>({
    queryKey: ['/api/appointments'],
  });

  const { data: therapistAvailability = [] } = useQuery<TherapistAvailability[]>({
    queryKey: ['/api/therapist-availability', therapistId],
    enabled: !!therapistId,
  });

  const { data: parkingSpots = [] } = useQuery<ParkingSpot[]>({
    queryKey: ['/api/parking-spots'],
    enabled: open,
  });

  const { data: parkingReservations = [] } = useQuery<ParkingReservation[]>({
    queryKey: ['/api/parking-reservations'],
    enabled: open && wantParking,
  });

  const { data: equipmentList = [] } = useQuery<Equipment[]>({
    queryKey: ['/api/equipment'],
  });

  const { data: insurancePlansList = [] } = useQuery<InsurancePlan[]>({
    queryKey: ['/api/insurance-plans'],
  });

  const { data: pricingConfig } = useQuery<PricingConfig>({
    queryKey: ['/api/pricing-config'],
  });

  const { data: insuranceEquipmentPricing = [] } = useQuery<InsuranceEquipmentPricing[]>({
    queryKey: ['/api/insurance-equipment-pricing', selectedInsurancePlanId],
    enabled: !!selectedInsurancePlanId,
  });

  const activeEquipment = equipmentList.filter((e: Equipment) => e.isActive === 1);
  const activeInsurancePlans = insurancePlansList.filter((p: InsurancePlan) => p.isActive === 1);

  const getBasePrice = (): number => {
    const selectedPlan = insurancePlansList.find(p => p.id === selectedInsurancePlanId);
    return selectedPlan?.individualSessionPrice 
      ? parseFloat(selectedPlan.individualSessionPrice) 
      : (pricingConfig?.individualSessionPrice ? parseFloat(pricingConfig.individualSessionPrice) : 150);
  };

  const getEquipmentPrice = (eqId: string): number => {
    const insurancePrice = insuranceEquipmentPricing.find(iep => iep.equipmentId === eqId);
    if (insurancePrice) return parseFloat(insurancePrice.pricePerSession);
    const eq = equipmentList.find(e => e.id === eqId);
    if (eq) return parseFloat(eq.basePricePerSession);
    return 0;
  };

  const price = useMemo(() => {
    const base = getBasePrice();
    let equipTotal = 0;
    selectedEquipmentIds.forEach(eqId => {
      equipTotal += getEquipmentPrice(eqId);
    });
    return base + equipTotal;
  }, [selectedInsurancePlanId, selectedEquipmentIds, insurancePlansList, equipmentList, insuranceEquipmentPricing, pricingConfig]);

  const activeSpots = parkingSpots.filter(s => s.isActive === 1);

  const getAvailableSpotsForSlot = (dateStr: string, time: string): ParkingSpot[] => {
    if (!dateStr || !time) return activeSpots;
    const occupiedSpotIds = parkingReservations
      .filter(r => r.date === dateStr && r.time === time && r.status === 'reserved')
      .map(r => r.spotId);
    return activeSpots.filter(s => !occupiedSpotIds.includes(s.id));
  };

  const isTimeOutsideAvailability = (dateStr: string, time: string): boolean => {
    if (!therapistId || therapistAvailability.length === 0) return false;
    const date = new Date(dateStr + 'T12:00:00');
    const dayOfWeek = date.getDay() === 0 ? 7 : date.getDay();
    const dayAvail = therapistAvailability.find(a => a.dayOfWeek === dayOfWeek);
    if (!dayAvail) return true;
    return time < dayAvail.startTime || time >= dayAvail.endTime;
  };

  const createMultipleAppointmentsMutation = useMutation({
    mutationFn: async (appointments: InsertAppointment[]) => {
      const result = await apiRequest('POST', '/api/appointments/bulk', appointments);
      const created = await result.json();

      if (wantParking && Object.keys(parkingByDate).length > 0) {
        const createdAppointments = Array.isArray(created) ? created : [];
        for (const apt of createdAppointments) {
          const spotId = parkingByDate[apt.date];
          if (spotId) {
            try {
              await apiRequest('POST', '/api/parking-reservations', {
                spotId,
                appointmentId: apt.id,
                patientId: apt.patientId,
                date: apt.date,
                time: apt.time,
              });
            } catch (e) {
              console.error('Failed to create parking reservation:', e);
            }
          }
        }
        queryClient.invalidateQueries({ queryKey: ['/api/parking-reservations'] });
      }

      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      const parkingCount = Object.keys(parkingByDate).length;
      toast({
        title: "Citas agendadas",
        description: `${selectedDates.length} citas agendadas exitosamente${wantParking && parkingCount > 0 ? ` con ${parkingCount} estacionamiento${parkingCount !== 1 ? 's' : ''}` : ''}`,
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
    setTherapistId('');
    setSelectedDates([]);
    setTimesByDate({});
    setWantParking(false);
    setParkingByDate({});
    setSelectedInsurancePlanId('');
    setSelectedEquipmentIds([]);
    setStep('patient');
    setOpen(false);
  };

  const getAppointmentsForDate = (date: Date): Appointment[] => {
    const dateStr = date.toISOString().split('T')[0];
    return existingAppointments.filter(apt => apt.date === dateStr);
  };

  const selectedPatient = patients.find(p => p.id === patientId);
  const isExclusive = selectedPatient?.requiresExclusiveSlot === 1;

  const toggleExclusiveMutation = useMutation({
    mutationFn: async ({ pid, exclusive }: { pid: string; exclusive: boolean }) => {
      return await apiRequest('PATCH', `/api/patients/${pid}`, {
        requiresExclusiveSlot: exclusive ? 1 : 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
      setTimesByDate({});
    },
  });

  const getOccupiedTimes = (date: Date): Set<string> => {
    const dateStr = date.toISOString().split('T')[0];
    const appointments = existingAppointments.filter(
      apt => apt.date === dateStr && apt.therapistId === therapistId && apt.status !== 'cancelled' && apt.status !== 'rescheduled'
    );
    const countByTime: Record<string, number> = {};
    const exclusiveByTime: Record<string, boolean> = {};
    appointments.forEach(apt => {
      countByTime[apt.time] = (countByTime[apt.time] || 0) + 1;
      if (isPatientExclusive(apt.patientId, patients)) {
        exclusiveByTime[apt.time] = true;
      }
    });
    const occupied = new Set<string>();
    Object.entries(countByTime).forEach(([time, count]) => {
      const threshold = (isExclusive || exclusiveByTime[time]) ? 1 : 2;
      if (count >= threshold) occupied.add(time);
    });
    return occupied;
  };

  const isTimeAvailable = (date: Date, time: string): boolean => {
    const occupiedTimes = getOccupiedTimes(date);
    return !occupiedTimes.has(time);
  };

  const handleDateSelect = (dates: Date[] | undefined) => {
    if (dates) {
      setSelectedDates(dates);
      const newTimesByDate = { ...timesByDate };
      dates.forEach(date => {
        const dateStr = formatDateKey(date);
        if (!newTimesByDate[dateStr]) {
          newTimesByDate[dateStr] = '';
        }
      });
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
    return patientId && therapistId && selectedDates.length > 0;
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
        therapistId,
        date: date.toISOString().split('T')[0],
        time: timesByDate[dateStr],
        price: price.toString(),
        status: 'scheduled' as const,
        equipmentIds: selectedEquipmentIds.length > 0 ? selectedEquipmentIds : null,
        insurancePlanId: selectedInsurancePlanId || null,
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

  const selectedTherapist = therapists.find(t => t.id === therapistId);

  const renderFooterButtons = () => {
    if (step === 'patient') {
      return (
        <>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={() => setStep('dates')}
            disabled={!patientId || !therapistId}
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

  const modifiers = {
    hasAppointments: (date: Date) => {
      const appointments = getAppointmentsForDate(date);
      return appointments.length > 0;
    },
    fullyBooked: (date: Date) => {
      const appointments = getAppointmentsForDate(date);
      return appointments.length >= 10;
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
            {step === 'patient' && 'Paso 1: Selecciona el paciente y terapeuta'}
            {step === 'dates' && 'Paso 2: Selecciona las fechas en el calendario'}
            {step === 'times' && 'Paso 3: Asigna horarios para cada fecha'}
            {step === 'review' && 'Paso 4: Revisa y confirma'}
          </p>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto mt-4">
          <div className="space-y-6 px-1">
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
                {patientId && (
                  <div className="flex items-center gap-2 mt-1">
                    <Checkbox
                      id="exclusiveSlotMulti"
                      checked={isExclusive}
                      onCheckedChange={(checked) => {
                        toggleExclusiveMutation.mutate({
                          pid: patientId,
                          exclusive: !!checked,
                        });
                      }}
                      disabled={toggleExclusiveMutation.isPending}
                      data-testid="checkbox-exclusive-slot-multi"
                    />
                    <Label htmlFor="exclusiveSlotMulti" className="text-xs flex items-center gap-1 cursor-pointer text-muted-foreground">
                      <ShieldCheck className="h-3 w-3" />
                      Atención exclusiva (ocupa los 2 espacios)
                    </Label>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="therapist" className="text-base font-semibold">Terapeuta</Label>
                <Select value={therapistId} onValueChange={setTherapistId}>
                  <SelectTrigger className="h-12" data-testid="select-therapist">
                    <SelectValue placeholder="Seleccionar terapeuta" />
                  </SelectTrigger>
                  <SelectContent>
                    {therapists.map(therapist => (
                      <SelectItem key={therapist.id} value={therapist.id}>
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: therapist.color }}
                          />
                          {therapist.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-base font-semibold flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Seguro / Convenio
                </Label>
                <Select
                  value={selectedInsurancePlanId || 'none'}
                  onValueChange={(val) => setSelectedInsurancePlanId(val === 'none' ? '' : val)}
                >
                  <SelectTrigger className="h-12" data-testid="select-insurance-plan-multiple">
                    <SelectValue placeholder="Sin seguro" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin seguro</SelectItem>
                    {activeInsurancePlans.map((plan: InsurancePlan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name}
                        {plan.individualSessionPrice && (
                          <span className="ml-2 text-muted-foreground">
                            (S/{parseFloat(plan.individualSessionPrice).toFixed(2)})
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {activeEquipment.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-base font-semibold flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    Equipos / Agentes
                  </Label>
                  <div className="border rounded-lg p-3 space-y-2" data-testid="equipment-selection-multiple">
                    {activeEquipment.map((eq: Equipment) => {
                      const insurancePrice = insuranceEquipmentPricing.find(iep => iep.equipmentId === eq.id);
                      const displayPrice = insurancePrice
                        ? parseFloat(insurancePrice.pricePerSession)
                        : parseFloat(eq.basePricePerSession);
                      const isChecked = selectedEquipmentIds.includes(eq.id);

                      return (
                        <div key={eq.id} className="flex items-center gap-3 p-2 rounded-lg hover-elevate">
                          <Checkbox
                            id={`eq-multi-${eq.id}`}
                            checked={isChecked}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedEquipmentIds(prev => [...prev, eq.id]);
                              } else {
                                setSelectedEquipmentIds(prev => prev.filter(id => id !== eq.id));
                              }
                            }}
                            data-testid={`checkbox-equipment-${eq.id}`}
                          />
                          <Label
                            htmlFor={`eq-multi-${eq.id}`}
                            className="flex-1 flex items-center justify-between cursor-pointer text-sm"
                          >
                            <span>{eq.name}</span>
                            <span className="text-muted-foreground">S/{displayPrice.toFixed(2)}/sesión</span>
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <Card className="bg-primary/5 border-primary/20" data-testid="price-breakdown-multiple">
                <CardContent className="pt-4 space-y-2">
                  <Label className="text-base font-semibold">Precio por sesión</Label>
                  {(() => {
                    const selectedPlan = insurancePlansList.find(p => p.id === selectedInsurancePlanId);
                    const basePrice = selectedPlan?.individualSessionPrice
                      ? parseFloat(selectedPlan.individualSessionPrice)
                      : (pricingConfig?.individualSessionPrice ? parseFloat(pricingConfig.individualSessionPrice) : 150);
                    let equipTotal = 0;
                    selectedEquipmentIds.forEach(eqId => {
                      const insurancePrice = insuranceEquipmentPricing.find(iep => iep.equipmentId === eqId);
                      if (insurancePrice) {
                        equipTotal += parseFloat(insurancePrice.pricePerSession);
                      } else {
                        const eq = equipmentList.find(e => e.id === eqId);
                        if (eq) equipTotal += parseFloat(eq.basePricePerSession);
                      }
                    });
                    return (
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Sesión base {selectedPlan ? `(${selectedPlan.name})` : ''}
                          </span>
                          <span>S/{basePrice.toFixed(2)}</span>
                        </div>
                        {selectedEquipmentIds.length > 0 && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Equipos ({selectedEquipmentIds.length})</span>
                            <span>S/{equipTotal.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold border-t pt-1 mt-1 text-base">
                          <span>Total por sesión</span>
                          <span className="text-primary">S/{price.toFixed(2)}</span>
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </div>
          )}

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

          {step === 'times' && (
            <div className="space-y-6">
              <Alert>
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  Asigna un horario para cada fecha. Los horarios ocupados por el terapeuta seleccionado aparecerán deshabilitados.
                </AlertDescription>
              </Alert>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {selectedDates.sort((a, b) => a.getTime() - b.getTime()).map((date, idx) => {
                  const dateStr = formatDateKey(date);
                  const occupiedTimes = getOccupiedTimes(date);
                  const daySlots = getTimeSlotsForDate(dateStr);
                  const availableSlots = daySlots.filter(time => !occupiedTimes.has(time) && !isTimeOutsideAvailability(dateStr, time));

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
                            {daySlots.map(time => {
                              const isOccupied = occupiedTimes.has(time);
                              const outsideAvail = isTimeOutsideAvailability(dateStr, time);
                              const isDisabled = isOccupied || outsideAvail;
                              return (
                                <SelectItem 
                                  key={time} 
                                  value={time}
                                  disabled={isDisabled}
                                >
                                  {time} {outsideAvail ? '(Fuera de horario)' : isOccupied ? '(Lleno - 2/2)' : ''}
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
                  <div>
                    <Label className="text-base font-semibold">Terapeuta</Label>
                    <div className="flex items-center gap-2 mt-1">
                      {selectedTherapist && (
                        <>
                          <span
                            className="inline-block w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: selectedTherapist.color }}
                          />
                          <p className="text-lg">{selectedTherapist.name}</p>
                        </>
                      )}
                    </div>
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

              {activeSpots.length > 0 && (
                <Card>
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id="wantParkingMulti"
                        checked={wantParking}
                        onCheckedChange={(checked) => {
                          setWantParking(!!checked);
                          if (!checked) setParkingByDate({});
                        }}
                        data-testid="checkbox-parking-multi"
                      />
                      <Label htmlFor="wantParkingMulti" className="flex items-center gap-2 cursor-pointer">
                        <Car className="h-4 w-4" />
                        Reservar estacionamiento
                      </Label>
                    </div>

                    {wantParking && (
                      <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-3 bg-muted/30">
                        {selectedDates.sort((a, b) => a.getTime() - b.getTime()).map((date, idx) => {
                          const dateStr = formatDateKey(date);
                          const time = timesByDate[dateStr];
                          const availableSpots = getAvailableSpotsForSlot(dateStr, time);

                          return (
                            <div key={idx} className="flex items-center justify-between gap-2 p-2 border rounded-lg" data-testid={`parking-date-${idx}`}>
                              <span className="text-sm font-medium min-w-0 truncate">{formatDate(date)}</span>
                              {availableSpots.length > 0 ? (
                                <Select
                                  value={parkingByDate[dateStr] || ''}
                                  onValueChange={(val) => {
                                    setParkingByDate(prev => {
                                      if (val === 'none') {
                                        const next = { ...prev };
                                        delete next[dateStr];
                                        return next;
                                      }
                                      return { ...prev, [dateStr]: val };
                                    });
                                  }}
                                >
                                  <SelectTrigger className="w-40" data-testid={`select-parking-spot-${idx}`}>
                                    <SelectValue placeholder="Sin estac." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="none">Sin estac.</SelectItem>
                                    {availableSpots.map(spot => (
                                      <SelectItem key={spot.id} value={spot.id}>
                                        {spot.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <Badge variant="secondary">Sin disponibilidad</Badge>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <Card className="bg-primary/5 border-primary/20" data-testid="review-summary-card">
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Paciente:</span>
                      <span className="font-semibold">{selectedPatient?.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Terapeuta:</span>
                      <span className="font-semibold">{selectedTherapist?.name}</span>
                    </div>
                    {selectedInsurancePlanId && (
                      <div className="flex justify-between text-sm" data-testid="review-insurance-plan">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          Seguro/Convenio:
                        </span>
                        <span className="font-semibold">
                          {insurancePlansList.find(p => p.id === selectedInsurancePlanId)?.name}
                        </span>
                      </div>
                    )}
                    {selectedEquipmentIds.length > 0 && (
                      <div className="flex justify-between text-sm" data-testid="review-equipment">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Zap className="h-3 w-3" />
                          Equipos:
                        </span>
                        <span className="font-semibold">
                          {selectedEquipmentIds.map(eqId => equipmentList.find(e => e.id === eqId)?.name).filter(Boolean).join(', ')}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total de citas:</span>
                      <span className="font-semibold">{selectedDates.length}</span>
                    </div>
                    {(() => {
                      const selectedPlan = insurancePlansList.find(p => p.id === selectedInsurancePlanId);
                      const basePrice = selectedPlan?.individualSessionPrice
                        ? parseFloat(selectedPlan.individualSessionPrice)
                        : (pricingConfig?.individualSessionPrice ? parseFloat(pricingConfig.individualSessionPrice) : 150);
                      let equipTotal = 0;
                      selectedEquipmentIds.forEach(eqId => {
                        const insPrice = insuranceEquipmentPricing.find(iep => iep.equipmentId === eqId);
                        if (insPrice) {
                          equipTotal += parseFloat(insPrice.pricePerSession);
                        } else {
                          const eq = equipmentList.find(e => e.id === eqId);
                          if (eq) equipTotal += parseFloat(eq.basePricePerSession);
                        }
                      });
                      return (
                        <>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Sesión base:</span>
                            <span className="font-semibold">S/{basePrice.toFixed(2)}</span>
                          </div>
                          {equipTotal > 0 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Equipos:</span>
                              <span className="font-semibold">S/{equipTotal.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Precio por cita:</span>
                            <span className="font-semibold">S/{price.toFixed(2)}</span>
                          </div>
                        </>
                      );
                    })()}
                    {wantParking && Object.keys(parkingByDate).length > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Estacionamientos:</span>
                        <span className="font-semibold flex items-center gap-1">
                          <Car className="h-3 w-3" />
                          {Object.keys(parkingByDate).length}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold border-t pt-2 mt-2">
                      <span>Total:</span>
                      <span className="text-primary">S/{(price * selectedDates.length).toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          </div>
        </div>

        <div className="flex justify-between gap-3 pt-4 px-6 pb-6 border-t bg-background">
          {renderFooterButtons()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
