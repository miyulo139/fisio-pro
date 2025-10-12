import { AppSidebar } from '../AppSidebar';
import { SidebarProvider } from "@/components/ui/sidebar";

export default function AppSidebarExample() {
  return (
    <SidebarProvider>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex-1 p-6">
          <h1 className="text-2xl font-bold">Contenido Principal</h1>
          <p className="text-muted-foreground mt-2">El sidebar está funcionando correctamente</p>
        </div>
      </div>
    </SidebarProvider>
  );
}