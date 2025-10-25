import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function GoogleCalendarConnect() {
  const { toast } = useToast();

  const { data: status, isLoading } = useQuery<{ connected: boolean; hasTokens: boolean }>({
    queryKey: ['/api/google-calendar/status'],
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/google-calendar/disconnect', {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/google-calendar/status'] });
      toast({
        title: "Desconectado",
        description: "Google Calendar ha sido desconectado exitosamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo desconectar Google Calendar",
        variant: "destructive",
      });
    },
  });

  const handleConnect = async () => {
    try {
      const response = await fetch('/api/auth/google/url');
      const data = await response.json();
      
      if (data.authUrl) {
        // Open Google auth in a new window
        window.location.href = data.authUrl;
      } else {
        toast({
          title: "Error",
          description: "No se pudo obtener la URL de autorización. Verifica que las credenciales de Google estén configuradas.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al conectar con Google Calendar",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Calendar className="h-6 w-6 text-primary" />
            <CardTitle>Google Calendar</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse h-20 bg-muted rounded"></div>
        </CardContent>
      </Card>
    );
  }

  const isConnected = status?.connected || false;

  return (
    <Card data-testid="google-calendar-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calendar className="h-6 w-6 text-primary" />
            <div>
              <CardTitle>Sincronización con Google Calendar</CardTitle>
              <CardDescription className="mt-1">
                Sincroniza automáticamente las citas con tu calendario
              </CardDescription>
            </div>
          </div>
          {isConnected ? (
            <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Conectado
            </Badge>
          ) : (
            <Badge variant="outline">
              <AlertCircle className="h-3 w-3 mr-1" />
              No conectado
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isConnected ? (
          <>
            <p className="text-sm text-muted-foreground">
              Conecta tu cuenta de Google para que las citas se sincronicen automáticamente con Google Calendar.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button 
                onClick={handleConnect}
                data-testid="button-connect-google-calendar"
              >
                <Calendar className="h-4 w-4 mr-2" />
                Conectar Google Calendar
              </Button>
              <Button
                variant="outline"
                onClick={() => window.open('/GOOGLE_CALENDAR_SETUP.md', '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Ver Guía de Configuración
              </Button>
            </div>
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">
                <strong>Nota:</strong> Necesitarás configurar las credenciales de Google Cloud Console. 
                Consulta la guía de configuración para más detalles.
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                <span>Las citas nuevas se crean automáticamente en Google Calendar</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                <span>Los cambios de estado se actualizan en tiempo real</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                <span>Se incluyen recordatorios automáticos (30 min y 1 día antes)</span>
              </div>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="outline"
                  data-testid="button-disconnect-google-calendar"
                >
                  Desconectar Google Calendar
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Desconectar Google Calendar?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Las citas futuras no se sincronizarán automáticamente. 
                    Los eventos ya creados en Google Calendar permanecerán sin cambios.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => disconnectMutation.mutate()}
                    disabled={disconnectMutation.isPending}
                  >
                    {disconnectMutation.isPending ? 'Desconectando...' : 'Desconectar'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </CardContent>
    </Card>
  );
}