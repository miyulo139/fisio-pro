import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Clock, Car } from "lucide-react";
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

const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function ParkingScheduleView() {
  const [weekOffset, setWeekOffset] = useState(0);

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
    </Card>
  );
}
