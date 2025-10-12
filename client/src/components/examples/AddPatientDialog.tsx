import AddPatientDialog from '../AddPatientDialog';

export default function AddPatientDialogExample() {
  return (
    <div className="p-6">
      <AddPatientDialog 
        onAddPatient={(patient) => console.log('Nuevo paciente:', patient)}
      />
    </div>
  );
}