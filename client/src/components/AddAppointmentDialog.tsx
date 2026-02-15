import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { CalendarPlus, Car, ShieldCheck, Shield, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Patient, InsertAppointment, Therapist, Appointment, ParkingSpot, ParkingReservation, TherapistAvailability, Equipment, InsurancePlan, InsuranceEquipmentPricing, PricingConfig } from '@shared/schema';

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

export default function AddAppointmentDialog() {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    patientId: '',
    therapistId: '',
    date: '',
    time: '',
  });
  const [wantParking, setWantParking] = useState(false);
  const [selectedSpotId, setSelectedSpotId] = useState('');
  const [selectedInsurancePlanId, setSelectedInsurancePlanId] = useState('');
  const [selectedEquipmentIds, setSelectedEquipmentIds] = useState<string[]>([]);
  const { toast } = useToast();

  const { data: patients = [], isLoading: patientsLoading } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
    enabled: open,
    staleTime: 0,
  });

  const { data: therapists = [], isLoading: therapistsLoading } = useQuery<Therapist[]>({
    queryKey: ['/api/therapists'],
    enabled: open,
    staleTime: 0,
  });

  const { data: existingAppointments = [] } = useQuery<Appointment[]>({
    queryKey: ['/api/appointments'],
    enabled: open,
  });

  const { data: parkingSpots = [] } = useQuery<ParkingSpot[]>({
    queryKey: ['/api/parking-spots'],
    enabled: open,
  });

  const { data: therapistAvailability = [] } = useQuery<TherapistAvailability[]>({
    queryKey: ['/api/therapist-availability', formData.therapistId],
    enabled: open && !!formData.therapistId,
  });

  const { data: parkingReservations = [] } = useQuery<ParkingReservation[]>({
    queryKey: ['/api/parking-reservations'],
    enabled: open && wantParking,
  });

  const { data: equipmentList = [] } = useQuery<Equipment[]>({
    queryKey: ['/api/equipment'],
    enabled: open,
  });

  const { data: insurancePlansList = [] } = useQuery<InsurancePlan[]>({
    queryKey: ['/api/insurance-plans'],
    enabled: open,
  });

  const { data: pricingConfig } = useQuery<PricingConfig>({
    queryKey: ['/api/pricing-config'],
    enabled: open,
  });

  const { data: insuranceEquipmentPricing = [] } = useQuery<InsuranceEquipmentPricing[]>({
    queryKey: ['/api/insurance-equipment-pricing', selectedInsurancePlanId],
    enabled: open && !!selectedInsurancePlanId,
  });

  const activeSpots = parkingSpots.filter(s => s.isActive === 1);
  const activeEquipment = equipmentList.filter(e => e.isActive === 1);
  const activeInsurancePlans = insurancePlansList.filter(p => p.isActive === 1);

  const getAvailableSpots = () => {
    if (!formData.date || !formData.time) return activeSpots;
    const occupiedSpotIds = parkingReservations
      .filter(r => r.date === formData.date && r.time === formData.time && r.status !== 'cancelled')
      .map(r => r.spotId);
    return activeSpots.filter(s => !occupiedSpotIds.includes(s.id));
  };

  useEffect(() => {
    setSelectedSpotId('');
  }, [formData.date, formData.time]);

  const getEquipmentPrice = (eqId: string): number => {
    const insurancePrice = insuranceEquipmentPricing.find(iep => iep.equipmentId === eqId);
    if (insurancePrice) return parseFloat(insurancePrice.pricePerSession);
    const eq = equipmentList.find(e => e.id === eqId);
    if (eq) return parseFloat(eq.basePricePerSession);
    return 0;
  };

  const getBasePrice = (): number => {
    const selectedPlan = insurancePlansList.find(p => p.id === selectedInsurancePlanId);
    return selectedPlan?.individualSessionPrice
      ? parseFloat(selectedPlan.individualSessionPrice)
      : (pricingConfig?.individualSessionPrice ? parseFloat(pricingConfig.individualSessionPrice) : 150);
  };

  const calculatedPrice = useMemo(() => {
    const base = getBasePrice();
    let equipTotal = 0;
    selectedEquipmentIds.forEach(eqId => {
      equipTotal += getEquipmentPrice(eqId);
    });
    return base + equipTotal;
  }, [selectedInsurancePlanId, selectedEquipmentIds, insurancePlansList, equipmentList, insuranceEquipmentPricing, pricingConfig]);

  const selectedPatient = patients.find(p => p.id === formData.patientId);
  const isExclusive = selectedPatient?.requiresExclusiveSlot === 1;

  const toggleExclusiveMutation = useMutation({
    mutationFn: async ({ patientId, exclusive }: { patientId: string; exclusive: boolean }) => {
      return await apiRequest('PATCH', `/api/patients/${patientId}`, {
        requiresExclusiveSlot: exclusive ? 1 : 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
      setFormData(prev => ({ ...prev, time: '' }));
    },
  });

  const isTimeOutsideAvailability = (time: string): boolean => {
    if (!formData.therapistId || !formData.date || therapistAvailability.length === 0) return false;
    const date = new Date(formData.date + 'T12:00:00');
    const dayOfWeek = date.getDay() === 0 ? 7 : date.getDay();
    const dayAvail = therapistAvailability.find(a => a.dayOfWeek === dayOfWeek);
    if (!dayAvail) return true;
    return time < dayAvail.startTime || time >= dayAvail.endTime;
  };

  const isTimeOccupied = (time: string): boolean => {
    if (!formData.therapistId || !formData.date) return false;
    const slotAppointments = existingAppointments.filter(
      apt => apt.therapistId === formData.therapistId && apt.date === formData.date && apt.time === time && apt.status !== 'cancelled' && apt.status !== 'rescheduled'
    );
    const count = slotAppointments.length;
    const hasExistingExclusive = slotAppointments.some(apt => {
      const p = patients.find(pt => pt.id === apt.patientId);
      return p?.requiresExclusiveSlot === 1;
    });
    if (isExclusive || hasExistingExclusive) return count >= 1;
    return count >= 2;
  };

  const createAppointmentMutation = useMutation({
    mutationFn: async (data: InsertAppointment) => {
      const res = await apiRequest('POST', '/api/appointments', data);
      return res;
    },
    onSuccess: async (response) => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });

      if (wantParking && selectedSpotId) {
        try {
          const appointmentData = await response.json();
          await apiRequest('POST', '/api/parking-reservations', {
            spotId: selectedSpotId,
            patientId: formData.patientId,
            appointmentId: appointmentData.id,
            date: formData.date,
            time: formData.time,
          });
          queryClient.invalidateQueries({ queryKey: ['/api/parking-reservations'] });
          toast({
            title: "Cita agendada con estacionamiento",
            description: "La cita y la reserva de estacionamiento han sido creadas",
          });
        } catch {
          toast({
            title: "Cita agendada",
            description: "La cita fue creada pero no se pudo reservar el estacionamiento",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Cita agendada",
          description: "La cita ha sido creada exitosamente",
        });
      }

      setFormData({ patientId: '', therapistId: '', date: '', time: '' });
      setWantParking(false);
      setSelectedSpotId('');
      setSelectedInsurancePlanId('');
      setSelectedEquipmentIds([]);
      setOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear la cita",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.patientId || !formData.therapistId || !formData.date || !formData.time) {
      toast({
        title: "Error",
        description: "Por favor completa todos los campos",
        variant: "destructive",
      });
      return;
    }

    if (wantParking && !selectedSpotId) {
      toast({
        title: "Error",
        description: "Selecciona un estacionamiento o desmarca la opción",
        variant: "destructive",
      });
      return;
    }

    createAppointmentMutation.mutate({
      patientId: formData.patientId,
      therapistId: formData.therapistId,
      date: formData.date,
      time: formData.time,
      price: calculatedPrice.toString(),
      status: 'scheduled',
      equipmentIds: selectedEquipmentIds.length > 0 ? selectedEquipmentIds : null,
      insurancePlanId: selectedInsurancePlanId || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-add-appointment">
          <CalendarPlus className="h-4 w-4 mr-2" />
          Nueva Cita
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Agendar Nueva Cita</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="patient">Paciente</Label>
            <Select
              value={formData.patientId}
              onValueChange={(value) => setFormData({ ...formData, patientId: value, time: '' })}
            >
              <SelectTrigger data-testid="select-patient">
                <SelectValue placeholder={patientsLoading ? "Cargando..." : "Seleccionar paciente"} />
              </SelectTrigger>
              <SelectContent>
                {patientsLoading ? (
                  <div className="p-2 text-sm text-muted-foreground">Cargando pacientes...</div>
                ) : patients.length === 0 ? (
                  <div className="p-2 text-sm text-muted-foreground">No hay pacientes registrados</div>
                ) : (
                  patients.map(patient => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {formData.patientId && (
              <div className="flex items-center gap-2 mt-1">
                <Checkbox
                  id="exclusiveSlot"
                  checked={isExclusive}
                  onCheckedChange={(checked) => {
                    toggleExclusiveMutation.mutate({
                      patientId: formData.patientId,
                      exclusive: !!checked,
                    });
                  }}
                  disabled={toggleExclusiveMutation.isPending}
                  data-testid="checkbox-exclusive-slot"
                />
                <Label htmlFor="exclusiveSlot" className="text-xs flex items-center gap-1 cursor-pointer text-muted-foreground">
                  <ShieldCheck className="h-3 w-3" />
                  Atención exclusiva (ocupa los 2 espacios)
                </Label>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="therapist">Terapeuta</Label>
            <Select
              value={formData.therapistId}
              onValueChange={(value) => setFormData({ ...formData, therapistId: value, time: '' })}
            >
              <SelectTrigger data-testid="select-therapist">
                <SelectValue placeholder={therapistsLoading ? "Cargando..." : "Seleccionar terapeuta"} />
              </SelectTrigger>
              <SelectContent>
                {therapistsLoading ? (
                  <div className="p-2 text-sm text-muted-foreground">Cargando terapeutas...</div>
                ) : therapists.length === 0 ? (
                  <div className="p-2 text-sm text-muted-foreground">No hay terapeutas registrados</div>
                ) : (
                  therapists.map(therapist => (
                    <SelectItem key={therapist.id} value={therapist.id}>
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: therapist.color }}
                        />
                        {therapist.name}
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Shield className="h-4 w-4" />
              Seguro / Convenio
            </Label>
            <Select
              value={selectedInsurancePlanId || "none"}
              onValueChange={(value) => setSelectedInsurancePlanId(value === "none" ? "" : value)}
            >
              <SelectTrigger data-testid="select-insurance-plan">
                <SelectValue placeholder="Sin seguro" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin seguro</SelectItem>
                {activeInsurancePlans.map(plan => (
                  <SelectItem key={plan.id} value={plan.id} data-testid={`option-insurance-${plan.id}`}>
                    {plan.name}
                    {plan.individualSessionPrice && (
                      <span className="text-muted-foreground ml-1">
                        (S/ {parseFloat(plan.individualSessionPrice).toFixed(2)})
                      </span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {activeEquipment.length > 0 && (
            <div className="space-y-3 border rounded-md p-3" data-testid="section-equipment">
              <Label className="flex items-center gap-1.5">
                <Zap className="h-4 w-4" />
                Equipos / Agentes
              </Label>
              <div className="space-y-2">
                {activeEquipment.map(eq => {
                  const price = getEquipmentPrice(eq.id);
                  const isSelected = selectedEquipmentIds.includes(eq.id);
                  return (
                    <div key={eq.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`eq-${eq.id}`}
                        checked={isSelected}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedEquipmentIds(prev => [...prev, eq.id]);
                          } else {
                            setSelectedEquipmentIds(prev => prev.filter(id => id !== eq.id));
                          }
                        }}
                        data-testid={`checkbox-equipment-${eq.id}`}
                      />
                      <Label htmlFor={`eq-${eq.id}`} className="text-sm cursor-pointer flex items-center gap-1.5 flex-wrap">
                        {eq.name}
                        <span className="text-muted-foreground text-xs">
                          (S/ {price.toFixed(2)} / sesión)
                        </span>
                      </Label>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="date">Fecha</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value, time: '' })}
              required
              data-testid="input-appointment-date"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="time">Hora</Label>
            <Select
              value={formData.time}
              onValueChange={(value) => setFormData({ ...formData, time: value })}
            >
              <SelectTrigger data-testid="select-appointment-time">
                <SelectValue placeholder="Seleccionar hora" />
              </SelectTrigger>
              <SelectContent>
                {getTimeSlotsForDate(formData.date).map(time => {
                  const occupied = isTimeOccupied(time);
                  const outsideAvailability = isTimeOutsideAvailability(time);
                  const disabled = occupied || outsideAvailability;
                  return (
                    <SelectItem key={time} value={time} disabled={disabled}>
                      {time} {outsideAvailability ? '(Fuera de horario)' : occupied ? (isExclusive ? '(Ocupado)' : '(Lleno - 2/2)') : ''}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="border rounded-md p-3 bg-primary/5 space-y-2" data-testid="section-price-breakdown">
            <Label className="text-sm font-medium">Desglose de Precio</Label>
            <div className="space-y-1 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Sesión base</span>
                <span data-testid="text-base-price">S/ {getBasePrice().toFixed(2)}</span>
              </div>
              {selectedEquipmentIds.map(eqId => {
                const eq = equipmentList.find(e => e.id === eqId);
                if (!eq) return null;
                return (
                  <div key={eqId} className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">{eq.name}</span>
                    <span data-testid={`text-equipment-price-${eqId}`}>S/ {getEquipmentPrice(eqId).toFixed(2)}</span>
                  </div>
                );
              })}
              <div className="border-t pt-1 mt-1 flex items-center justify-between gap-2 font-medium">
                <span>Total</span>
                <span data-testid="text-total-price">S/ {calculatedPrice.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {activeSpots.length > 0 && (() => {
            const availableSpots = getAvailableSpots();
            const noSpotsAvailable = !!(formData.date && formData.time && availableSpots.length === 0);
            return (
              <div className="space-y-3 border rounded-md p-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="parking"
                    checked={wantParking}
                    onCheckedChange={(checked) => {
                      setWantParking(!!checked);
                      if (!checked) setSelectedSpotId('');
                    }}
                    disabled={noSpotsAvailable}
                    data-testid="checkbox-parking"
                  />
                  <Label htmlFor="parking" className="flex items-center gap-1.5 cursor-pointer">
                    <Car className="h-4 w-4" />
                    Reservar estacionamiento
                    {noSpotsAvailable && <span className="text-xs text-muted-foreground">(Sin disponibilidad)</span>}
                  </Label>
                </div>
                {wantParking && availableSpots.length > 0 && (
                  <Select value={selectedSpotId} onValueChange={setSelectedSpotId}>
                    <SelectTrigger data-testid="select-parking-spot">
                      <SelectValue placeholder="Seleccionar estacionamiento" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSpots.map(spot => (
                        <SelectItem key={spot.id} value={spot.id}>
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: spot.color }} />
                            {spot.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            );
          })()}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              data-testid="button-submit-appointment"
              disabled={createAppointmentMutation.isPending}
            >
              {createAppointmentMutation.isPending ? 'Agendando...' : 'Agendar Cita'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
