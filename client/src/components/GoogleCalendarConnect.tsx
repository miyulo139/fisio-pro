import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SyncStatus {
  connected: boolean;
  lastSyncTime: string | null;
  syncInProgress: boolean;
}

interface SyncResult {
  synced: boolean;
  deletedFromLocal: string[];
  errors: string[];
  lastSyncTime: string;
}

export default function GoogleCalendarConnect() {
  const { toast } = useToast();
  
  const { data: status, isLoading } = useQuery<{ connected: boolean }>({
    queryKey: ['/api/google-calendar/status'],
  });

  const { data: syncStatus, refetch: refetchSyncStatus } = useQuery<SyncStatus>({
    queryKey: ['/api/google-calendar/sync-status'],
    refetchInterval: 30000,
  });

  const syncMutation = useMutation({
    mutationFn: async (): Promise<SyncResult> => {
      const response = await apiRequest('POST', '/api/google-calendar/sync');
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/appointments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/google-calendar/sync-status'] });
      refetchSyncStatus();
      
      if (data.deletedFromLocal.length > 0) {
        toast({
          title: "Sincronización completada",
          description: `${data.deletedFromLocal.length} cita(s) eliminada(s) que fueron borradas de Google Calendar`,
        });
      } else {
        toast({
          title: "Sincronización completada",
          description: "Todo está sincronizado correctamente",
        });
      }
    },
    onError: () => {
      toast({
        title: "Error de sincronización",
        description: "No se pudo sincronizar con Google Calendar",
        variant: "destructive",
      });
    },
  });

  const formatLastSync = (isoString: string | null) => {
    if (!isoString) return 'Nunca';
    const date = new Date(isoString);
    return date.toLocaleString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    });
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
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <Calendar className="h-6 w-6 text-primary" />
            <div>
              <CardTitle>Sincronización con Google Calendar</CardTitle>
              <CardDescription className="mt-1">
                Sincronización automática bidireccional cada 2 minutos
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {isConnected && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => syncMutation.mutate()}
                disabled={syncMutation.isPending || syncStatus?.syncInProgress}
                data-testid="button-sync-calendar"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${syncMutation.isPending || syncStatus?.syncInProgress ? 'animate-spin' : ''}`} />
                {syncMutation.isPending || syncStatus?.syncInProgress ? 'Sincronizando...' : 'Sincronizar ahora'}
              </Button>
            )}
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
            <div className="flex items-center justify-between text-sm text-muted-foreground bg-muted p-2 rounded">
              <span>Última sincronización:</span>
              <span className="font-medium" data-testid="text-last-sync">
                {formatLastSync(syncStatus?.lastSyncTime || null)}
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                <span>Las citas nuevas se crean automáticamente en Google Calendar</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                <span>Los cambios en Google Calendar se reflejan en guIA</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                <span>Si eliminas un evento en Google Calendar, se elimina de guIA</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                <span>Se incluyen recordatorios automáticos (30 min y 1 día antes)</span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
