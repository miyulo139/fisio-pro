import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import ThemeToggle from "@/components/ThemeToggle";
import Dashboard from "@/pages/Dashboard";
import Pacientes from "@/pages/Pacientes";
import PatientDetail from "@/pages/PatientDetail";
import Citas from "@/pages/Citas";
import Ejercicios from "@/pages/Ejercicios";
import Estadisticas from "@/pages/Estadisticas";
import WhatsApp from "@/pages/WhatsApp";
import Configuracion from "@/pages/Configuracion";
import PortalPaciente from "@/pages/PortalPaciente";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/pacientes" component={Pacientes} />
      <Route path="/pacientes/:id" component={PatientDetail} />
      <Route path="/citas" component={Citas} />
      <Route path="/ejercicios" component={Ejercicios} />
      <Route path="/estadisticas" component={Estadisticas} />
      <Route path="/whatsapp" component={WhatsApp} />
      <Route path="/configuracion" component={Configuracion} />
      <Route path="/portal-paciente" component={PortalPaciente} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <div className="flex flex-col flex-1 min-w-0">
              <header className="flex items-center justify-between px-6 py-4 border-b bg-card">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <ThemeToggle />
              </header>
              <main className="flex-1 overflow-auto bg-background">
                <Router />
              </main>
            </div>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}