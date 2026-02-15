import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, ChevronRight, Clock, Car, Plus, X, Check, CalendarPlus, Trash2 } from "lucide-react";
import type { ParkingSpot, ParkingReservation, Patient } from '@shared/schema';

const SLOT_DURATION = 40;

function generateTimeSlots(isSaturday: boolean): string[] {
  const slots: string[] = [];
  const startHour = 8;
  const endMinutes = isSaturday ? 12 * 60 + 40 : 20 * 60;
  let currentMinutes = startHour * 60;
  while (currentMinutes < endMinutes) {
    const h = Math.floor(currentMinutes / 60);
    const m = currentMinutes % 60;
    slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    currentMinutes += SLOT_DURATION;
  }
  return slots;
}

const weekdaySlots = generateTimeSlots(false);
const saturdaySlots = generateTimeSlots(true);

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

function getTimeSlotsForDate(dateStr: string): string[] {
  if (!dateStr) return weekdaySlots;
  const date = new Date(dateStr + 'T12:00:00');
  const day = date.getDay();
  if (day === 0) return [];
  if (day === 6) return saturdaySlots;
  return weekdaySlots;
}

function formatDateDisplay(dateStr: string): string {
  const date = new Date(dateStr + 'T12:00:00');
  const dayNamesLong = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return `${dayNamesLong[date.getDay()]} ${date.getDate()}/${date.getMonth() + 1}`;
}

const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

interface DateTimeEntry {
  date: string;
  times: string[];
}

export default function ParkingScheduleView() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [showReserveDialog, setShowReserveDialog] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [spotId, setSpotId] = useState('');
  const [entries, setEntries] = useState<DateTimeEntry[]>([]);
  const [addingDate, setAddingDate] = useState('');
  const [addingTimes, setAddingTimes] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const { data: spots = [] } = useQuery<ParkingSpot[]>({
    queryKey: ['/api/parking-spots'],
  });

  const { data: reservations = [] } = useQuery<ParkingReservation[]>({
    queryKey: ['/api/parking-reservations'],
  });

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  const activeSpots = useMemo(() => spots.filter(s => s.isActive === 1), [spots]);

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

  const reservationMap = useMemo(() => {
    const map: Record<string, ParkingReservation> = {};
    reservations.filter(r => r.status !== 'cancelled').forEach(r => {
      const key = `${r.date}_${r.time}_${r.spotId}`;
      map[key] = r;
    });
    return map;
  }, [reservations]);

  const getOccupiedTimesForSpotAndDate = (sid: string, date: string): Set<string> => {
    const occupied = new Set<string>();
    reservations
      .filter(r => r.spotId === sid && r.date === date && r.status !== 'cancelled')
      .forEach(r => occupied.add(r.time));
    return occupied;
  };

  const availableTimesForAdding = useMemo(() => {
    if (!spotId || !addingDate) return [];
    const slots = getTimeSlotsForDate(addingDate);
    const occupied = getOccupiedTimesForSpotAndDate(spotId, addingDate);
    const alreadySelected = entries.find(e => e.date === addingDate)?.times || [];
    return slots.map(time => ({
      time,
      available: !occupied.has(time),
      alreadyAdded: alreadySelected.includes(time),
    }));
  }, [spotId, addingDate, reservations, entries]);

  const toggleAddingTime = (time: string) => {
    setAddingTimes(prev =>
      prev.includes(time) ? prev.filter(t => t !== time) : [...prev, time].sort()
    );
  };

  const addDateTimes = () => {
    if (!addingDate || addingTimes.length === 0) return;

    setEntries(prev => {
      const existing = prev.find(e => e.date === addingDate);
      if (existing) {
        return prev.map(e =>
          e.date === addingDate
            ? { ...e, times: [...new Set([...e.times, ...addingTimes])].sort() }
            : e
        );
      }
      return [...prev, { date: addingDate, times: [...addingTimes].sort() }].sort((a, b) => a.date.localeCompare(b.date));
    });
    setAddingDate('');
    setAddingTimes([]);
  };

  const removeEntry = (date: string) => {
    setEntries(prev => prev.filter(e => e.date !== date));
  };

  const removeTimeFromEntry = (date: string, time: string) => {
    setEntries(prev =>
      prev
        .map(e => e.date === date ? { ...e, times: e.times.filter(t => t !== time) } : e)
        .filter(e => e.times.length > 0)
    );
  };

  const totalReservations = entries.reduce((sum, e) => sum + e.times.length, 0);

  const handleReserve = async () => {
    if (!patientId || !spotId || totalReservations === 0) {
      toast({ title: "Completa todos los campos y agrega al menos un horario", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    let successCount = 0;
    let errorCount = 0;

    for (const entry of entries) {
      for (const time of entry.times) {
        try {
          await apiRequest('POST', '/api/parking-reservations', {
            spotId,
            patientId,
            date: entry.date,
            time,
          });
          successCount++;
        } catch {
          errorCount++;
        }
      }
    }

    queryClient.invalidateQueries({ queryKey: ['/api/parking-reservations'] });
    setIsSubmitting(false);

    if (errorCount === 0) {
      toast({ title: `${successCount} reserva${successCount > 1 ? 's' : ''} creada${successCount > 1 ? 's' : ''} exitosamente` });
    } else {
      toast({
        title: `${successCount} creada${successCount > 1 ? 's' : ''}, ${errorCount} con error`,
        variant: "destructive",
      });
    }

    setShowReserveDialog(false);
    resetDialog();
  };

  const resetDialog = () => {
    setPatientId('');
    setSpotId('');
    setEntries([]);
    setAddingDate('');
    setAddingTimes([]);
  };

  const openReserveDialog = () => {
    resetDialog();
    setShowReserveDialog(true);
  };

  const weekStartStr = weekDates[0].toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const weekEndStr = weekDates[weekDates.length - 1].toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <CardTitle className="text-xl font-medium" data-testid="text-parking-title">
            Estacionamientos
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="outline" onClick={() => setWeekOffset(w => w - 1)} data-testid="button-parking-prev-week">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={() => setWeekOffset(0)} data-testid="button-parking-current-week">
              Hoy
            </Button>
            <Button size="icon" variant="outline" onClick={() => setWeekOffset(w => w + 1)} data-testid="button-parking-next-week">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <span className="text-sm text-muted-foreground">{weekStartStr} - {weekEndStr}</span>
        </div>
        <Button onClick={openReserveDialog} data-testid="button-reserve-parking">
          <Plus className="h-4 w-4 mr-2" />
          Reservar Estacionamiento
        </Button>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        {activeSpots.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Car className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No hay estacionamientos registrados</p>
            <p className="text-sm text-muted-foreground mt-1">Agrega estacionamientos en Configuración</p>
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
                {weekdaySlots.map((time, slotIdx) => (
                  <tr key={time} className={slotIdx % 2 === 0 ? '' : 'bg-muted/20'}>
                    <td className="sticky left-0 z-10 bg-card border-r border-b p-1 text-xs text-muted-foreground text-center font-mono whitespace-nowrap align-top pt-2">
                      {formatTimeRange(time)}
                    </td>
                    {weekDates.map((date, dayIdx) => {
                      const dateStr = formatDateStr(date);
                      const isSat = dayIdx === 5;
                      const slotsForDay = isSat ? saturdaySlots : weekdaySlots;
                      const isValidSlot = slotsForDay.includes(time);
                      const isToday = formatDateStr(new Date()) === dateStr;

                      if (!isValidSlot) {
                        return <td key={dayIdx} className="border-r border-b bg-muted/40 p-1" />;
                      }

                      return (
                        <td key={dayIdx} className={`border-r border-b p-1 align-top ${isToday ? 'bg-primary/5' : ''}`}>
                          <div className="space-y-0.5">
                            {activeSpots.map(spot => {
                              const reservation = reservationMap[`${dateStr}_${time}_${spot.id}`];

                              if (reservation) {
                                const pName = patientMap[reservation.patientId] || '?';
                                return (
                                  <div
                                    key={spot.id}
                                    className="w-full rounded-md px-1.5 py-0.5 text-xs flex items-center gap-1.5 min-h-[22px]"
                                    style={{ backgroundColor: spot.color + '20', borderLeft: `3px solid ${spot.color}` }}
                                    data-testid={`parking-slot-reserved-${dateStr}-${time}-${spot.id}`}
                                    title={`${spot.name} - ${pName}`}
                                  >
                                    <span className="font-semibold truncate" style={{ color: spot.color }}>{pName.split(' ')[0]}</span>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={spot.id}
                                  className="w-full rounded-md px-1.5 py-0.5 text-xs flex items-center gap-1.5 min-h-[22px] border border-dashed"
                                  style={{ borderColor: spot.color + '40' }}
                                  data-testid={`parking-slot-available-${dateStr}-${time}-${spot.id}`}
                                  title={`${spot.name} - Disponible`}
                                >
                                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: spot.color }} />
                                  <span className="truncate text-muted-foreground">{spot.name.replace('Estacionamiento ', 'E')}</span>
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

        {activeSpots.length > 0 && (
          <div className="flex items-center gap-4 p-3 border-t bg-muted/30 flex-wrap">
            {activeSpots.map(s => (
              <div key={s.id} className="flex items-center gap-1.5 text-xs">
                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                <span className="text-muted-foreground">{s.name}</span>
              </div>
            ))}
            <div className="flex items-center gap-3 ml-auto flex-wrap">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className="w-4 h-3 rounded-sm border border-dashed border-muted-foreground/40" />
                Disponible
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className="w-4 h-3 rounded-sm bg-primary/20" />
                Reservado
              </div>
            </div>
          </div>
        )}
      </CardContent>

      <Dialog open={showReserveDialog} onOpenChange={setShowReserveDialog}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reservar Estacionamiento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Paciente</Label>
                <Select value={patientId} onValueChange={setPatientId}>
                  <SelectTrigger data-testid="select-parking-patient">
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
                <Label>Estacionamiento</Label>
                <Select value={spotId} onValueChange={v => { setSpotId(v); setEntries([]); setAddingTimes([]); }}>
                  <SelectTrigger data-testid="select-parking-spot-reserve">
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeSpots.map(s => (
                      <SelectItem key={s.id} value={s.id}>
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                          {s.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {patientId && spotId && (
              <>
                <div className="border rounded-md p-3 space-y-3">
                  <Label className="flex items-center gap-1.5">
                    <CalendarPlus className="h-4 w-4" />
                    Agregar fecha y horarios
                  </Label>
                  <div className="space-y-2">
                    <Input
                      type="date"
                      value={addingDate}
                      onChange={e => { setAddingDate(e.target.value); setAddingTimes([]); }}
                      data-testid="input-parking-date"
                    />
                  </div>

                  {addingDate && (() => {
                    const slotsForDate = getTimeSlotsForDate(addingDate);
                    if (slotsForDate.length === 0) {
                      return <p className="text-sm text-muted-foreground">Domingos no hay atención</p>;
                    }
                    return (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            {formatDateDisplay(addingDate)} - Selecciona horarios
                          </span>
                          {addingTimes.length > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {addingTimes.length} seleccionado{addingTimes.length > 1 ? 's' : ''}
                            </Badge>
                          )}
                        </div>
                        <div className="grid grid-cols-5 gap-1 max-h-[180px] overflow-y-auto">
                          {availableTimesForAdding.map(({ time, available, alreadyAdded }) => {
                            const isSelected = addingTimes.includes(time);
                            const isDisabled = !available || alreadyAdded;
                            return (
                              <Button
                                key={time}
                                type="button"
                                variant={isSelected ? 'default' : 'outline'}
                                size="sm"
                                disabled={isDisabled}
                                onClick={() => toggleAddingTime(time)}
                                className={`text-xs font-mono ${isDisabled ? 'opacity-40' : ''} ${alreadyAdded ? 'line-through' : ''}`}
                                data-testid={`button-time-${addingDate}-${time}`}
                              >
                                {isSelected && <Check className="h-3 w-3 mr-0.5 shrink-0" />}
                                {time}
                              </Button>
                            );
                          })}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={addingTimes.length === 0}
                            onClick={addDateTimes}
                            data-testid="button-add-date-times"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Agregar {addingTimes.length > 0 ? `(${addingTimes.length})` : ''}
                          </Button>
                          {availableTimesForAdding.filter(t => t.available && !t.alreadyAdded).length > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setAddingTimes(availableTimesForAdding.filter(t => t.available && !t.alreadyAdded).map(t => t.time))}
                              data-testid="button-select-all-times"
                            >
                              Seleccionar todos
                            </Button>
                          )}
                          {addingTimes.length > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setAddingTimes([])}
                            >
                              Limpiar
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {entries.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Reservas a crear</Label>
                      <Badge variant="secondary" data-testid="badge-total-reservations">
                        {totalReservations} reserva{totalReservations > 1 ? 's' : ''} en {entries.length} día{entries.length > 1 ? 's' : ''}
                      </Badge>
                    </div>
                    <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
                      {entries.map(entry => (
                        <div key={entry.date} className="border rounded-md p-2">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-medium">{formatDateDisplay(entry.date)}</span>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => removeEntry(entry.date)}
                              data-testid={`button-remove-date-${entry.date}`}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {entry.times.map(time => (
                              <Badge key={time} variant="secondary" className="text-xs font-mono gap-1">
                                {time}
                                <button onClick={() => removeTimeFromEntry(entry.date, time)}>
                                  <X className="h-3 w-3" />
                                </button>
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={handleReserve}
              disabled={isSubmitting || totalReservations === 0 || !patientId || !spotId}
              data-testid="button-confirm-parking-reservation"
            >
              {isSubmitting ? 'Reservando...' : `Reservar (${totalReservations})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
