import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, User } from "lucide-react";

interface AppointmentCardProps {
  id: string;
  patientName: string;
  date: string;
  time: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  price: number;
  therapistName?: string;
  therapistColor?: string;
  onComplete?: (id: string) => void;
  onCancel?: (id: string) => void;
}

const statusConfig = {
  scheduled: { label: 'Programada', className: 'bg-chart-3/10 text-chart-3 border-chart-3/20' },
  completed: { label: 'Completada', className: 'bg-chart-2/10 text-chart-2 border-chart-2/20' },
  cancelled: { label: 'Cancelada', className: 'bg-destructive/10 text-destructive border-destructive/20' },
};

export default function AppointmentCard({
  id,
  patientName,
  date,
  time,
  status,
  price,
  therapistName,
  therapistColor,
  onComplete,
  onCancel
}: AppointmentCardProps) {
  const config = statusConfig[status];

  return (
    <Card className="hover-elevate">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <h4 className="font-semibold truncate" data-testid={`appointment-patient-${id}`}>
                {patientName}
              </h4>
            </div>
            {therapistName && (
              <div className="flex items-center gap-2 text-sm mb-1">
                <div
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: therapistColor || '#888' }}
                />
                <span className="text-muted-foreground truncate" data-testid={`appointment-therapist-${id}`}>
                  {therapistName}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>{date} - {time}</span>
            </div>
            <p className="text-sm font-mono font-semibold mt-2" data-testid={`appointment-price-${id}`}>
              S/{price}
            </p>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <Badge variant="outline" className={config.className}>
              {config.label}
            </Badge>
            {status === 'scheduled' && (
              <div className="flex gap-1">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => onComplete?.(id)}
                  data-testid={`button-complete-${id}`}
                >
                  Completar
                </Button>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => onCancel?.(id)}
                  data-testid={`button-cancel-${id}`}
                >
                  Cancelar
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}