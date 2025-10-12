import CalendarView from '../CalendarView';

export default function CalendarViewExample() {
  const appointmentsByDate = {
    '2025-10-15': 3,
    '2025-10-16': 2,
    '2025-10-17': 4,
    '2025-10-20': 5,
  };

  return (
    <div className="p-6">
      <CalendarView 
        onDateSelect={(date) => console.log('Fecha seleccionada:', date)}
        appointmentsByDate={appointmentsByDate}
      />
    </div>
  );
}