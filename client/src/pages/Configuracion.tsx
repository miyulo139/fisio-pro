import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, MessageCircle, HelpCircle, ToggleLeft, ToggleRight, UserCog } from "lucide-react";
import type { Faq, Therapist } from "@shared/schema";

const FAQ_CATEGORIES = ["General", "Precios", "Servicios", "Horarios", "Tratamientos", "Ubicación"];

export default function Configuracion() {
  const { toast } = useToast();
  const [showFaqDialog, setShowFaqDialog] = useState(false);
  const [editingFaq, setEditingFaq] = useState<Faq | null>(null);
  const [faqForm, setFaqForm] = useState({ question: "", answer: "", category: "General" });

  const [showTherapistDialog, setShowTherapistDialog] = useState(false);
  const [editingTherapist, setEditingTherapist] = useState<Therapist | null>(null);
  const [therapistForm, setTherapistForm] = useState({ name: "", specialty: "", color: "#64B6AC" });

  const { data: faqsList = [], isLoading } = useQuery<Faq[]>({
    queryKey: ["/api/faqs"],
  });

  const { data: whatsappStatus } = useQuery<{ connected: boolean }>({
    queryKey: ["/api/whatsapp/status"],
  });

  const { data: therapistsList = [], isLoading: isLoadingTherapists } = useQuery<Therapist[]>({
    queryKey: ["/api/therapists"],
  });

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

  function resetTherapistForm() {
    setTherapistForm({ name: "", specialty: "", color: "#64B6AC" });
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
    } else {
      createTherapistMutation.mutate(data);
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

      <Dialog open={showTherapistDialog} onOpenChange={setShowTherapistDialog}>
        <DialogContent>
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
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel-therapist">Cancelar</Button>
            </DialogClose>
            <Button
              onClick={handleSaveTherapist}
              disabled={createTherapistMutation.isPending || updateTherapistMutation.isPending}
              data-testid="button-save-therapist"
            >
              {createTherapistMutation.isPending || updateTherapistMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
