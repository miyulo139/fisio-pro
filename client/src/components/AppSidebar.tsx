import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import { LayoutDashboard, Users, Calendar, Settings, Activity, Dumbbell, Heart, MessageCircle } from "lucide-react";
import { Link, useLocation } from "wouter";

const menuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: LayoutDashboard,
  },
  {
    title: "Pacientes",
    url: "/pacientes",
    icon: Users,
  },
  {
    title: "Citas",
    url: "/citas",
    icon: Calendar,
  },
  {
    title: "Ejercicios",
    url: "/ejercicios",
    icon: Dumbbell,
  },
  {
    title: "Estadísticas",
    url: "/estadisticas",
    icon: Activity,
  },
  {
    title: "WhatsApp",
    url: "/whatsapp",
    icon: MessageCircle,
  },
  {
    title: "Configuración",
    url: "/configuracion",
    icon: Settings,
  },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar className="border-none">
      <SidebarHeader className="border-b border-white/10 p-6">
        <div className="flex items-center gap-2">
          <div className="bg-white/10 p-2 rounded-lg">
            <Heart className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">guIA</h2>
            <p className="text-xs text-white/70">Gestión Médica</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-3 py-4">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url}
                    className="sidebar-item-hover rounded-lg px-3 py-2.5 text-white hover:bg-white/10 data-[active=true]:bg-white/15"
                  >
                    <Link 
                      href={item.url} 
                      data-testid={`link-${item.title.toLowerCase()}`}
                      onClick={() => setOpenMobile(false)}
                    >
                      <item.icon className="h-5 w-5" />
                      <span className="font-medium">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}