import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "wouter";

interface Patient {
  id: string;
  name: string;
  phone: string;
  email: string;
  requiresExclusiveSlot?: number;
  lastVisit?: string;
  totalSessions?: number;
}

interface PatientsTableProps {
  patients: Patient[];
  onViewDetails?: (id: string) => void;
}

export default function PatientsTable({ patients, onViewDetails }: PatientsTableProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="font-semibold">Paciente</TableHead>
            <TableHead className="font-semibold">Contacto</TableHead>
            {patients.some(p => p.lastVisit) && <TableHead className="font-semibold">Última Visita</TableHead>}
            {patients.some(p => p.totalSessions !== undefined) && <TableHead className="text-center font-semibold">Sesiones</TableHead>}
            <TableHead className="text-right font-semibold">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {patients.map((patient) => (
            <TableRow key={patient.id} className="hover-elevate">
              <TableCell>
                <Link href={`/pacientes/${patient.id}`}>
                  <div className="flex items-center gap-3 cursor-pointer hover-elevate rounded-md p-2 -m-2">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                        {getInitials(patient.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-primary" data-testid={`patient-name-${patient.id}`}>
                      {patient.name}
                    </span>
                    {patient.requiresExclusiveSlot === 1 && (
                      <Badge variant="outline" className="text-[10px] ml-1">Exclusiva</Badge>
                    )}
                  </div>
                </Link>
              </TableCell>
              <TableCell>
                <div className="space-y-1">
                  <div className="text-sm">{patient.phone}</div>
                  <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                    {patient.email}
                  </div>
                </div>
              </TableCell>
              {patients.some(p => p.lastVisit) && (
                <TableCell>
                  <span className="text-sm">{patient.lastVisit || '-'}</span>
                </TableCell>
              )}
              {patients.some(p => p.totalSessions !== undefined) && (
                <TableCell className="text-center">
                  <span className="font-semibold">{patient.totalSessions || 0}</span>
                </TableCell>
              )}
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewDetails?.(patient.id)}
                  data-testid={`button-view-patient-${patient.id}`}
                >
                  Ver Detalles
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}