import OccupancyChart from '../OccupancyChart';

export default function OccupancyChartExample() {
  const mockData = [
    { day: 'Lun', sessions: 5 },
    { day: 'Mar', sessions: 8 },
    { day: 'Mié', sessions: 6 },
    { day: 'Jue', sessions: 9 },
    { day: 'Vie', sessions: 7 },
    { day: 'Sáb', sessions: 4 },
    { day: 'Dom', sessions: 0 },
  ];

  return (
    <div className="p-6">
      <OccupancyChart data={mockData} />
    </div>
  );
}