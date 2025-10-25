import { useState } from "react";
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CalendarPlus, Plus, Trash2, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import type { Patient, InsertAppointment } from '@shared/schema';

interface AppointmentSlot {
  id: string;
  date: string;
  time: string;
}

export default function AddMultipleAppointmentsDialog() {
  const [open, setOpen] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [price, setPrice] = useState(150);
  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [appointmentSlots, setAppointmentSlots] = useState<AppointmentSlot[]>([]);
  const { toast } = useToast();

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['/api/patients'],
  });

  const createMultipleAppointmentsMutation = useMutation({
    mutationFn: async (appointments: InsertAppointment[]) => {
      return await apiRequest('POST', '/api/appointments/bulk', appointments);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      toast({
        title: "Citas agendadas",
        description: `${appointmentSlots.length} citas agendadas exitosamente`,
      });
      // Reset form
      setPatientId('');
      setPrice(150);
      setAppointmentSlots([]);
      setCurrentDate('');
      setCurrentTime('');
      setOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudieron crear las citas",
        variant: "destructive",
      });
    },
  });

  const addSlot = () => {
    if (!currentDate || !currentTime) {
      toast({
        title: "Error",
        description: "Por favor selecciona fecha y hora",
        variant: "destructive",
      });
      return;
    }

    const newSlot: AppointmentSlot = {
      id: `${Date.now()}-${Math.random()}`,
      date: currentDate,
      time: currentTime,
    };

    setAppointmentSlots([...appointmentSlots, newSlot]);
    setCurrentDate('');
    setCurrentTime('');

    toast({
      title: "Cita agregada",
      description: `Cita agregada: ${formatDate(currentDate)} a las ${currentTime}`,
    });
  };

  const removeSlot = (id: string) => {
    setAppointmentSlots(appointmentSlots.filter(slot => slot.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!patientId) {
      toast({
        title: "Error",
        description: "Por favor selecciona un paciente",
        variant: "destructive",
      });
      return;
    }

    if (appointmentSlots.length === 0) {
      toast({
        title: "Error",
        description: "Por favor agrega al menos una cita",
        variant: "destructive",
      });
      return;
    }

    const appointments: InsertAppointment[] = appointmentSlots.map(slot => ({
      patientId,
      date: slot.date,
      time: slot.time,
      price: price.toString(),
      status: 'scheduled' as const,
    }));

    createMultipleAppointmentsMutation.mutate(appointments);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const selectedPatient = patients.find(p => p.id === patientId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" data-testid="button-add-multiple-appointments">
          <CalendarPlus className="h-5 w-5 mr-2" />
          Agendar Múltiples Citas
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Agendar Múltiples Citas</DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Selecciona un paciente y agrega todas las fechas necesarias
          </p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Patient Selection */}
          <div className="space-y-2">
            <Label htmlFor="patient" className="text-base font-semibold">Paciente</Label>
            <Select
              value={patientId}
              onValueChange={setPatientId}
            >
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

          {/* Price */}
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

          {/* Add Appointment Slots */}
          <Card className="bg-muted/30">
            <CardContent className="pt-6 space-y-4">
              <Label className="text-base font-semibold">Agregar Fechas y Horarios</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date" className="text-sm">Fecha</Label>
                  <Input
                    id="date"
                    type="date"
                    value={currentDate}
                    onChange={(e) => setCurrentDate(e.target.value)}
                    className="h-12"
                    data-testid="input-appointment-date-multiple"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="time" className="text-sm">Hora</Label>
                  <Input
                    id="time"
                    type="time"
                    value={currentTime}
                    onChange={(e) => setCurrentTime(e.target.value)}
                    className="h-12"
                    data-testid="input-appointment-time-multiple"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={addSlot}
                className="w-full"
                data-testid="button-add-slot"
              >
                <Plus className="h-4 w-4 mr-2" />
                Agregar a la Lista
              </Button>
            </CardContent>
          </Card>

          {/* Appointment Slots List */}
          {appointmentSlots.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Citas Programadas</Label>
                <Badge variant="secondary" className="text-sm">
                  {appointmentSlots.length} {appointmentSlots.length === 1 ? 'cita' : 'citas'}
                </Badge>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto border rounded-lg p-4 bg-card">
                {appointmentSlots.map((slot, index) => (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover-elevate"
                    data-testid={`appointment-slot-${index}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-lg">
                        <Calendar className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <div className="font-medium">{formatDate(slot.date)}</div>
                        <div className="text-sm text-muted-foreground">{slot.time}</div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSlot(slot.id)}
                      data-testid={`button-remove-slot-${index}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Summary */}
          {selectedPatient && appointmentSlots.length > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Paciente:</span>
                    <span className="font-semibold">{selectedPatient.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total de citas:</span>
                    <span className="font-semibold">{appointmentSlots.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Precio por cita:</span>
                    <span className="font-semibold">${price}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold border-t pt-2 mt-2">
                    <span>Total:</span>
                    <span className="text-primary">${price * appointmentSlots.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              size="lg" 
              data-testid="button-submit-multiple-appointments"
              disabled={createMultipleAppointmentsMutation.isPending}
            >
              {createMultipleAppointmentsMutation.isPending 
                ? 'Confirmando...' 
                : `Confirmar ${appointmentSlots.length > 0 ? `(${appointmentSlots.length})` : ''}`
              }
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}