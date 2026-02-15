import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, ChevronRight, Clock, Stethoscope, Plus } from "lucide-react";
import type { MedicalProfessional, MedicalAvailability, MedicalAppointment, Patient } from '@shared/schema';

const SLOT_DURATION = 15;

function generateTimeSlotsForRange(startTime: string, endTime: string): string[] {
  const slots: string[] = [];
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  let currentMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  while (currentMinutes + SLOT_DURATION <= endMinutes) {
    const h = Math.floor(currentMinutes / 60);
    const m = currentMinutes % 60;
    slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    currentMinutes += SLOT_DURATION;
  }
  return slots;
}

function getWeekDates(baseDate: Date): Date[] {
  const dates: Date[] = [];
  const day = baseDate.getDay();
  const monday = new Date(baseDate);
  monday.setDate(baseDate.getDate() - (day === 0 ? 6 : day - 1));
  for (let i = 0; i < 6; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.push(d);
  }
  return dates;
}

function formatDateStr(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTimeRange(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const endMinutes = h * 60 + m + SLOT_DURATION;
  const endH = Math.floor(endMinutes / 60);
  const endM = endMinutes % 60;
  return `${time} - ${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
}

const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function MedicalScheduleView() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addForm, setAddForm] = useState({ patientId: '', professionalId: '', date: '', time: '' });
  const { toast } = useToast();

  const { data: professionals = [] } = useQuery<MedicalProfessional[]>({
    queryKey: ['/api/medical-professionals'],
  });

  const { data: allAvailability = {} } = useQuery<Record<string, MedicalAvailability[]>>({
    queryKey: ['/api/medical-availability'],
  });

  const { data: medAppointments = [] } = useQuery<MedicalAppointment[]>({
    queryKey: ['/api/medical-appointments'],
  });

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  const createMedAppMutation = useMutation({
    mutationFn: (data: any) => apiRequest('POST', '/api/medical-appointments', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/medical-appointments'] });
      setShowAddDialog(false);
      setAddForm({ patientId: '', professionalId: '', date: '', time: '' });
      toast({ title: "Cita médica agendada" });
    },
    onError: () => {
      toast({ title: "Error al crear cita", variant: "destructive" });
    },
  });

  const activeProfessionals = useMemo(
    () => professionals.filter(p => p.isActive === 1),
    [professionals]
  );

  const baseDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + weekOffset * 7);
    return d;
  }, [weekOffset]);

  const weekDates = useMemo(() => getWeekDates(baseDate), [baseDate]);

  const patientMap = useMemo(() => {
    const map: Record<string, string> = {};
    patients.forEach(p => { map[p.id] = p.name; });
    return map;
  }, [patients]);

  const appointmentMap = useMemo(() => {
    const map: Record<string, MedicalAppointment[]> = {};
    medAppointments.filter(a => a.status !== 'cancelled').forEach(a => {
      const key = `${a.date}_${a.time}_${a.professionalId}`;
      if (!map[key]) map[key] = [];
      map[key].push(a);
    });
    return map;
  }, [medAppointments]);

  const allTimeSlots = useMemo(() => {
    const slotSet = new Set<string>();
    Object.values(allAvailability).flat().forEach(av => {
      generateTimeSlotsForRange(av.startTime, av.endTime).forEach(s => slotSet.add(s));
    });
    return Array.from(slotSet).sort();
  }, [allAvailability]);

  const getAvailabilityForDay = (professionalId: string, dayOfWeek: number): MedicalAvailability | undefined => {
    return (allAvailability[professionalId] || []).find(a => a.dayOfWeek === dayOfWeek);
  };

  const isSlotInAvailability = (time: string, availability: MedicalAvailability | undefined): boolean => {
    if (!availability) return false;
    const slots = generateTimeSlotsForRange(availability.startTime, availability.endTime);
    return slots.includes(time);
  };

  const weekStartStr = weekDates[0].toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const weekEndStr = weekDates[weekDates.length - 1].toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <CardTitle className="text-xl font-medium" data-testid="text-medical-title">
            Horario Médicos
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="outline" onClick={() => setWeekOffset(w => w - 1)} data-testid="button-medical-prev-week">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={() => setWeekOffset(0)} data-testid="button-medical-current-week">
              Hoy
            </Button>
            <Button size="icon" variant="outline" onClick={() => setWeekOffset(w => w + 1)} data-testid="button-medical-next-week">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <span className="text-sm text-muted-foreground">{weekStartStr} - {weekEndStr}</span>
        </div>
        <Button onClick={() => setShowAddDialog(true)} data-testid="button-add-medical-appointment">
          <Plus className="h-4 w-4 mr-2" />
          Nueva Cita Médica
        </Button>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        {activeProfessionals.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Stethoscope className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No hay profesionales médicos registrados</p>
            <p className="text-sm text-muted-foreground mt-1">Agrega profesionales en Configuración</p>
          </div>
        ) : allTimeSlots.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No hay horarios configurados</p>
            <p className="text-sm text-muted-foreground mt-1">Configura los horarios de atención en Configuración</p>
          </div>
        ) : (
          <div className="min-w-[800px]">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-card border-b border-r p-2 w-24 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 mx-auto" />
                  </th>
                  {weekDates.map((date, dayIdx) => {
                    const dateStr = formatDateStr(date);
                    const isToday = formatDateStr(new Date()) === dateStr;
                    return (
                      <th key={dayIdx} className={`border-b border-r p-2 text-center ${isToday ? 'bg-primary/5' : ''}`}>
                        <div className="font-semibold text-sm">{dayNames[dayIdx]}</div>
                        <div className={`text-xs ${isToday ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                          {date.getDate()}/{date.getMonth() + 1}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {allTimeSlots.map((time, slotIdx) => (
                  <tr key={time} className={slotIdx % 2 === 0 ? '' : 'bg-muted/20'}>
                    <td className="sticky left-0 z-10 bg-card border-r border-b p-1 text-xs text-muted-foreground text-center font-mono whitespace-nowrap align-top pt-2">
                      {formatTimeRange(time)}
                    </td>
                    {weekDates.map((date, dayIdx) => {
                      const dateStr = formatDateStr(date);
                      const dayOfWeek = dayIdx + 1;
                      const isToday = formatDateStr(new Date()) === dateStr;
                      const hasAnyAvailability = activeProfessionals.some(p =>
                        isSlotInAvailability(time, getAvailabilityForDay(p.id, dayOfWeek))
                      );

                      if (!hasAnyAvailability) {
                        return <td key={dayIdx} className="border-r border-b bg-muted/40 p-1" />;
                      }

                      return (
                        <td key={dayIdx} className={`border-r border-b p-1 align-top ${isToday ? 'bg-primary/5' : ''}`}>
                          <div className="space-y-0.5">
                            {activeProfessionals.map(prof => {
                              const availability = getAvailabilityForDay(prof.id, dayOfWeek);
                              const isAvailable = isSlotInAvailability(time, availability);
                              if (!isAvailable) return null;

                              const appts = appointmentMap[`${dateStr}_${time}_${prof.id}`] || [];
                              if (appts.length > 0) {
                                return appts.map((apt, i) => {
                                  const pName = patientMap[apt.patientId] || '?';
                                  return (
                                    <div
                                      key={`${prof.id}-${i}`}
                                      className="w-full rounded-md px-1.5 py-0.5 text-xs flex items-center gap-1.5 min-h-[22px]"
                                      style={{ backgroundColor: prof.color + '20', borderLeft: `3px solid ${prof.color}` }}
                                      data-testid={`medical-slot-occupied-${dateStr}-${time}-${prof.id}`}
                                    >
                                      <span className="font-semibold truncate" style={{ color: prof.color }}>{pName.split(' ')[0]}</span>
                                      {apt.status === 'completed' && <span className="text-[9px] text-muted-foreground shrink-0">✓</span>}
                                    </div>
                                  );
                                });
                              }

                              return (
                                <div
                                  key={prof.id}
                                  className="w-full rounded-md px-1.5 py-0.5 text-xs flex items-center gap-1.5 min-h-[22px] border border-dashed"
                                  style={{ borderColor: prof.color + '40' }}
                                  data-testid={`medical-slot-available-${dateStr}-${time}-${prof.id}`}
                                >
                                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: prof.color }} />
                                  <span className="truncate text-muted-foreground">{prof.name.split(' ').slice(-1)[0]}</span>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeProfessionals.length > 0 && (
          <div className="flex items-center gap-4 p-3 border-t bg-muted/30 flex-wrap">
            {activeProfessionals.map(p => (
              <div key={p.id} className="flex items-center gap-1.5 text-xs">
                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                <span className="text-muted-foreground">{p.name}</span>
                <Badge variant="outline" className="text-[10px]">{p.role === 'doctor' ? 'Doctor' : 'Licenciado'}</Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Cita Médica</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Paciente</Label>
              <Select value={addForm.patientId} onValueChange={v => setAddForm(prev => ({ ...prev, patientId: v }))}>
                <SelectTrigger data-testid="select-medical-patient">
                  <SelectValue placeholder="Seleccionar paciente" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Profesional</Label>
              <Select value={addForm.professionalId} onValueChange={v => setAddForm(prev => ({ ...prev, professionalId: v, time: '' }))}>
                <SelectTrigger data-testid="select-medical-professional">
                  <SelectValue placeholder="Seleccionar profesional" />
                </SelectTrigger>
                <SelectContent>
                  {activeProfessionals.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                        {p.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Fecha</Label>
              <Input
                type="date"
                value={addForm.date}
                onChange={e => setAddForm(prev => ({ ...prev, date: e.target.value, time: '' }))}
                data-testid="input-medical-date"
              />
            </div>
            {addForm.professionalId && addForm.date && (() => {
              const date = new Date(addForm.date + 'T12:00:00');
              const dow = date.getDay();
              const dayOfWeek = dow === 0 ? 7 : dow;
              const av = getAvailabilityForDay(addForm.professionalId, dayOfWeek);
              const slots = av ? generateTimeSlotsForRange(av.startTime, av.endTime) : [];
              return (
                <div className="space-y-2">
                  <Label>Horario {slots.length === 0 && '(No disponible este día)'}</Label>
                  <Select value={addForm.time} onValueChange={v => setAddForm(prev => ({ ...prev, time: v }))} disabled={slots.length === 0}>
                    <SelectTrigger data-testid="select-medical-time">
                      <SelectValue placeholder={slots.length === 0 ? 'Sin disponibilidad' : 'Seleccionar hora'} />
                    </SelectTrigger>
                    <SelectContent>
                      {slots.map(s => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              );
            })()}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={() => {
                if (!addForm.patientId || !addForm.professionalId || !addForm.date || !addForm.time) {
                  toast({ title: "Completa todos los campos", variant: "destructive" });
                  return;
                }
                createMedAppMutation.mutate(addForm);
              }}
              disabled={createMedAppMutation.isPending}
              data-testid="button-save-medical-appointment"
            >
              {createMedAppMutation.isPending ? "Guardando..." : "Agendar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
