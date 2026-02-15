import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Clock, User } from "lucide-react";
import type { Appointment, Therapist, Patient, SessionPack } from '@shared/schema';

interface WeeklyScheduleViewProps {
  appointments: Appointment[];
  therapists: Therapist[];
  patients: Patient[];
  sessionPackMap?: Record<string, SessionPack>;
  onAppointmentClick?: (appointment: Appointment) => void;
  selectedTherapist?: string;
  onTherapistFilterChange?: (therapistId: string) => void;
}

function isPatientExclusive(patientId: string, patients: Patient[]): boolean {
  const p = patients.find(pt => pt.id === patientId);
  return p?.requiresExclusiveSlot === 1;
}

const SLOT_DURATION = 40;
const SLOTS_PER_THERAPIST = 2;

function generateTimeSlots(isSaturday: boolean): string[] {
  const slots: string[] = [];
  const startHour = 8;
  const endMinutes = isSaturday ? 12 * 60 + 40 : 20 * 60;
  let currentMinutes = startHour * 60;

  while (currentMinutes < endMinutes) {
    const hours = Math.floor(currentMinutes / 60);
    const mins = currentMinutes % 60;
    slots.push(`${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`);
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

export default function WeeklyScheduleView({
  appointments,
  therapists,
  patients,
  sessionPackMap = {},
  onAppointmentClick,
  selectedTherapist = 'all',
  onTherapistFilterChange,
}: WeeklyScheduleViewProps) {
  const [weekOffset, setWeekOffset] = useState(0);

  const baseDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + weekOffset * 7);
    return d;
  }, [weekOffset]);

  const weekDates = useMemo(() => getWeekDates(baseDate), [baseDate]);

  const activeTherapists = useMemo(
    () => therapists.filter(t => t.isActive === 1),
    [therapists]
  );

  const filteredTherapists = useMemo(
    () => selectedTherapist === 'all'
      ? activeTherapists
      : activeTherapists.filter(t => t.id === selectedTherapist),
    [activeTherapists, selectedTherapist]
  );

  const patientMap = useMemo(() => {
    const map: Record<string, string> = {};
    patients.forEach(p => { map[p.id] = p.name; });
    return map;
  }, [patients]);

  const appointmentsBySlot = useMemo(() => {
    const map: Record<string, Appointment[]> = {};
    appointments
      .filter(a => a.status !== 'cancelled' && a.status !== 'rescheduled')
      .forEach(a => {
        const key = `${a.date}_${a.time}_${a.therapistId || 'none'}`;
        if (!map[key]) map[key] = [];
        map[key].push(a);
      });
    return map;
  }, [appointments]);

  const getAppointmentsForSlot = (date: string, time: string, therapistId: string): Appointment[] => {
    return appointmentsBySlot[`${date}_${time}_${therapistId}`] || [];
  };

  const weekStartStr = weekDates[0].toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const weekEndStr = weekDates[weekDates.length - 1].toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <CardTitle className="text-xl font-medium" data-testid="text-weekly-title">
            Vista Semanal
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="outline"
              onClick={() => setWeekOffset(w => w - 1)}
              data-testid="button-prev-week"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => setWeekOffset(0)}
              data-testid="button-current-week"
            >
              Hoy
            </Button>
            <Button
              size="icon"
              variant="outline"
              onClick={() => setWeekOffset(w => w + 1)}
              data-testid="button-next-week"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <span className="text-sm text-muted-foreground" data-testid="text-week-range">
            {weekStartStr} - {weekEndStr}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={selectedTherapist}
            onValueChange={(v) => onTherapistFilterChange?.(v)}
          >
            <SelectTrigger className="w-[220px]" data-testid="select-therapist-filter">
              <SelectValue placeholder="Todos los fisioterapeutas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los fisioterapeutas</SelectItem>
              {activeTherapists.map(t => (
                <SelectItem key={t.id} value={t.id}>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                    {t.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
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
                    <th
                      key={dayIdx}
                      className={`border-b border-r p-2 text-center ${isToday ? 'bg-primary/5' : ''}`}
                      data-testid={`header-day-${dayIdx}`}
                    >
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
                      return (
                        <td
                          key={dayIdx}
                          className="border-r border-b bg-muted/40 p-1"
                        />
                      );
                    }

                    return (
                      <td
                        key={dayIdx}
                        className={`border-r border-b p-1 align-top ${isToday ? 'bg-primary/5' : ''}`}
                      >
                        <div className="space-y-0.5">
                          {filteredTherapists.length === 0 ? (
                            <div className="text-xs text-muted-foreground text-center py-1">-</div>
                          ) : (
                            filteredTherapists.map(therapist => {
                              const slotsForTherapist = getAppointmentsForSlot(dateStr, time, therapist.id);
                              const hasExclusivePatient = slotsForTherapist.some(apt => isPatientExclusive(apt.patientId, patients));

                              if (hasExclusivePatient && slotsForTherapist.length > 0) {
                                const apt = slotsForTherapist.find(a => isPatientExclusive(a.patientId, patients)) || slotsForTherapist[0];
                                const pName = patientMap[apt.patientId] || '?';
                                const isCompleted = apt.status === 'completed';
                                return (
                                  <button
                                    key={`${therapist.id}-exclusive`}
                                    className="w-full rounded-md px-1.5 py-1 text-left text-xs cursor-pointer hover-elevate active-elevate-2 flex items-center gap-1.5 min-h-[44px]"
                                    style={{
                                      backgroundColor: therapist.color + '30',
                                      borderLeft: `3px solid ${therapist.color}`,
                                    }}
                                    onClick={() => onAppointmentClick?.(apt)}
                                    data-testid={`slot-exclusive-${dateStr}-${time}-${therapist.id}`}
                                    title={`${pName} - ${therapist.name} - Atención exclusiva - ${isCompleted ? 'Completada' : 'Programada'}`}
                                  >
                                    <span className="font-semibold truncate" style={{ color: therapist.color }}>
                                      {pName.split(' ')[0]}
                                    </span>
                                    {(() => {
                                      const sp = sessionPackMap[apt.patientId];
                                      if (sp) return (
                                        <span className="text-[9px] shrink-0 flex items-center gap-0.5">
                                          <span className="text-muted-foreground">{sp.usedSessions}/{sp.totalSessions}</span>
                                          <span className="text-destructive">{sp.rescheduleCount}/{sp.maxReschedules}</span>
                                        </span>
                                      );
                                      return null;
                                    })()}
                                    <span className="text-[9px] text-muted-foreground shrink-0">2/2</span>
                                    {isCompleted && (
                                      <span className="text-[9px] text-muted-foreground shrink-0">&#10003;</span>
                                    )}
                                  </button>
                                );
                              }

                              const slots: (Appointment | null)[] = [];
                              for (let i = 0; i < SLOTS_PER_THERAPIST; i++) {
                                slots.push(slotsForTherapist[i] || null);
                              }

                              return slots.map((apt, slotNum) => {
                                if (apt) {
                                  const pName = patientMap[apt.patientId] || '?';
                                  const isCompleted = apt.status === 'completed';
                                  const sp = sessionPackMap[apt.patientId];
                                  return (
                                    <button
                                      key={`${therapist.id}-${slotNum}`}
                                      className="w-full rounded-md px-1.5 py-0.5 text-left text-xs cursor-pointer hover-elevate active-elevate-2 flex items-center gap-1.5 min-h-[22px]"
                                      style={{
                                        backgroundColor: therapist.color + '20',
                                        borderLeft: `3px solid ${therapist.color}`,
                                      }}
                                      onClick={() => onAppointmentClick?.(apt)}
                                      data-testid={`slot-occupied-${dateStr}-${time}-${therapist.id}-${slotNum}`}
                                      title={`${pName} - ${therapist.name} - ${isCompleted ? 'Completada' : 'Programada'}${sp ? ` - Sesiones: ${sp.usedSessions}/${sp.totalSessions} - Reprogramaciones: ${sp.rescheduleCount}/${sp.maxReschedules}` : ''}`}
                                    >
                                      <span
                                        className="font-semibold truncate"
                                        style={{ color: therapist.color }}
                                      >
                                        {pName.split(' ')[0]}
                                      </span>
                                      {sp && (
                                        <span className="text-[9px] shrink-0 flex items-center gap-0.5">
                                          <span className="text-muted-foreground">{sp.usedSessions}/{sp.totalSessions}</span>
                                          <span className="text-destructive">{sp.rescheduleCount}/{sp.maxReschedules}</span>
                                        </span>
                                      )}
                                      {isCompleted && (
                                        <span className="text-[9px] text-muted-foreground shrink-0">&#10003;</span>
                                      )}
                                    </button>
                                  );
                                }

                                return (
                                  <div
                                    key={`${therapist.id}-${slotNum}`}
                                    className="w-full rounded-md px-1.5 py-0.5 text-xs flex items-center gap-1.5 min-h-[22px] border border-dashed"
                                    style={{
                                      borderColor: therapist.color + '40',
                                    }}
                                    data-testid={`slot-available-${dateStr}-${time}-${therapist.id}-${slotNum}`}
                                    title={`Disponible - ${therapist.name}`}
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: therapist.color }}
                                    />
                                    <span className="truncate text-muted-foreground">
                                      {therapist.name.split(' ').slice(-1)[0]}
                                    </span>
                                  </div>
                                );
                              });
                            })
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center gap-4 p-3 border-t bg-muted/30 flex-wrap">
          {filteredTherapists.map(t => (
            <div key={t.id} className="flex items-center gap-1.5 text-xs">
              <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
              <span className="text-muted-foreground">{t.name}</span>
              <span className="text-muted-foreground/60">({SLOTS_PER_THERAPIST} espacios)</span>
            </div>
          ))}
          <div className="flex items-center gap-3 ml-auto flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className="w-4 h-3 rounded-sm border border-dashed border-muted-foreground/40" />
              Disponible
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className="w-4 h-3 rounded-sm bg-primary/20" />
              Ocupado
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
