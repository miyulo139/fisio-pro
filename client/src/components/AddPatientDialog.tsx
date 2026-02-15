import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { UserPlus } from "lucide-react";

interface AddPatientDialogProps {
  onAddPatient?: (patient: { name: string; phone: string; email: string; requiresExclusiveSlot?: number }) => void;
}

export default function AddPatientDialog({ onAddPatient }: AddPatientDialogProps) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    requiresExclusiveSlot: 0,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddPatient?.(formData);
    setFormData({ name: '', phone: '', email: '', requiresExclusiveSlot: 0 });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-patient">
          <UserPlus className="h-4 w-4 mr-2" />
          Nuevo Paciente
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Agregar Nuevo Paciente</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre Completo</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ej: María González"
              required
              data-testid="input-patient-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Teléfono</Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="Ej: +34 612 345 678"
              required
              data-testid="input-patient-phone"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Ej: maria@email.com"
              required
              data-testid="input-patient-email"
            />
          </div>
          <div className="flex items-center gap-2 py-1">
            <Checkbox
              id="exclusive"
              checked={formData.requiresExclusiveSlot === 1}
              onCheckedChange={(checked) => setFormData({ ...formData, requiresExclusiveSlot: checked ? 1 : 0 })}
              data-testid="checkbox-exclusive-slot"
            />
            <Label htmlFor="exclusive" className="text-sm font-normal cursor-pointer">
              Atención exclusiva (ocupa los 2 espacios del fisioterapeuta)
            </Label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" data-testid="button-submit-patient">
              Agregar Paciente
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}