import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { User } from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

await connectDatabase();

// 1. Hem etkinlikleri hem kullanıcıları temizle
await Event.deleteMany({});
await User.deleteMany({});

// 2. Parolasını hash'leyerek bir seed kullanıcısı oluştur
const passwordHash = await bcrypt.hash("SeedParola123!", 10);
const seedUser = await User.create({
  name: "Seed Kullanıcı",
  email: "seed@ornek.com",
  passwordHash,
});

// 3. Bütün örnek etkinliklere bu kullanıcının _id'sini owner olarak ekle
const eventsWithOwner = seedEvents.map((event) => ({
  ...event,
  owner: seedUser._id,
}));

// 4. Etkinlikleri ekle
const created = await Event.insertMany(eventsWithOwner);
console.log(`${created.length} etkinlik eklendi`);

await mongoose.disconnect();