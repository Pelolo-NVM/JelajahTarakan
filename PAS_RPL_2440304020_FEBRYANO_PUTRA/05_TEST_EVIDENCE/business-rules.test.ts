import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  createReservationAtomic,
  createReviewAtomic,
  DomainError,
  isValidStatusTransition,
  transitionReservationStatusAtomic,
} from "@/lib/reservation-rules";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import { buildDestinationReports } from "@/lib/reports";

const TEST_DB_URL = "file:./test.db";
const TEST_DB_FILE = path.resolve(process.cwd(), "prisma", "test.db");

let db: PrismaClient;

describe("JelajahTarakan PAS Test Suite (TC-01 to TC-10)", () => {
  beforeAll(() => {
    if (fs.existsSync(TEST_DB_FILE)) {
      fs.unlinkSync(TEST_DB_FILE);
    }
    execSync("npx prisma db push --skip-generate", {
      env: { ...process.env, DATABASE_URL: TEST_DB_URL },
      stdio: "pipe",
    });
    db = new PrismaClient({
      datasources: { db: { url: TEST_DB_URL } },
    });
  });

  beforeEach(async () => {
    await db.review.deleteMany();
    await db.reservation.deleteMany();
    await db.schedule.deleteMany();
    await db.destination.deleteMany();
    await db.user.deleteMany();
  });

  afterAll(async () => {
    await db.$disconnect();
    if (fs.existsSync(TEST_DB_FILE)) {
      fs.unlinkSync(TEST_DB_FILE);
    }
  });

  async function seedFixture() {
    const pass = await hashPassword("Password123!");
    const traveler = await db.user.create({
      data: {
        name: "Wisatawan Uji",
        email: "wisatawan.uji@jelajahtarakan.id",
        passwordHash: pass,
        role: "USER",
      },
    });
    const otherTraveler = await db.user.create({
      data: {
        name: "Wisatawan Lain",
        email: "lain@jelajahtarakan.id",
        passwordHash: pass,
        role: "USER",
      },
    });
    const manager = await db.user.create({
      data: {
        name: "Pengelola Uji",
        email: "pengelola.uji@jelajahtarakan.id",
        passwordHash: pass,
        role: "MANAGER",
      },
    });
    const otherManager = await db.user.create({
      data: {
        name: "Pengelola Lain",
        email: "pengelola.lain@jelajahtarakan.id",
        passwordHash: pass,
        role: "MANAGER",
      },
    });
    const destination = await db.destination.create({
      data: {
        name: "KKMB Tarakan",
        slug: "kkmb-tarakan-test",
        location: "Tarakan Barat",
        description: "Kawasan konservasi mangrove",
        facilities: "Jembatan kayu, menara pandang",
        ticketPrice: 15000,
        imageUrl: "/images/destinations/kkmb-tarakan.jpg",
        managerId: manager.id,
      },
    });
    const schedule = await db.schedule.create({
      data: {
        destinationId: destination.id,
        visitDate: new Date("2026-12-20T00:00:00.000Z"),
        timeSlot: "08:00 - 12:00",
        maxQuota: 10,
        availableQuota: 2,
        isActive: true,
      },
    });

    return { traveler, otherTraveler, manager, otherManager, destination, schedule };
  }

  it("TC-01 (NFR-02): hashes passwords securely and verifies JWT session tokens", async () => {
    const hash = await hashPassword("Password123!");
    expect(hash).not.toBe("Password123!");
    expect(await verifyPassword("Password123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);

    const token = await signSessionToken({
      userId: "user-1",
      email: "user@jelajahtarakan.id",
      name: "User Test",
      role: "USER",
    });
    const verified = await verifySessionToken(token);
    expect(verified?.role).toBe("USER");
    expect(verified?.email).toBe("user@jelajahtarakan.id");
    expect(await verifySessionToken("invalid.token.value")).toBeNull();
  });

  it("TC-02 (FR-02): lists active schedules and accurate destination quota from database", async () => {
    const { destination } = await seedFixture();
    await db.schedule.create({
      data: {
        destinationId: destination.id,
        visitDate: new Date("2026-12-21T00:00:00.000Z"),
        timeSlot: "14:00 - 17:00",
        maxQuota: 15,
        availableQuota: 15,
        isActive: false,
      },
    });

    const loaded = await db.destination.findUniqueOrThrow({
      where: { slug: destination.slug },
      include: {
        schedules: {
          where: { isActive: true },
          orderBy: { visitDate: "asc" },
        },
      },
    });

    expect(loaded.ticketPrice).toBe(15000);
    expect(loaded.schedules).toHaveLength(1);
    expect(loaded.schedules[0].availableQuota).toBe(2);
  });

  it("TC-03 (FR-03 & NFR-03): creates reservation atomically, issues bookingCode, and decrements quota", async () => {
    const { traveler, schedule } = await seedFixture();

    const res = await createReservationAtomic(db, {
      userId: traveler.id,
      scheduleId: schedule.id,
      visitorCount: 2,
    });

    expect(res.bookingCode).toMatch(/^JT-\d{4}-[A-F0-9]{6}$/);
    expect(res.status).toBe("PENDING");
    expect(res.totalPrice).toBe(30000);

    const updatedSchedule = await db.schedule.findUniqueOrThrow({
      where: { id: schedule.id },
    });
    expect(updatedSchedule.availableQuota).toBe(0);
  });

  it("TC-04 (FR-03 & Edge Case 1): rejects overbooking/non-positive counts and prevents concurrent race overbooking", async () => {
    const { traveler, otherTraveler, schedule } = await seedFixture();

    await expect(
      createReservationAtomic(db, {
        userId: traveler.id,
        scheduleId: schedule.id,
        visitorCount: 0,
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      createReservationAtomic(db, {
        userId: traveler.id,
        scheduleId: schedule.id,
        visitorCount: 3,
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    const results = await Promise.allSettled([
      createReservationAtomic(db, {
        userId: traveler.id,
        scheduleId: schedule.id,
        visitorCount: 2,
      }),
      createReservationAtomic(db, {
        userId: otherTraveler.id,
        scheduleId: schedule.id,
        visitorCount: 2,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const finalSchedule = await db.schedule.findUniqueOrThrow({
      where: { id: schedule.id },
    });
    expect(finalSchedule.availableQuota).toBe(0);
  });

  it("TC-05 (FR-04 & State Machine): enforces PENDING -> CONFIRMED -> COMPLETED and rejects invalid transitions", async () => {
    const { traveler, manager, schedule } = await seedFixture();

    expect(isValidStatusTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(isValidStatusTransition("CONFIRMED", "COMPLETED")).toBe(true);
    expect(isValidStatusTransition("COMPLETED", "CANCELLED")).toBe(false);
    expect(isValidStatusTransition("CANCELLED", "CONFIRMED")).toBe(false);

    const r = await createReservationAtomic(db, {
      userId: traveler.id,
      scheduleId: schedule.id,
      visitorCount: 1,
    });

    const confirmed = await transitionReservationStatusAtomic(db, {
      reservationId: r.id,
      actorId: manager.id,
      actorRole: "MANAGER",
      nextStatus: "CONFIRMED",
    });
    expect(confirmed.status).toBe("CONFIRMED");

    const completed = await transitionReservationStatusAtomic(db, {
      reservationId: r.id,
      actorId: manager.id,
      actorRole: "MANAGER",
      nextStatus: "COMPLETED",
    });
    expect(completed.status).toBe("COMPLETED");

    await expect(
      transitionReservationStatusAtomic(db, {
        reservationId: r.id,
        actorId: traveler.id,
        actorRole: "USER",
        nextStatus: "CANCELLED",
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("TC-06 (FR-05): cancels PENDING/CONFIRMED reservation, restores quota, and blocks reactivation", async () => {
    const { traveler, manager, schedule } = await seedFixture();

    const r = await createReservationAtomic(db, {
      userId: traveler.id,
      scheduleId: schedule.id,
      visitorCount: 2,
    });

    const cancelled = await transitionReservationStatusAtomic(db, {
      reservationId: r.id,
      actorId: traveler.id,
      actorRole: "USER",
      nextStatus: "CANCELLED",
      cancelReason: "Berubah rencana",
    });
    expect(cancelled.status).toBe("CANCELLED");

    const restoredSchedule = await db.schedule.findUniqueOrThrow({
      where: { id: schedule.id },
    });
    expect(restoredSchedule.availableQuota).toBe(2);

    await expect(
      transitionReservationStatusAtomic(db, {
        reservationId: r.id,
        actorId: manager.id,
        actorRole: "MANAGER",
        nextStatus: "CONFIRMED",
      })
    ).rejects.toBeInstanceOf(DomainError);
  });

  it("TC-07 (FR-01 RBAC): blocks cross-role and cross-ownership mutations with 403", async () => {
    const { traveler, otherTraveler, otherManager, schedule } =
      await seedFixture();

    const res = await createReservationAtomic(db, {
      userId: traveler.id,
      scheduleId: schedule.id,
      visitorCount: 1,
    });

    await expect(
      transitionReservationStatusAtomic(db, {
        reservationId: res.id,
        actorId: traveler.id,
        actorRole: "USER",
        nextStatus: "CONFIRMED",
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    await expect(
      transitionReservationStatusAtomic(db, {
        reservationId: res.id,
        actorId: otherTraveler.id,
        actorRole: "USER",
        nextStatus: "CANCELLED",
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    await expect(
      transitionReservationStatusAtomic(db, {
        reservationId: res.id,
        actorId: otherManager.id,
        actorRole: "MANAGER",
        nextStatus: "CONFIRMED",
      })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it("TC-08 (FR-07 & Edge Case 2): permits max 1 review only for COMPLETED reservations", async () => {
    const { traveler, manager, schedule } = await seedFixture();

    const res = await createReservationAtomic(db, {
      userId: traveler.id,
      scheduleId: schedule.id,
      visitorCount: 1,
    });

    await expect(
      createReviewAtomic(db, {
        reservationId: res.id,
        userId: traveler.id,
        rating: 5,
        comment: "Mencoba ulas sebelum berkunjung",
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    await transitionReservationStatusAtomic(db, {
      reservationId: res.id,
      actorId: manager.id,
      actorRole: "MANAGER",
      nextStatus: "CONFIRMED",
    });

    await expect(
      createReviewAtomic(db, {
        reservationId: res.id,
        userId: traveler.id,
        rating: 5,
        comment: "Masih belum selesai kunjungan",
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    await transitionReservationStatusAtomic(db, {
      reservationId: res.id,
      actorId: manager.id,
      actorRole: "MANAGER",
      nextStatus: "COMPLETED",
    });

    const review = await createReviewAtomic(db, {
      reservationId: res.id,
      userId: traveler.id,
      rating: 5,
      comment: "Area konservasi sangat rapi dan mudah diakses.",
    });
    expect(review.rating).toBe(5);

    await expect(
      createReviewAtomic(db, {
        reservationId: res.id,
        userId: traveler.id,
        rating: 4,
        comment: "Ulasan ganda harus ditolak",
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("TC-09 (FR-06 & FR-08): orders traveler history newest-first and aggregates destination reports accurately", async () => {
    const { traveler, manager, destination, schedule } = await seedFixture();

    const r1 = await createReservationAtomic(db, {
      userId: traveler.id,
      scheduleId: schedule.id,
      visitorCount: 1,
    });
    await new Promise((resolve) => setTimeout(resolve, 15));
    const r2 = await createReservationAtomic(db, {
      userId: traveler.id,
      scheduleId: schedule.id,
      visitorCount: 1,
    });

    const history = await db.reservation.findMany({
      where: { userId: traveler.id },
      orderBy: { createdAt: "desc" },
    });
    expect(history[0].id).toBe(r2.id);
    expect(history[1].id).toBe(r1.id);

    await transitionReservationStatusAtomic(db, {
      reservationId: r1.id,
      actorId: manager.id,
      actorRole: "MANAGER",
      nextStatus: "CONFIRMED",
    });
    await transitionReservationStatusAtomic(db, {
      reservationId: r1.id,
      actorId: manager.id,
      actorRole: "MANAGER",
      nextStatus: "COMPLETED",
    });
    await createReviewAtomic(db, {
      reservationId: r1.id,
      userId: traveler.id,
      rating: 4,
      comment: "Kunjungan edukatif yang menyenangkan.",
    });
    await transitionReservationStatusAtomic(db, {
      reservationId: r2.id,
      actorId: traveler.id,
      actorRole: "USER",
      nextStatus: "CANCELLED",
    });

    const report = await buildDestinationReports(db, {
      managerId: manager.id,
    });
    expect(report.summary.totalReservations).toBe(2);
    expect(report.summary.totalVisitors).toBe(1);
    expect(report.summary.cancelledReservations).toBe(1);
    expect(report.summary.cancellationRate).toBe(50);
    expect(report.summary.averageRating).toBe(4);
    expect(report.byDestination[0].destinationId).toBe(destination.id);
  });

  it("TC-10 (NFR-01 Performance): queries catalog and active schedule quota within <= 2000 ms locally", async () => {
    await seedFixture();
    const start = performance.now();
    const catalog = await db.destination.findMany({
      include: {
        schedules: { where: { isActive: true } },
        reviews: { select: { rating: true } },
      },
    });
    const elapsedMs = performance.now() - start;

    expect(catalog.length).toBeGreaterThanOrEqual(1);
    expect(elapsedMs).toBeLessThanOrEqual(2000);
  });
});
