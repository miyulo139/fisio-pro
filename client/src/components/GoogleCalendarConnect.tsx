import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, CheckCircle2, AlertCircle } from 'lucide-react';

export default function GoogleCalendarConnect() {
  const { data: status, isLoading } = useQuery<{ connected: boolean }>({
    queryKey: ['/api/google-calendar/status'],
  });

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
              La conexión con Google Calendar se gestiona automáticamente a través de la integración de Replit.
            </p>
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">
                <strong>Nota:</strong> La integración ya está configurada. Si no ves el estado como "Conectado", 
                verifica la configuración de la integración de Google Calendar en el panel de Replit.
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
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                <span>Los eventos de Google Calendar se muestran en el calendario</span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
