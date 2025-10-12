import AddAppointmentDialog from '../AddAppointmentDialog';

export default function AddAppointmentDialogExample() {
  return (
    <div className="p-6">
      <AddAppointmentDialog 
        onAddAppointment={(appointment) => console.log('Nueva cita:', appointment)}
      />
    </div>
  );
}