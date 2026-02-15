import { useState } from "react";
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Patient, InsertAppointment, Therapist, Appointment } from '@shared/schema';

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
    price: 150,
  });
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

  const isTimeOccupied = (time: string): boolean => {
    if (!formData.therapistId || !formData.date) return false;
    const count = existingAppointments.filter(
      apt => apt.therapistId === formData.therapistId && apt.date === formData.date && apt.time === time && apt.status !== 'cancelled'
    ).length;
    return count >= 2;
  };

  const createAppointmentMutation = useMutation({
    mutationFn: async (data: InsertAppointment) => {
      return await apiRequest('POST', '/api/appointments', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      toast({
        title: "Cita agendada",
        description: "La cita ha sido creada exitosamente",
      });
      setFormData({ patientId: '', therapistId: '', date: '', time: '', price: 150 });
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

    createAppointmentMutation.mutate({
      patientId: formData.patientId,
      therapistId: formData.therapistId,
      date: formData.date,
      time: formData.time,
      price: formData.price.toString(),
      status: 'scheduled',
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Agendar Nueva Cita</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="patient">Paciente</Label>
            <Select
              value={formData.patientId}
              onValueChange={(value) => setFormData({ ...formData, patientId: value })}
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
                  return (
                    <SelectItem key={time} value={time} disabled={occupied}>
                      {time} {occupied && '(Lleno - 2/2)'}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="price">Precio (S/)</Label>
            <Input
              id="price"
              type="number"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
              required
              data-testid="input-appointment-price"
            />
          </div>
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
