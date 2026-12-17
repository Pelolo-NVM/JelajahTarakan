import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function utcDateDaysFromNow(days: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days)
  );
}

async function main() {
  console.log("Menyiapkan seed data JelajahTarakan...");

  const passwordHash = await bcrypt.hash("Password123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@jelajahtarakan.id" },
    update: { name: "Admin JelajahTarakan", role: "ADMIN", passwordHash },
    create: {
      name: "Admin JelajahTarakan",
      email: "admin@jelajahtarakan.id",
      passwordHash,
      role: "ADMIN",
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "pengelola@jelajahtarakan.id" },
    update: { name: "Pengelola Wisata Tarakan", role: "MANAGER", passwordHash },
    create: {
      name: "Pengelola Wisata Tarakan",
      email: "pengelola@jelajahtarakan.id",
      passwordHash,
      role: "MANAGER",
    },
  });

  const traveler = await prisma.user.upsert({
    where: { email: "wisatawan@jelajahtarakan.id" },
    update: { name: "Wisatawan Demo", role: "USER", passwordHash },
    create: {
      name: "Wisatawan Demo",
      email: "wisatawan@jelajahtarakan.id",
      passwordHash,
      role: "USER",
    },
  });

  const destinationsData = [
    {
      name: "Kawasan Konservasi Mangrove & Bekantan (KKMB)",
      slug: "kawasan-konservasi-mangrove-bekantan-kkmb",
      location: "Jl. Gajah Mada, Karang Rejo, Tarakan Barat",
      description:
        "Hutan konservasi mangrove di tengah Kota Tarakan yang menjadi habitat alami satwa endemik Kalimantan, Bekantan (Nasalis larvatus). Pengunjung dapat menyusuri jembatan kayu sepanjang kawasan sambil mengamati ekosistem bakau dan satwa liar pada pagi serta sore hari.",
      facilities:
        "Jembatan kayu observasi, menara pandang, pusat informasi konservasi, musala, toilet, area parkir",
      ticketPrice: 15000,
      imageUrl: "/images/destinations/kkmb-tarakan.jpg",
      managerId: manager.id,
    },
    {
      name: "Pantai Amal Tarakan",
      slug: "pantai-amal-tarakan",
      location: "Kelurahan Pantai Amal, Tarakan Timur",
      description:
        "Kawasan pesisir timur Pulau Tarakan dengan hamparan pasir landai, deretan pohon kelapa, dan panorama matahari terbit serta senja di tepi Laut Sulawesi. Pengunjung juga dapat menikmati kuliner laut segar khas Tarakan di sepanjang area wisata.",
      facilities:
        "Gazebo tepi pantai, area kuliner pesisir, kamar bilas, musala, area parkir luas",
      ticketPrice: 10000,
      imageUrl: "/images/destinations/pantai-amal.jpg",
      managerId: manager.id,
    },
    {
      name: "Museum Sejarah Tarakan (Bunker Jepang)",
      slug: "museum-sejarah-tarakan-bunker-jepang",
      location: "Jl. Pulau Banda, Kampung Satu Skip, Tarakan Tengah",
      description:
        "Situs bersejarah peninggalan Perang Dunia II yang menyimpan jejak Pertempuran Tarakan tahun 1942 hingga 1945. Area museum mencakup bangunan bunker pertahanan beton, koleksi artefak perang, serta dokumentasi sejarah lokal Kota Tarakan.",
      facilities:
        "Ruang pamer artefak, bunker pertahanan asli, papan informasi sejarah, pemandu lokal, area parkir",
      ticketPrice: 10000,
      imageUrl: "/images/destinations/museum-bunker.jpg",
      managerId: manager.id,
    },
  ];

  const createdDestinations = [];
  for (const dest of destinationsData) {
    const upserted = await prisma.destination.upsert({
      where: { slug: dest.slug },
      update: {
        name: dest.name,
        location: dest.location,
        description: dest.description,
        facilities: dest.facilities,
        ticketPrice: dest.ticketPrice,
        imageUrl: dest.imageUrl,
        managerId: dest.managerId,
      },
      create: dest,
    });
    createdDestinations.push(upserted);
  }

  // Only seed schedules & sample reservations if none exist yet (idempotent)
  const existingScheduleCount = await prisma.schedule.count();
  if (existingScheduleCount === 0) {
    const [kkmb, pantaiAmal, museum] = createdDestinations;

    // Past completed schedule for KKMB so seeded COMPLETED reservation & review are realistic
    const kkmbPastSchedule = await prisma.schedule.create({
      data: {
        destinationId: kkmb.id,
        visitDate: utcDateDaysFromNow(-3),
        timeSlot: "08:00 - 12:00",
        maxQuota: 30,
        availableQuota: 28,
        isActive: true,
      },
    });

    // KKMB active schedules (includes small quota = 2 for overbooking edge-case demo)
    const kkmbSlotTight = await prisma.schedule.create({
      data: {
        destinationId: kkmb.id,
        visitDate: utcDateDaysFromNow(1),
        timeSlot: "08:00 - 12:00",
        maxQuota: 20,
        availableQuota: 2,
        isActive: true,
      },
    });

    await prisma.schedule.create({
      data: {
        destinationId: kkmb.id,
        visitDate: utcDateDaysFromNow(2),
        timeSlot: "14:00 - 17:30",
        maxQuota: 25,
        availableQuota: 25,
        isActive: true,
      },
    });

    // Pantai Amal schedules (includes small quota = 2)
    const pantaiSlotConfirmed = await prisma.schedule.create({
      data: {
        destinationId: pantaiAmal.id,
        visitDate: utcDateDaysFromNow(1),
        timeSlot: "15:00 - 18:30",
        maxQuota: 40,
        availableQuota: 38,
        isActive: true,
      },
    });

    await prisma.schedule.create({
      data: {
        destinationId: pantaiAmal.id,
        visitDate: utcDateDaysFromNow(3),
        timeSlot: "07:00 - 11:00",
        maxQuota: 15,
        availableQuota: 2,
        isActive: true,
      },
    });

    // Museum Sejarah Tarakan schedules (includes small quota = 2)
    const museumSlotPending = await prisma.schedule.create({
      data: {
        destinationId: museum.id,
        visitDate: utcDateDaysFromNow(2),
        timeSlot: "09:00 - 12:00",
        maxQuota: 20,
        availableQuota: 18,
        isActive: true,
      },
    });

    await prisma.schedule.create({
      data: {
        destinationId: museum.id,
        visitDate: utcDateDaysFromNow(4),
        timeSlot: "13:00 - 16:00",
        maxQuota: 10,
        availableQuota: 2,
        isActive: true,
      },
    });

    // Sample reservations for traveler demo account
    const completedForReview = await prisma.reservation.create({
      data: {
        bookingCode: "JT-2026-1001",
        userId: traveler.id,
        scheduleId: kkmbPastSchedule.id,
        visitorCount: 2,
        totalPrice: kkmb.ticketPrice * 2,
        status: "COMPLETED",
      },
    });

    await prisma.review.create({
      data: {
        reservationId: completedForReview.id,
        userId: traveler.id,
        destinationId: kkmb.id,
        rating: 5,
        comment:
          "Jembatan kayu terawat baik dan pagi hari terlihat beberapa kelompok bekantan di dahan bakau.",
      },
    });

    // Completed reservation WITHOUT review yet (ready for testing FR-07 UI right away)
    await prisma.reservation.create({
      data: {
        bookingCode: "JT-2026-1002",
        userId: traveler.id,
        scheduleId: kkmbSlotTight.id,
        visitorCount: 1,
        totalPrice: kkmb.ticketPrice,
        status: "COMPLETED",
      },
    });

    await prisma.reservation.create({
      data: {
        bookingCode: "JT-2026-1003",
        userId: traveler.id,
        scheduleId: pantaiSlotConfirmed.id,
        visitorCount: 2,
        totalPrice: pantaiAmal.ticketPrice * 2,
        status: "CONFIRMED",
      },
    });

    await prisma.reservation.create({
      data: {
        bookingCode: "JT-2026-1004",
        userId: traveler.id,
        scheduleId: museumSlotPending.id,
        visitorCount: 2,
        totalPrice: museum.ticketPrice * 2,
        status: "PENDING",
      },
    });
  }

  console.log("Seed selesai:", {
    admin: admin.email,
    manager: manager.email,
    traveler: traveler.email,
    destinations: createdDestinations.length,
  });
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
