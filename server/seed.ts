import { db } from "./db";
import { patients, therapists, appointments, exercises, patientFeedback, medicalProfessionals, medicalAvailability, parkingSpots } from "@shared/schema";

async function seed() {
  console.log("🌱 Seeding database...");

  try {
    // Seed Patients
    console.log("Creating patients...");
    const patientData = [
      { name: 'María González', phone: '+34 612 345 678', email: 'maria.gonzalez@email.com' },
      { name: 'Carlos Rodríguez', phone: '+34 623 456 789', email: 'carlos.rodriguez@email.com' },
      { name: 'Ana Martínez', phone: '+34 634 567 890', email: 'ana.martinez@email.com' },
      { name: 'Juan López', phone: '+34 645 678 901', email: 'juan.lopez@email.com' },
      { name: 'Laura Fernández', phone: '+34 656 789 012', email: 'laura.fernandez@email.com' },
      { name: 'Pedro Sánchez', phone: '+34 667 890 123', email: 'pedro.sanchez@email.com' },
      { name: 'Isabel Torres', phone: '+34 678 901 234', email: 'isabel.torres@email.com' },
      { name: 'Miguel Ruiz', phone: '+34 689 012 345', email: 'miguel.ruiz@email.com' },
      { name: 'Carmen Díaz', phone: '+34 690 123 456', email: 'carmen.diaz@email.com' },
      { name: 'Roberto García', phone: '+34 601 234 567', email: 'roberto.garcia@email.com' },
      { name: 'Lucía Moreno', phone: '+34 612 345 789', email: 'lucia.moreno@email.com' },
      { name: 'David Jiménez', phone: '+34 623 456 890', email: 'david.jimenez@email.com' },
    ];

    const createdPatients = await db.insert(patients).values(patientData).returning();
    console.log(`✅ Created ${createdPatients.length} patients`);

    // Seed Therapists
    console.log("Creating therapists...");
    const therapistData = [
      { name: 'Dr. Alejandro Vargas', specialty: 'Traumatología Deportiva', color: '#4A90D9' },
      { name: 'Dra. Sofía Mendoza', specialty: 'Rehabilitación Neurológica', color: '#E74C8B' },
      { name: 'Dr. Ricardo Paredes', specialty: 'Fisioterapia Pediátrica', color: '#F5A623' },
      { name: 'Dra. Camila Ríos', specialty: 'Terapia Manual', color: '#7B68EE' },
    ];

    const createdTherapists = await db.insert(therapists).values(therapistData).returning();
    console.log(`✅ Created ${createdTherapists.length} therapists`);

    // Seed Exercises
    console.log("Creating exercises...");
    const exerciseData = [
      { name: 'Estiramiento de cuello lateral', category: 'Cervical', duration: '5 min', difficulty: 'Fácil' as const, imageUrl: '/assets/neck-lateral-stretch.jpg' },
      { name: 'Rotación cervical controlada', category: 'Cervical', duration: '8 min', difficulty: 'Moderado' as const, imageUrl: '/assets/cervical-rotation.jpg' },
      { name: 'Fortalecimiento trapecio superior', category: 'Cervical', duration: '10 min', difficulty: 'Avanzado' as const, imageUrl: null },
      { name: 'Estiramiento lumbar en flexión', category: 'Lumbar', duration: '6 min', difficulty: 'Fácil' as const, imageUrl: null },
      { name: 'Puente de glúteos', category: 'Lumbar', duration: '8 min', difficulty: 'Moderado' as const, imageUrl: '/assets/glute-bridge.jpg' },
      { name: 'Plancha abdominal modificada', category: 'Lumbar', duration: '7 min', difficulty: 'Moderado' as const, imageUrl: '/assets/modified-plank.jpg' },
      { name: 'Elevación de rodilla al pecho', category: 'Rodilla', duration: '5 min', difficulty: 'Fácil' as const, imageUrl: null },
      { name: 'Sentadillas isométricas', category: 'Rodilla', duration: '10 min', difficulty: 'Avanzado' as const, imageUrl: null },
      { name: 'Flexión plantar con banda', category: 'Tobillo', duration: '6 min', difficulty: 'Moderado' as const, imageUrl: null },
      { name: 'Equilibrio en una pierna', category: 'Tobillo', duration: '8 min', difficulty: 'Avanzado' as const, imageUrl: null },
      { name: 'Círculos de hombro', category: 'Hombro', duration: '5 min', difficulty: 'Fácil' as const, imageUrl: '/assets/shoulder-circles.jpg' },
      { name: 'Rotación externa con banda', category: 'Hombro', duration: '9 min', difficulty: 'Moderado' as const, imageUrl: null },
    ];

    const createdExercises = await db.insert(exercises).values(exerciseData).returning();
    console.log(`✅ Created ${createdExercises.length} exercises`);

    // Seed Appointments
    console.log("Creating appointments...");
    const appointmentData = [
      // Completed appointments
      { patientId: createdPatients[0].id, date: '2025-10-08', time: '09:00', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[1].id, date: '2025-10-08', time: '10:30', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[2].id, date: '2025-10-09', time: '14:00', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[3].id, date: '2025-10-09', time: '16:00', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[4].id, date: '2025-10-10', time: '09:30', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[5].id, date: '2025-10-10', time: '11:00', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[6].id, date: '2025-10-10', time: '14:30', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[7].id, date: '2025-10-10', time: '16:00', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[8].id, date: '2025-10-11', time: '09:00', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[4].id, date: '2025-10-11', time: '11:30', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[2].id, date: '2025-10-11', time: '14:00', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[9].id, date: '2025-10-11', time: '16:30', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[10].id, date: '2025-10-12', time: '09:00', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[11].id, date: '2025-10-12', time: '10:30', status: 'completed' as const, price: '150.00' },
      { patientId: createdPatients[2].id, date: '2025-10-12', time: '14:00', status: 'completed' as const, price: '150.00' },
      
      // Future scheduled appointments
      { patientId: createdPatients[0].id, date: '2025-10-15', time: '09:00', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[1].id, date: '2025-10-15', time: '09:30', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[2].id, date: '2025-10-15', time: '10:00', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[3].id, date: '2025-10-15', time: '10:30', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[4].id, date: '2025-10-15', time: '11:00', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[5].id, date: '2025-10-15', time: '11:30', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[6].id, date: '2025-10-15', time: '12:00', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[7].id, date: '2025-10-15', time: '12:30', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[8].id, date: '2025-10-15', time: '14:00', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[9].id, date: '2025-10-15', time: '14:30', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[10].id, date: '2025-10-15', time: '15:00', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[11].id, date: '2025-10-15', time: '15:30', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[0].id, date: '2025-10-16', time: '10:00', status: 'scheduled' as const, price: '150.00' },
      { patientId: createdPatients[1].id, date: '2025-10-16', time: '14:00', status: 'scheduled' as const, price: '150.00' },
    ];

    const createdAppointments = await db.insert(appointments).values(appointmentData).returning();
    console.log(`✅ Created ${createdAppointments.length} appointments`);

    // Seed Patient Feedback
    console.log("Creating patient feedback...");
    const categories = ['Atención', 'Instalaciones', 'Resultados', 'Puntualidad', 'Comunicación'];
    const feedbackData = [];

    for (const patient of createdPatients.slice(0, 8)) {
      for (const category of categories) {
        const baseScore = 4.5 + Math.random() * 0.5; // 4.5 to 5.0
        feedbackData.push({
          patientId: patient.id,
          appointmentId: null,
          category,
          score: baseScore.toFixed(1),
          comment: null,
        });
      }
    }

    const createdFeedback = await db.insert(patientFeedback).values(feedbackData).returning();
    console.log(`✅ Created ${createdFeedback.length} feedback entries`);

    console.log("✅ Database seeded successfully!");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

seed()
  .then(() => {
    console.log("✅ Seed completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  });
