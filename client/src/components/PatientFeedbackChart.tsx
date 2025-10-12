import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Star } from 'lucide-react';

interface FeedbackChartProps {
  data: {
    category: string;
    score: number;
    responses: number;
  }[];
}

export default function PatientFeedbackChart({ data }: FeedbackChartProps) {
  const getColorByScore = (score: number) => {
    if (score >= 4.5) return 'hsl(var(--chart-1))'; // Excelente - azul
    if (score >= 4.0) return 'hsl(var(--chart-2))'; // Muy bueno - verde
    if (score >= 3.5) return 'hsl(var(--chart-3))'; // Bueno - amarillo
    if (score >= 3.0) return 'hsl(var(--chart-4))'; // Regular - naranja
    return 'hsl(var(--chart-5))'; // Bajo - rojo
  };

  const averageScore = data.length > 0 
    ? (data.reduce((acc, item) => acc + item.score, 0) / data.length).toFixed(1)
    : '0.0';

  const totalResponses = data.reduce((acc, item) => acc + item.responses, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <CardTitle className="text-lg">Encuestas de Satisfacción</CardTitle>
          <div className="flex items-center gap-3 bg-primary/10 px-4 py-2 rounded-lg">
            <Star className="h-5 w-5 text-primary fill-primary" />
            <div>
              <div className="text-2xl font-bold text-foreground">{averageScore}</div>
              <div className="text-xs text-muted-foreground">{totalResponses} respuestas</div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="category" 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickLine={{ stroke: 'hsl(var(--border))' }}
            />
            <YAxis 
              domain={[0, 5]}
              ticks={[0, 1, 2, 3, 4, 5]}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickLine={{ stroke: 'hsl(var(--border))' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '6px',
                color: 'hsl(var(--foreground))'
              }}
              formatter={(value: number, name: string, props: any) => [
                `${value.toFixed(1)} / 5.0 (${props.payload.responses} respuestas)`,
                'Puntuación'
              ]}
            />
            <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={60}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getColorByScore(entry.score)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: 'hsl(var(--chart-1))' }}></div>
            <span className="text-muted-foreground">4.5-5.0</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: 'hsl(var(--chart-2))' }}></div>
            <span className="text-muted-foreground">4.0-4.4</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: 'hsl(var(--chart-3))' }}></div>
            <span className="text-muted-foreground">3.5-3.9</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: 'hsl(var(--chart-4))' }}></div>
            <span className="text-muted-foreground">3.0-3.4</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: 'hsl(var(--chart-5))' }}></div>
            <span className="text-muted-foreground">&lt;3.0</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}