import RevenueChart from '../RevenueChart';

export default function RevenueChartExample() {
  const mockData = [
    { date: '1 Oct', revenue: 450 },
    { date: '5 Oct', revenue: 600 },
    { date: '10 Oct', revenue: 800 },
    { date: '15 Oct', revenue: 550 },
    { date: '20 Oct', revenue: 900 },
    { date: '25 Oct', revenue: 750 },
    { date: '30 Oct', revenue: 650 },
  ];

  return (
    <div className="p-6">
      <RevenueChart data={mockData} />
    </div>
  );
}