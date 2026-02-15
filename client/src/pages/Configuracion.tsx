import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, MessageCircle, HelpCircle, ToggleLeft, ToggleRight, UserCog, Stethoscope, Car, Clock, DollarSign, Zap, Shield } from "lucide-react";
import type { Faq, Therapist, MedicalProfessional, MedicalAvailability, TherapistAvailability, ParkingSpot, PricingConfig, Equipment, InsurancePlan, InsuranceEquipmentPricing } from "@shared/schema";

const FAQ_CATEGORIES = ["General", "Precios", "Servicios", "Horarios", "Tratamientos", "Ubicación"];

const DAY_NAMES: Record<number, string> = {
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
};

interface AvailabilityEntry {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  enabled: boolean;
}

export default function Configuracion() {
  const { toast } = useToast();
  const [showFaqDialog, setShowFaqDialog] = useState(false);
  const [editingFaq, setEditingFaq] = useState<Faq | null>(null);
  const [faqForm, setFaqForm] = useState({ question: "", answer: "", category: "General" });

  const [showTherapistDialog, setShowTherapistDialog] = useState(false);
  const [editingTherapist, setEditingTherapist] = useState<Therapist | null>(null);
  const [therapistForm, setTherapistForm] = useState({ name: "", specialty: "", color: "#64B6AC" });
  const [therapistAvailabilityForm, setTherapistAvailabilityForm] = useState<AvailabilityEntry[]>(
    [1, 2, 3, 4, 5, 6].map(d => ({ dayOfWeek: d, startTime: "08:00", endTime: "20:00", enabled: false }))
  );

  const [showProfessionalDialog, setShowProfessionalDialog] = useState(false);
  const [editingProfessional, setEditingProfessional] = useState<MedicalProfessional | null>(null);
  const [professionalForm, setProfessionalForm] = useState({ name: "", role: "doctor", specialty: "", color: "#9B59B6" });
  const [availabilityForm, setAvailabilityForm] = useState<AvailabilityEntry[]>(
    [1, 2, 3, 4, 5, 6].map(d => ({ dayOfWeek: d, startTime: "09:00", endTime: "17:00", enabled: false }))
  );

  const [showParkingDialog, setShowParkingDialog] = useState(false);
  const [editingParking, setEditingParking] = useState<ParkingSpot | null>(null);
  const [parkingForm, setParkingForm] = useState({ name: "", color: "#E67E22" });

  const [pricingForm, setPricingForm] = useState({ individualSessionPrice: "150.00", packSessionCount: 10, packPrice: "1500.00" });
  const [showEquipmentDialog, setShowEquipmentDialog] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(null);
  const [equipmentForm, setEquipmentForm] = useState({ name: "", basePricePerSession: "0.00" });
  const [showInsuranceDialog, setShowInsuranceDialog] = useState(false);
  const [editingInsurance, setEditingInsurance] = useState<InsurancePlan | null>(null);
  const [insuranceForm, setInsuranceForm] = useState({ name: "", individualSessionPrice: "", packPrice: "", packSessionCount: "" });
  const [insuranceEquipmentPrices, setInsuranceEquipmentPrices] = useState<Record<string, string>>({});

  const { data: faqsList = [], isLoading } = useQuery<Faq[]>({
    queryKey: ["/api/faqs"],
  });

  const { data: whatsappStatus } = useQuery<{ connected: boolean }>({
    queryKey: ["/api/whatsapp/status"],
  });

  const { data: therapistsList = [], isLoading: isLoadingTherapists } = useQuery<Therapist[]>({
    queryKey: ["/api/therapists"],
  });

  const { data: professionalsList = [], isLoading: isLoadingProfessionals } = useQuery<MedicalProfessional[]>({
    queryKey: ["/api/medical-professionals"],
  });

  const { data: parkingList = [], isLoading: isLoadingParking } = useQuery<ParkingSpot[]>({
    queryKey: ["/api/parking-spots"],
  });

  const { data: pricingConfigData, isLoading: isLoadingPricing } = useQuery<PricingConfig>({
    queryKey: ["/api/pricing-config"],
  });

  const { data: equipmentList = [], isLoading: isLoadingEquipment } = useQuery<Equipment[]>({
    queryKey: ["/api/equipment"],
  });

  const { data: insurancePlansList = [], isLoading: isLoadingInsurance } = useQuery<InsurancePlan[]>({
    queryKey: ["/api/insurance-plans"],
  });

  const { data: currentInsuranceEquipmentPricing } = useQuery<InsuranceEquipmentPricing[]>({
    queryKey: ["/api/insurance-equipment-pricing", editingInsurance?.id],
    enabled: !!editingInsurance,
  });

  const { data: currentTherapistAvailability } = useQuery<TherapistAvailability[]>({
    queryKey: ["/api/therapist-availability", editingTherapist?.id],
    enabled: !!editingTherapist,
  });

  const { data: currentAvailability } = useQuery<MedicalAvailability[]>({
    queryKey: ["/api/medical-availability", editingProfessional?.id],
    enabled: !!editingProfessional,
  });

  useEffect(() => {
    if (pricingConfigData) {
      setPricingForm({
        individualSessionPrice: pricingConfigData.individualSessionPrice,
        packSessionCount: pricingConfigData.packSessionCount,
        packPrice: pricingConfigData.packPrice,
      });
    }
  }, [pricingConfigData]);

  useEffect(() => {
    if (currentInsuranceEquipmentPricing && editingInsurance) {
      const prices: Record<string, string> = {};
      currentInsuranceEquipmentPricing.forEach(p => {
        prices[p.equipmentId] = p.pricePerSession;
      });
      setInsuranceEquipmentPrices(prices);
    }
  }, [currentInsuranceEquipmentPricing, editingInsurance]);

  useEffect(() => {
    if (currentTherapistAvailability && editingTherapist) {
      setTherapistAvailabilityForm(
        [1, 2, 3, 4, 5, 6].map(d => {
          const existing = currentTherapistAvailability.find(a => a.dayOfWeek === d);
          return {
            dayOfWeek: d,
            startTime: existing?.startTime || "08:00",
            endTime: existing?.endTime || "20:00",
            enabled: !!existing,
          };
        })
      );
    }
  }, [currentTherapistAvailability, editingTherapist]);

  useEffect(() => {
    if (currentAvailability && editingProfessional) {
      setAvailabilityForm(
        [1, 2, 3, 4, 5, 6].map(d => {
          const existing = currentAvailability.find(a => a.dayOfWeek === d);
          return {
            dayOfWeek: d,
            startTime: existing?.startTime || "09:00",
            endTime: existing?.endTime || "17:00",
            enabled: !!existing,
          };
        })
      );
    }
  }, [currentAvailability, editingProfessional]);

  const createFaqMutation = useMutation({
    mutationFn: (data: { question: string; answer: string; category: string }) =>
      apiRequest("POST", "/api/faqs", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/faqs"] });
      setShowFaqDialog(false);
      resetForm();
      toast({ title: "FAQ creada exitosamente" });
    },
  });

  const updateFaqMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Faq> }) =>
      apiRequest("PATCH", `/api/faqs/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/faqs"] });
      setShowFaqDialog(false);
      setEditingFaq(null);
      resetForm();
      toast({ title: "FAQ actualizada exitosamente" });
    },
  });

  const deleteFaqMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/faqs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/faqs"] });
      toast({ title: "FAQ eliminada" });
    },
  });

  const toggleFaqMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: number }) =>
      apiRequest("PATCH", `/api/faqs/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/faqs"] });
    },
  });

  const createTherapistMutation = useMutation({
    mutationFn: (data: { name: string; specialty?: string; color: string }) =>
      apiRequest("POST", "/api/therapists", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/therapists"] });
      setShowTherapistDialog(false);
      resetTherapistForm();
      toast({ title: "Fisioterapeuta creado exitosamente" });
    },
  });

  const updateTherapistMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Therapist> }) =>
      apiRequest("PATCH", `/api/therapists/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/therapists"] });
      setShowTherapistDialog(false);
      setEditingTherapist(null);
      resetTherapistForm();
      toast({ title: "Fisioterapeuta actualizado exitosamente" });
    },
  });

  const deleteTherapistMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/therapists/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/therapists"] });
      toast({ title: "Fisioterapeuta eliminado" });
    },
  });

  const saveTherapistAvailabilityMutation = useMutation({
    mutationFn: ({ therapistId, availabilities }: { therapistId: string; availabilities: { dayOfWeek: number; startTime: string; endTime: string }[] }) =>
      apiRequest("PUT", `/api/therapist-availability/${therapistId}`, { availabilities }),
    onSuccess: () => {
      if (editingTherapist) {
        queryClient.invalidateQueries({ queryKey: ["/api/therapist-availability", editingTherapist.id] });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/therapist-availability"] });
      toast({ title: "Disponibilidad actualizada exitosamente" });
    },
  });

  const createProfessionalMutation = useMutation({
    mutationFn: (data: { name: string; role: string; specialty?: string; color: string }) =>
      apiRequest("POST", "/api/medical-professionals", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/medical-professionals"] });
      setShowProfessionalDialog(false);
      resetProfessionalForm();
      toast({ title: "Profesional médico creado exitosamente" });
    },
  });

  const updateProfessionalMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MedicalProfessional> }) =>
      apiRequest("PATCH", `/api/medical-professionals/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/medical-professionals"] });
      setShowProfessionalDialog(false);
      setEditingProfessional(null);
      resetProfessionalForm();
      toast({ title: "Profesional médico actualizado exitosamente" });
    },
  });

  const deleteProfessionalMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/medical-professionals/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/medical-professionals"] });
      toast({ title: "Profesional médico eliminado" });
    },
  });

  const saveAvailabilityMutation = useMutation({
    mutationFn: ({ professionalId, availabilities }: { professionalId: string; availabilities: { dayOfWeek: number; startTime: string; endTime: string }[] }) =>
      apiRequest("PUT", `/api/medical-availability/${professionalId}`, { availabilities }),
    onSuccess: () => {
      if (editingProfessional) {
        queryClient.invalidateQueries({ queryKey: ["/api/medical-availability", editingProfessional.id] });
      }
      toast({ title: "Disponibilidad actualizada exitosamente" });
    },
  });

  const createParkingMutation = useMutation({
    mutationFn: (data: { name: string; color: string }) =>
      apiRequest("POST", "/api/parking-spots", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parking-spots"] });
      setShowParkingDialog(false);
      resetParkingForm();
      toast({ title: "Estacionamiento creado exitosamente" });
    },
  });

  const updateParkingMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ParkingSpot> }) =>
      apiRequest("PATCH", `/api/parking-spots/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parking-spots"] });
      setShowParkingDialog(false);
      setEditingParking(null);
      resetParkingForm();
      toast({ title: "Estacionamiento actualizado exitosamente" });
    },
  });

  const deleteParkingMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/parking-spots/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parking-spots"] });
      toast({ title: "Estacionamiento eliminado" });
    },
  });

  const updatePricingConfigMutation = useMutation({
    mutationFn: (data: { individualSessionPrice: string; packSessionCount: number; packPrice: string }) =>
      apiRequest("PUT", "/api/pricing-config", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pricing-config"] });
      toast({ title: "Precios base actualizados exitosamente" });
    },
  });

  const createEquipmentMutation = useMutation({
    mutationFn: (data: { name: string; basePricePerSession: string }) =>
      apiRequest("POST", "/api/equipment", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/equipment"] });
      setShowEquipmentDialog(false);
      resetEquipmentForm();
      toast({ title: "Equipo creado exitosamente" });
    },
  });

  const updateEquipmentMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Equipment> }) =>
      apiRequest("PATCH", `/api/equipment/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/equipment"] });
      setShowEquipmentDialog(false);
      setEditingEquipment(null);
      resetEquipmentForm();
      toast({ title: "Equipo actualizado exitosamente" });
    },
  });

  const deleteEquipmentMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/equipment/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/equipment"] });
      toast({ title: "Equipo eliminado" });
    },
  });

  const createInsurancePlanMutation = useMutation({
    mutationFn: (data: { name: string; individualSessionPrice?: string | null; packPrice?: string | null; packSessionCount?: number | null }) =>
      apiRequest("POST", "/api/insurance-plans", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/insurance-plans"] });
      setShowInsuranceDialog(false);
      resetInsuranceForm();
      toast({ title: "Plan de seguro creado exitosamente" });
    },
  });

  const updateInsurancePlanMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsurancePlan> }) =>
      apiRequest("PATCH", `/api/insurance-plans/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/insurance-plans"] });
      setShowInsuranceDialog(false);
      setEditingInsurance(null);
      resetInsuranceForm();
      toast({ title: "Plan de seguro actualizado exitosamente" });
    },
  });

  const deleteInsurancePlanMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/insurance-plans/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/insurance-plans"] });
      toast({ title: "Plan de seguro eliminado" });
    },
  });

  const saveInsuranceEquipmentPricingMutation = useMutation({
    mutationFn: (data: { insurancePlanId: string; pricings: { equipmentId: string; pricePerSession: string }[] }) =>
      apiRequest("PUT", "/api/insurance-equipment-pricing", data),
    onSuccess: () => {
      if (editingInsurance) {
        queryClient.invalidateQueries({ queryKey: ["/api/insurance-equipment-pricing", editingInsurance.id] });
      }
      toast({ title: "Precios de equipos actualizados" });
    },
  });

  function resetEquipmentForm() {
    setEquipmentForm({ name: "", basePricePerSession: "0.00" });
    setEditingEquipment(null);
  }

  function openEditEquipmentDialog(item: Equipment) {
    setEditingEquipment(item);
    setEquipmentForm({ name: item.name, basePricePerSession: item.basePricePerSession });
    setShowEquipmentDialog(true);
  }

  function openCreateEquipmentDialog() {
    resetEquipmentForm();
    setShowEquipmentDialog(true);
  }

  function handleSaveEquipment() {
    if (!equipmentForm.name.trim()) {
      toast({ title: "El nombre es obligatorio", variant: "destructive" });
      return;
    }
    if (editingEquipment) {
      updateEquipmentMutation.mutate({ id: editingEquipment.id, data: equipmentForm });
    } else {
      createEquipmentMutation.mutate(equipmentForm);
    }
  }

  function resetInsuranceForm() {
    setInsuranceForm({ name: "", individualSessionPrice: "", packPrice: "", packSessionCount: "" });
    setInsuranceEquipmentPrices({});
    setEditingInsurance(null);
  }

  function openEditInsuranceDialog(plan: InsurancePlan) {
    setEditingInsurance(plan);
    setInsuranceForm({
      name: plan.name,
      individualSessionPrice: plan.individualSessionPrice || "",
      packPrice: plan.packPrice || "",
      packSessionCount: plan.packSessionCount?.toString() || "",
    });
    setShowInsuranceDialog(true);
  }

  function openCreateInsuranceDialog() {
    resetInsuranceForm();
    setShowInsuranceDialog(true);
  }

  function handleSaveInsurance() {
    if (!insuranceForm.name.trim()) {
      toast({ title: "El nombre es obligatorio", variant: "destructive" });
      return;
    }
    const data = {
      name: insuranceForm.name,
      individualSessionPrice: insuranceForm.individualSessionPrice || null,
      packPrice: insuranceForm.packPrice || null,
      packSessionCount: insuranceForm.packSessionCount ? parseInt(insuranceForm.packSessionCount) : null,
    };
    if (editingInsurance) {
      updateInsurancePlanMutation.mutate({ id: editingInsurance.id, data });
      const pricings = Object.entries(insuranceEquipmentPrices)
        .filter(([, price]) => price.trim() !== "")
        .map(([equipmentId, pricePerSession]) => ({ equipmentId, pricePerSession }));
      saveInsuranceEquipmentPricingMutation.mutate({ insurancePlanId: editingInsurance.id, pricings });
    } else {
      createInsurancePlanMutation.mutate(data);
    }
  }

  function resetTherapistForm() {
    setTherapistForm({ name: "", specialty: "", color: "#64B6AC" });
    setTherapistAvailabilityForm(
      [1, 2, 3, 4, 5, 6].map(d => ({ dayOfWeek: d, startTime: "08:00", endTime: "20:00", enabled: false }))
    );
    setEditingTherapist(null);
  }

  function openEditTherapistDialog(therapist: Therapist) {
    setEditingTherapist(therapist);
    setTherapistForm({ name: therapist.name, specialty: therapist.specialty || "", color: therapist.color });
    setShowTherapistDialog(true);
  }

  function openCreateTherapistDialog() {
    resetTherapistForm();
    setShowTherapistDialog(true);
  }

  function handleSaveTherapist() {
    if (!therapistForm.name.trim()) {
      toast({ title: "El nombre es obligatorio", variant: "destructive" });
      return;
    }

    const data = {
      name: therapistForm.name,
      specialty: therapistForm.specialty || undefined,
      color: therapistForm.color,
    };

    if (editingTherapist) {
      updateTherapistMutation.mutate({ id: editingTherapist.id, data });
      const enabledDays = therapistAvailabilityForm.filter(a => a.enabled).map(a => ({
        dayOfWeek: a.dayOfWeek,
        startTime: a.startTime,
        endTime: a.endTime,
      }));
      saveTherapistAvailabilityMutation.mutate({ therapistId: editingTherapist.id, availabilities: enabledDays });
    } else {
      createTherapistMutation.mutate(data);
    }
  }

  function resetProfessionalForm() {
    setProfessionalForm({ name: "", role: "doctor", specialty: "", color: "#9B59B6" });
    setAvailabilityForm(
      [1, 2, 3, 4, 5, 6].map(d => ({ dayOfWeek: d, startTime: "09:00", endTime: "17:00", enabled: false }))
    );
    setEditingProfessional(null);
  }

  function openEditProfessionalDialog(professional: MedicalProfessional) {
    setEditingProfessional(professional);
    setProfessionalForm({ name: professional.name, role: professional.role, specialty: professional.specialty || "", color: professional.color });
    setShowProfessionalDialog(true);
  }

  function openCreateProfessionalDialog() {
    resetProfessionalForm();
    setShowProfessionalDialog(true);
  }

  function handleSaveProfessional() {
    if (!professionalForm.name.trim()) {
      toast({ title: "El nombre es obligatorio", variant: "destructive" });
      return;
    }

    const data = {
      name: professionalForm.name,
      role: professionalForm.role,
      specialty: professionalForm.specialty || undefined,
      color: professionalForm.color,
    };

    if (editingProfessional) {
      updateProfessionalMutation.mutate({ id: editingProfessional.id, data });
      const enabledDays = availabilityForm.filter(a => a.enabled).map(a => ({
        dayOfWeek: a.dayOfWeek,
        startTime: a.startTime,
        endTime: a.endTime,
      }));
      saveAvailabilityMutation.mutate({ professionalId: editingProfessional.id, availabilities: enabledDays });
    } else {
      createProfessionalMutation.mutate(data);
    }
  }

  function resetParkingForm() {
    setParkingForm({ name: "", color: "#E67E22" });
    setEditingParking(null);
  }

  function openEditParkingDialog(spot: ParkingSpot) {
    setEditingParking(spot);
    setParkingForm({ name: spot.name, color: spot.color });
    setShowParkingDialog(true);
  }

  function openCreateParkingDialog() {
    resetParkingForm();
    setShowParkingDialog(true);
  }

  function handleSaveParking() {
    if (!parkingForm.name.trim()) {
      toast({ title: "El nombre es obligatorio", variant: "destructive" });
      return;
    }

    const data = {
      name: parkingForm.name,
      color: parkingForm.color,
    };

    if (editingParking) {
      updateParkingMutation.mutate({ id: editingParking.id, data });
    } else {
      createParkingMutation.mutate(data);
    }
  }

  function resetForm() {
    setFaqForm({ question: "", answer: "", category: "General" });
    setEditingFaq(null);
  }

  function openEditDialog(faq: Faq) {
    setEditingFaq(faq);
    setFaqForm({ question: faq.question, answer: faq.answer, category: faq.category });
    setShowFaqDialog(true);
  }

  function openCreateDialog() {
    resetForm();
    setShowFaqDialog(true);
  }

  function handleSaveFaq() {
    if (!faqForm.question.trim() || !faqForm.answer.trim()) {
      toast({ title: "Completa todos los campos", variant: "destructive" });
      return;
    }

    if (editingFaq) {
      updateFaqMutation.mutate({ id: editingFaq.id, data: faqForm });
    } else {
      createFaqMutation.mutate(faqForm);
    }
  }

  const groupedFaqs = faqsList.reduce((acc: Record<string, Faq[]>, faq) => {
    const cat = faq.category || "General";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(faq);
    return acc;
  }, {});

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold" data-testid="text-config-title">Configuración</h1>
          <p className="text-muted-foreground mt-1">Gestiona las preguntas frecuentes y la configuración del chatbot de WhatsApp</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/30">
              <MessageCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">WhatsApp</p>
              <p className="text-lg font-semibold" data-testid="text-whatsapp-status">
                {whatsappStatus?.connected ? "Conectado" : "Desconectado"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="p-3 rounded-lg bg-teal-100 dark:bg-teal-900/30">
              <UserCog className="h-6 w-6 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Fisioterapeutas Activos</p>
              <p className="text-lg font-semibold" data-testid="text-therapist-count">
                {therapistsList.filter(t => t.isActive === 1).length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <HelpCircle className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">FAQs Activas</p>
              <p className="text-lg font-semibold" data-testid="text-faq-count">
                {faqsList.filter(f => f.isActive === 1).length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="p-3 rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <HelpCircle className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Categorías</p>
              <p className="text-lg font-semibold" data-testid="text-category-count">
                {Object.keys(groupedFaqs).length}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-precios-tarifas">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            <CardTitle>Precios y Tarifas</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="space-y-4" data-testid="section-precios-base">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Precios Base
            </h3>
            {isLoadingPricing ? (
              <p className="text-muted-foreground text-center py-4">Cargando...</p>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium">Precio Sesión Individual (S/)</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={pricingForm.individualSessionPrice}
                      onChange={(e) => setPricingForm(prev => ({ ...prev, individualSessionPrice: e.target.value }))}
                      data-testid="input-individual-session-price"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Cantidad de Sesiones en Pack</label>
                    <Input
                      type="number"
                      value={pricingForm.packSessionCount}
                      onChange={(e) => setPricingForm(prev => ({ ...prev, packSessionCount: parseInt(e.target.value) || 0 }))}
                      data-testid="input-pack-session-count"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Precio Total del Pack (S/)</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={pricingForm.packPrice}
                      onChange={(e) => setPricingForm(prev => ({ ...prev, packPrice: e.target.value }))}
                      data-testid="input-pack-price"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <p className="text-sm text-muted-foreground" data-testid="text-pack-price-per-session">
                    Precio por sesión en pack: S/ {pricingForm.packSessionCount > 0 ? (parseFloat(pricingForm.packPrice) / pricingForm.packSessionCount).toFixed(2) : "0.00"}
                  </p>
                  <Button
                    onClick={() => updatePricingConfigMutation.mutate(pricingForm)}
                    disabled={updatePricingConfigMutation.isPending}
                    data-testid="button-save-pricing"
                  >
                    {updatePricingConfigMutation.isPending ? "Guardando..." : "Guardar Precios Base"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="border-t pt-6 space-y-4" data-testid="section-equipos">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Equipos / Agentes
              </h3>
              <Button onClick={openCreateEquipmentDialog} data-testid="button-add-equipment">
                <Plus className="h-4 w-4 mr-2" />
                Agregar Equipo
              </Button>
            </div>
            {isLoadingEquipment ? (
              <p className="text-muted-foreground text-center py-4">Cargando...</p>
            ) : equipmentList.length === 0 ? (
              <div className="text-center py-8">
                <Zap className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No hay equipos registrados</p>
                <Button onClick={openCreateEquipmentDialog} className="mt-4" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Crear primer equipo
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {equipmentList.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 p-4 rounded-lg border ${item.isActive === 1 ? 'bg-card' : 'bg-muted/50 opacity-60'}`}
                    data-testid={`equipment-item-${item.id}`}
                  >
                    <Zap className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">S/ {item.basePricePerSession} por sesión</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => openEditEquipmentDialog(item)}
                        data-testid={`button-edit-equipment-${item.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("¿Estás seguro de eliminar este equipo?")) {
                            deleteEquipmentMutation.mutate(item.id);
                          }
                        }}
                        data-testid={`button-delete-equipment-${item.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t pt-6 space-y-4" data-testid="section-seguros">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Seguros y Convenios
              </h3>
              <Button onClick={openCreateInsuranceDialog} data-testid="button-add-insurance">
                <Plus className="h-4 w-4 mr-2" />
                Agregar Plan
              </Button>
            </div>
            {isLoadingInsurance ? (
              <p className="text-muted-foreground text-center py-4">Cargando...</p>
            ) : insurancePlansList.length === 0 ? (
              <div className="text-center py-8">
                <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No hay planes de seguro registrados</p>
                <Button onClick={openCreateInsuranceDialog} className="mt-4" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Crear primer plan
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {insurancePlansList.map((plan) => (
                  <div
                    key={plan.id}
                    className={`flex items-center gap-3 p-4 rounded-lg border ${plan.isActive === 1 ? 'bg-card' : 'bg-muted/50 opacity-60'}`}
                    data-testid={`insurance-item-${plan.id}`}
                  >
                    <Shield className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{plan.name}</p>
                      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                        {plan.individualSessionPrice && <span>Sesión: S/ {plan.individualSessionPrice}</span>}
                        {plan.packPrice && <span>Pack: S/ {plan.packPrice}</span>}
                        {plan.packSessionCount && <span>({plan.packSessionCount} sesiones)</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => openEditInsuranceDialog(plan)}
                        data-testid={`button-edit-insurance-${plan.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("¿Estás seguro de eliminar este plan?")) {
                            deleteInsurancePlanMutation.mutate(plan.id);
                          }
                        }}
                        data-testid={`button-delete-insurance-${plan.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Fisioterapeutas</CardTitle>
          <Button onClick={openCreateTherapistDialog} data-testid="button-add-therapist">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Fisioterapeuta
          </Button>
        </CardHeader>
        <CardContent>
          {isLoadingTherapists ? (
            <p className="text-muted-foreground text-center py-8">Cargando...</p>
          ) : therapistsList.length === 0 ? (
            <div className="text-center py-12">
              <UserCog className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No hay fisioterapeutas registrados</p>
              <p className="text-sm text-muted-foreground mt-1">Agrega fisioterapeutas para asignarlos a las citas</p>
              <Button onClick={openCreateTherapistDialog} className="mt-4" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Crear primer fisioterapeuta
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {therapistsList.map((therapist) => (
                <div
                  key={therapist.id}
                  className={`flex items-center gap-3 p-4 rounded-lg border ${therapist.isActive === 1 ? 'bg-card' : 'bg-muted/50 opacity-60'}`}
                  data-testid={`therapist-item-${therapist.id}`}
                >
                  <div
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: therapist.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{therapist.name}</p>
                    {therapist.specialty && (
                      <p className="text-sm text-muted-foreground">{therapist.specialty}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEditTherapistDialog(therapist)}
                      data-testid={`button-edit-therapist-${therapist.id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("¿Estás seguro de eliminar este fisioterapeuta?")) {
                          deleteTherapistMutation.mutate(therapist.id);
                        }
                      }}
                      data-testid={`button-delete-therapist-${therapist.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Profesionales Médicos</CardTitle>
          <Button onClick={openCreateProfessionalDialog} data-testid="button-add-professional">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Profesional
          </Button>
        </CardHeader>
        <CardContent>
          {isLoadingProfessionals ? (
            <p className="text-muted-foreground text-center py-8">Cargando...</p>
          ) : professionalsList.length === 0 ? (
            <div className="text-center py-12">
              <Stethoscope className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No hay profesionales médicos registrados</p>
              <p className="text-sm text-muted-foreground mt-1">Agrega profesionales médicos para gestionar citas de diagnóstico</p>
              <Button onClick={openCreateProfessionalDialog} className="mt-4" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Crear primer profesional
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {professionalsList.map((professional) => (
                <div
                  key={professional.id}
                  className={`flex items-center gap-3 p-4 rounded-lg border ${professional.isActive === 1 ? 'bg-card' : 'bg-muted/50 opacity-60'}`}
                  data-testid={`professional-item-${professional.id}`}
                >
                  <div
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: professional.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium" data-testid={`text-professional-name-${professional.id}`}>{professional.name}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="secondary" className="text-xs" data-testid={`badge-professional-role-${professional.id}`}>
                        {professional.role === "doctor" ? "Doctor" : "Licenciado"}
                      </Badge>
                      {professional.specialty && (
                        <span className="text-sm text-muted-foreground" data-testid={`text-professional-specialty-${professional.id}`}>{professional.specialty}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEditProfessionalDialog(professional)}
                      data-testid={`button-edit-professional-${professional.id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("¿Estás seguro de eliminar este profesional médico?")) {
                          deleteProfessionalMutation.mutate(professional.id);
                        }
                      }}
                      data-testid={`button-delete-professional-${professional.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Estacionamientos</CardTitle>
          <Button onClick={openCreateParkingDialog} data-testid="button-add-parking">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Estacionamiento
          </Button>
        </CardHeader>
        <CardContent>
          {isLoadingParking ? (
            <p className="text-muted-foreground text-center py-8">Cargando...</p>
          ) : parkingList.length === 0 ? (
            <div className="text-center py-12">
              <Car className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No hay estacionamientos registrados</p>
              <p className="text-sm text-muted-foreground mt-1">Agrega estacionamientos para gestionar las reservas</p>
              <Button onClick={openCreateParkingDialog} className="mt-4" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Crear primer estacionamiento
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {parkingList.map((spot) => (
                <div
                  key={spot.id}
                  className={`flex items-center gap-3 p-4 rounded-lg border ${spot.isActive === 1 ? 'bg-card' : 'bg-muted/50 opacity-60'}`}
                  data-testid={`parking-item-${spot.id}`}
                >
                  <div
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: spot.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium" data-testid={`text-parking-name-${spot.id}`}>{spot.name}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEditParkingDialog(spot)}
                      data-testid={`button-edit-parking-${spot.id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("¿Estás seguro de eliminar este estacionamiento?")) {
                          deleteParkingMutation.mutate(spot.id);
                        }
                      }}
                      data-testid={`button-delete-parking-${spot.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Preguntas Frecuentes (FAQs)</CardTitle>
          <Button onClick={openCreateDialog} data-testid="button-add-faq">
            <Plus className="h-4 w-4 mr-2" />
            Agregar FAQ
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-center py-8">Cargando...</p>
          ) : faqsList.length === 0 ? (
            <div className="text-center py-12">
              <HelpCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No hay FAQs configuradas</p>
              <p className="text-sm text-muted-foreground mt-1">Las FAQs permiten al chatbot responder preguntas comunes de los pacientes</p>
              <Button onClick={openCreateDialog} className="mt-4" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Crear primera FAQ
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedFaqs).map(([category, categoryFaqs]) => (
                <div key={category}>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">{category}</h3>
                  <div className="space-y-2">
                    {categoryFaqs.map((faq) => (
                      <div
                        key={faq.id}
                        className={`flex items-start gap-3 p-4 rounded-lg border ${faq.isActive === 1 ? 'bg-card' : 'bg-muted/50 opacity-60'}`}
                        data-testid={`faq-item-${faq.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-medium" data-testid={`text-faq-question-${faq.id}`}>{faq.question}</p>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{faq.answer}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Badge variant={faq.isActive === 1 ? "default" : "secondary"} className="text-xs">
                            {faq.isActive === 1 ? "Activa" : "Inactiva"}
                          </Badge>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => toggleFaqMutation.mutate({ id: faq.id, isActive: faq.isActive === 1 ? 0 : 1 })}
                            data-testid={`button-toggle-faq-${faq.id}`}
                          >
                            {faq.isActive === 1 ? <ToggleRight className="h-4 w-4 text-green-500" /> : <ToggleLeft className="h-4 w-4" />}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditDialog(faq)}
                            data-testid={`button-edit-faq-${faq.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              if (confirm("¿Estás seguro de eliminar esta FAQ?")) {
                                deleteFaqMutation.mutate(faq.id);
                              }
                            }}
                            data-testid={`button-delete-faq-${faq.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showFaqDialog} onOpenChange={setShowFaqDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingFaq ? "Editar FAQ" : "Nueva FAQ"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Categoría</label>
              <Select value={faqForm.category} onValueChange={(v) => setFaqForm(prev => ({ ...prev, category: v }))}>
                <SelectTrigger data-testid="select-faq-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FAQ_CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Pregunta</label>
              <Input
                value={faqForm.question}
                onChange={(e) => setFaqForm(prev => ({ ...prev, question: e.target.value }))}
                placeholder="Ej: ¿Cuánto cuesta una sesión?"
                data-testid="input-faq-question"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Respuesta</label>
              <Textarea
                value={faqForm.answer}
                onChange={(e) => setFaqForm(prev => ({ ...prev, answer: e.target.value }))}
                placeholder="Ej: La sesión individual tiene un precio de S/150. También ofrecemos packs de 10 sesiones por S/1,500."
                rows={4}
                data-testid="input-faq-answer"
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel-faq">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={handleSaveFaq}
              disabled={createFaqMutation.isPending || updateFaqMutation.isPending}
              data-testid="button-save-faq"
            >
              {createFaqMutation.isPending || updateFaqMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showTherapistDialog} onOpenChange={(open) => {
        setShowTherapistDialog(open);
        if (!open) {
          setEditingTherapist(null);
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingTherapist ? "Editar Fisioterapeuta" : "Nuevo Fisioterapeuta"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nombre</label>
              <Input
                value={therapistForm.name}
                onChange={(e) => setTherapistForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ej: Dr. María García"
                data-testid="input-therapist-name"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Especialidad</label>
              <Input
                value={therapistForm.specialty}
                onChange={(e) => setTherapistForm(prev => ({ ...prev, specialty: e.target.value }))}
                placeholder="Ej: Rehabilitación deportiva"
                data-testid="input-therapist-specialty"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Color</label>
              <Input
                type="color"
                value={therapistForm.color}
                onChange={(e) => setTherapistForm(prev => ({ ...prev, color: e.target.value }))}
                data-testid="input-therapist-color"
              />
            </div>
            {editingTherapist && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <label className="text-sm font-medium">Disponibilidad Semanal</label>
                </div>
                <div className="space-y-3">
                  {therapistAvailabilityForm.map((entry, index) => (
                    <div key={entry.dayOfWeek} className="flex items-center gap-3" data-testid={`therapist-availability-day-${entry.dayOfWeek}`}>
                      <div className="flex items-center gap-2 min-w-[120px]">
                        <Checkbox
                          checked={entry.enabled}
                          onCheckedChange={(checked) => {
                            const updated = [...therapistAvailabilityForm];
                            updated[index] = { ...updated[index], enabled: !!checked };
                            setTherapistAvailabilityForm(updated);
                          }}
                          data-testid={`therapist-checkbox-day-${entry.dayOfWeek}`}
                        />
                        <span className="text-sm">{DAY_NAMES[entry.dayOfWeek]}</span>
                      </div>
                      <Input
                        type="time"
                        value={entry.startTime}
                        onChange={(e) => {
                          const updated = [...therapistAvailabilityForm];
                          updated[index] = { ...updated[index], startTime: e.target.value };
                          setTherapistAvailabilityForm(updated);
                        }}
                        disabled={!entry.enabled}
                        className="w-[120px]"
                        data-testid={`therapist-input-start-time-${entry.dayOfWeek}`}
                      />
                      <span className="text-sm text-muted-foreground">a</span>
                      <Input
                        type="time"
                        value={entry.endTime}
                        onChange={(e) => {
                          const updated = [...therapistAvailabilityForm];
                          updated[index] = { ...updated[index], endTime: e.target.value };
                          setTherapistAvailabilityForm(updated);
                        }}
                        disabled={!entry.enabled}
                        className="w-[120px]"
                        data-testid={`therapist-input-end-time-${entry.dayOfWeek}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel-therapist">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={handleSaveTherapist}
              disabled={createTherapistMutation.isPending || updateTherapistMutation.isPending || saveTherapistAvailabilityMutation.isPending}
              data-testid="button-save-therapist"
            >
              {createTherapistMutation.isPending || updateTherapistMutation.isPending || saveTherapistAvailabilityMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showProfessionalDialog} onOpenChange={(open) => {
        setShowProfessionalDialog(open);
        if (!open) {
          setEditingProfessional(null);
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingProfessional ? "Editar Profesional Médico" : "Nuevo Profesional Médico"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nombre</label>
              <Input
                value={professionalForm.name}
                onChange={(e) => setProfessionalForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ej: Dr. Carlos López"
                data-testid="input-professional-name"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Rol</label>
              <Select value={professionalForm.role} onValueChange={(v) => setProfessionalForm(prev => ({ ...prev, role: v }))}>
                <SelectTrigger data-testid="select-professional-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="doctor">Doctor</SelectItem>
                  <SelectItem value="licensed">Licenciado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Especialidad</label>
              <Input
                value={professionalForm.specialty}
                onChange={(e) => setProfessionalForm(prev => ({ ...prev, specialty: e.target.value }))}
                placeholder="Ej: Medicina Física y Rehabilitación"
                data-testid="input-professional-specialty"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Color</label>
              <Input
                type="color"
                value={professionalForm.color}
                onChange={(e) => setProfessionalForm(prev => ({ ...prev, color: e.target.value }))}
                data-testid="input-professional-color"
              />
            </div>
            {editingProfessional && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <label className="text-sm font-medium">Disponibilidad Semanal</label>
                </div>
                <div className="space-y-3">
                  {availabilityForm.map((entry, index) => (
                    <div key={entry.dayOfWeek} className="flex items-center gap-3" data-testid={`availability-day-${entry.dayOfWeek}`}>
                      <div className="flex items-center gap-2 min-w-[120px]">
                        <Checkbox
                          checked={entry.enabled}
                          onCheckedChange={(checked) => {
                            const updated = [...availabilityForm];
                            updated[index] = { ...updated[index], enabled: !!checked };
                            setAvailabilityForm(updated);
                          }}
                          data-testid={`checkbox-day-${entry.dayOfWeek}`}
                        />
                        <span className="text-sm">{DAY_NAMES[entry.dayOfWeek]}</span>
                      </div>
                      <Input
                        type="time"
                        value={entry.startTime}
                        onChange={(e) => {
                          const updated = [...availabilityForm];
                          updated[index] = { ...updated[index], startTime: e.target.value };
                          setAvailabilityForm(updated);
                        }}
                        disabled={!entry.enabled}
                        className="w-[120px]"
                        data-testid={`input-start-time-${entry.dayOfWeek}`}
                      />
                      <span className="text-sm text-muted-foreground">a</span>
                      <Input
                        type="time"
                        value={entry.endTime}
                        onChange={(e) => {
                          const updated = [...availabilityForm];
                          updated[index] = { ...updated[index], endTime: e.target.value };
                          setAvailabilityForm(updated);
                        }}
                        disabled={!entry.enabled}
                        className="w-[120px]"
                        data-testid={`input-end-time-${entry.dayOfWeek}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel-professional">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={handleSaveProfessional}
              disabled={createProfessionalMutation.isPending || updateProfessionalMutation.isPending || saveAvailabilityMutation.isPending}
              data-testid="button-save-professional"
            >
              {createProfessionalMutation.isPending || updateProfessionalMutation.isPending || saveAvailabilityMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showParkingDialog} onOpenChange={setShowParkingDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingParking ? "Editar Estacionamiento" : "Nuevo Estacionamiento"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nombre</label>
              <Input
                value={parkingForm.name}
                onChange={(e) => setParkingForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ej: Estacionamiento 1"
                data-testid="input-parking-name"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Color</label>
              <Input
                type="color"
                value={parkingForm.color}
                onChange={(e) => setParkingForm(prev => ({ ...prev, color: e.target.value }))}
                data-testid="input-parking-color"
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel-parking">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={handleSaveParking}
              disabled={createParkingMutation.isPending || updateParkingMutation.isPending}
              data-testid="button-save-parking"
            >
              {createParkingMutation.isPending || updateParkingMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEquipmentDialog} onOpenChange={setShowEquipmentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEquipment ? "Editar Equipo" : "Nuevo Equipo"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nombre</label>
              <Input
                value={equipmentForm.name}
                onChange={(e) => setEquipmentForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ej: Ultrasonido"
                data-testid="input-equipment-name"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Precio Base por Sesión (S/)</label>
              <Input
                type="number"
                step="0.01"
                value={equipmentForm.basePricePerSession}
                onChange={(e) => setEquipmentForm(prev => ({ ...prev, basePricePerSession: e.target.value }))}
                data-testid="input-equipment-price"
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel-equipment">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={handleSaveEquipment}
              disabled={createEquipmentMutation.isPending || updateEquipmentMutation.isPending}
              data-testid="button-save-equipment"
            >
              {createEquipmentMutation.isPending || updateEquipmentMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showInsuranceDialog} onOpenChange={setShowInsuranceDialog}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingInsurance ? "Editar Plan de Seguro" : "Nuevo Plan de Seguro"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nombre del Plan</label>
              <Input
                value={insuranceForm.name}
                onChange={(e) => setInsuranceForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ej: Seguro Rímac"
                data-testid="input-insurance-name"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Precio Sesión Individual (S/) - Dejar vacío para usar precio base</label>
              <Input
                type="number"
                step="0.01"
                value={insuranceForm.individualSessionPrice}
                onChange={(e) => setInsuranceForm(prev => ({ ...prev, individualSessionPrice: e.target.value }))}
                placeholder="Precio base por defecto"
                data-testid="input-insurance-session-price"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Precio Total del Pack (S/) - Dejar vacío para usar precio base</label>
              <Input
                type="number"
                step="0.01"
                value={insuranceForm.packPrice}
                onChange={(e) => setInsuranceForm(prev => ({ ...prev, packPrice: e.target.value }))}
                placeholder="Precio base por defecto"
                data-testid="input-insurance-pack-price"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Sesiones en Pack - Dejar vacío para usar valor base</label>
              <Input
                type="number"
                value={insuranceForm.packSessionCount}
                onChange={(e) => setInsuranceForm(prev => ({ ...prev, packSessionCount: e.target.value }))}
                placeholder="Valor base por defecto"
                data-testid="input-insurance-pack-count"
              />
            </div>
            {editingInsurance && equipmentList.length > 0 && (
              <div className="space-y-3">
                <label className="text-sm font-medium">Precios de Equipos para este Plan</label>
                <p className="text-xs text-muted-foreground">Dejar vacío para usar el precio base del equipo</p>
                {equipmentList.filter(e => e.isActive === 1).map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <span className="text-sm flex-1 min-w-0">{item.name} (Base: S/ {item.basePricePerSession})</span>
                    <Input
                      type="number"
                      step="0.01"
                      value={insuranceEquipmentPrices[item.id] || ""}
                      onChange={(e) => setInsuranceEquipmentPrices(prev => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Precio base"
                      className="w-[140px]"
                      data-testid={`input-insurance-equipment-price-${item.id}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel-insurance">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={handleSaveInsurance}
              disabled={createInsurancePlanMutation.isPending || updateInsurancePlanMutation.isPending || saveInsuranceEquipmentPricingMutation.isPending}
              data-testid="button-save-insurance"
            >
              {createInsurancePlanMutation.isPending || updateInsurancePlanMutation.isPending || saveInsuranceEquipmentPricingMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
