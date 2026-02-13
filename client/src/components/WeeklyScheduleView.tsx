import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Clock, User } from "lucide-react";
import type { Appointment, Therapist, Patient } from '@shared/schema';

interface WeeklyScheduleViewProps {
  appointments: Appointment[];
  therapists: Therapist[];
  patients: Patient[];
  onAppointmentClick?: (appointment: Appointment) => void;
  selectedTherapist?: string;
  onTherapistFilterChange?: (therapistId: string) => void;
}

const SLOT_DURATION = 40;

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

const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function WeeklyScheduleView({
  appointments,
  therapists,
  patients,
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

  const appointmentMap = useMemo(() => {
    const map: Record<string, Appointment> = {};
    appointments
      .filter(a => a.status !== 'cancelled')
      .forEach(a => {
        const key = `${a.date}_${a.time}_${a.therapistId || 'none'}`;
        map[key] = a;
      });
    return map;
  }, [appointments]);

  const getAppointment = (date: string, time: string, therapistId: string): Appointment | undefined => {
    return appointmentMap[`${date}_${time}_${therapistId}`];
  };

  const weekStartStr = weekDates[0].toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const weekEndStr = weekDates[weekDates.length - 1].toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  const statusColors: Record<string, string> = {
    scheduled: 'bg-primary/15 border-primary/30 text-primary',
    completed: 'bg-chart-2/15 border-chart-2/30 text-chart-2',
  };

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
                <th className="sticky left-0 z-10 bg-card border-b border-r p-2 w-16 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 mx-auto" />
                </th>
                {weekDates.map((date, dayIdx) => {
                  const dateStr = formatDateStr(date);
                  const isToday = formatDateStr(new Date()) === dateStr;
                  return (
                    <th
                      key={dayIdx}
                      className={`border-b p-2 text-center ${isToday ? 'bg-primary/5' : ''}`}
                      colSpan={filteredTherapists.length || 1}
                      data-testid={`header-day-${dayIdx}`}
                    >
                      <div className="font-semibold text-sm">{dayNames[dayIdx]}</div>
                      <div className={`text-xs ${isToday ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                        {date.getDate()}/{date.getMonth() + 1}
                      </div>
                      {filteredTherapists.length > 1 && (
                        <div className="flex gap-0 mt-1 justify-center">
                          {filteredTherapists.map(t => (
                            <div
                              key={t.id}
                              className="flex-1 text-center text-[10px] font-medium truncate px-0.5"
                              style={{ color: t.color }}
                              title={t.name}
                            >
                              {t.name.split(' ').pop()}
                            </div>
                          ))}
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {(() => {
                const allSlots = weekdaySlots;
                return allSlots.map((time, slotIdx) => (
                  <tr key={time} className={slotIdx % 2 === 0 ? '' : 'bg-muted/20'}>
                    <td className="sticky left-0 z-10 bg-card border-r p-1 text-xs text-muted-foreground text-center font-mono whitespace-nowrap">
                      {time}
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
                            colSpan={filteredTherapists.length || 1}
                            className="border-r border-b bg-muted/40 p-0"
                          />
                        );
                      }

                      if (filteredTherapists.length === 0) {
                        return (
                          <td key={dayIdx} className={`border-r border-b p-1 ${isToday ? 'bg-primary/5' : ''}`}>
                            <div className="text-xs text-muted-foreground text-center">-</div>
                          </td>
                        );
                      }

                      return filteredTherapists.map(therapist => {
                        const apt = getAppointment(dateStr, time, therapist.id);
                        const cellBg = isToday ? 'bg-primary/5' : '';

                        if (apt) {
                          const pName = patientMap[apt.patientId] || '?';
                          const initials = pName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                          const colorClass = statusColors[apt.status] || '';

                          return (
                            <td
                              key={`${dayIdx}-${therapist.id}`}
                              className={`border-r border-b p-0.5 ${cellBg}`}
                            >
                              <button
                                className={`w-full rounded-md p-1 text-left text-xs border ${colorClass} hover-elevate active-elevate-2 cursor-pointer`}
                                style={{ borderLeftWidth: 3, borderLeftColor: therapist.color }}
                                onClick={() => onAppointmentClick?.(apt)}
                                data-testid={`slot-${dateStr}-${time}-${therapist.id}`}
                                title={`${pName} - ${apt.status === 'completed' ? 'Completada' : 'Programada'}`}
                              >
                                <div className="flex items-center gap-1">
                                  <div
                                    className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0"
                                    style={{ backgroundColor: therapist.color + '30', color: therapist.color }}
                                  >
                                    {initials}
                                  </div>
                                  <span className="truncate font-medium">{pName.split(' ')[0]}</span>
                                </div>
                              </button>
                            </td>
                          );
                        }

                        return (
                          <td
                            key={`${dayIdx}-${therapist.id}`}
                            className={`border-r border-b p-0.5 ${cellBg}`}
                            data-testid={`slot-empty-${dateStr}-${time}-${therapist.id}`}
                          >
                            <div className="w-full h-6 rounded-md" />
                          </td>
                        );
                      });
                    })}
                  </tr>
                ));
              })()}
            </tbody>
          </table>
        </div>

        <div className="flex items-center gap-4 p-3 border-t bg-muted/30 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className="w-3 h-3 rounded-sm bg-primary/15 border border-primary/30" />
            Programada
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className="w-3 h-3 rounded-sm bg-chart-2/15 border border-chart-2/30" />
            Completada
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className="w-3 h-3 rounded-sm bg-muted/40 border" />
            No disponible
          </div>
          {filteredTherapists.length > 1 && (
            <div className="flex items-center gap-2 ml-auto flex-wrap">
              {filteredTherapists.map(t => (
                <div key={t.id} className="flex items-center gap-1 text-xs">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                  <span className="text-muted-foreground">{t.name.split(' ').slice(-1)[0]}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
