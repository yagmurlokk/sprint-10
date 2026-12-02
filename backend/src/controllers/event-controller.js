import mongoose from "mongoose";
import { Event } from "../models/event-model.js";
import { todayStart } from "../utils/date.js";


const KORUNAN_ALANLAR = ["_id", "createdAt", "updatedAt", "__v", "owner"];

function notFound(res) {
  return res.status(404)
    .json({ error: { message: "Event not found" } });
}


// GET /events (?category=Atölye&search=robotik isteğe bağlı)
export async function getEvents(req, res, next) {
  try {
    const { category, search } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (search) {
      // ( * ? gibi işaretler aramayı bozmasın
      const guvenli = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: guvenli, $options: "i" };
    }
    const events = await Event.find(filter).sort({ date: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
}

// GET /events/upcoming
export async function getUpcomingEvents(req, res, next) {
  try {
    const events = await Event
      .find({ date: { $gte: todayStart() } })
      .sort({ date: 1, time: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
}

// PATCH /events/:id
export async function updateEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);

    const body = req.body ?? {};
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: { message: "Body is empty" } });
    }
    const korunan = Object.keys(body).filter((k) => KORUNAN_ALANLAR.includes(k));
    if (korunan.length > 0) {
      return res.status(400)
        .json({ error: { message: `${korunan.join(", ")} cannot be changed` } });
    }

    // 1. Etkinliği bul
    const existing = await Event.findById(req.params.id);
    // 2. Yoksa 404 döndür
    if (!existing) return notFound(res);

    // 3. Sahibi değilse 403 döndür (ObjectId -> String dönüşümü şart!)
    if (existing.owner.toString() !== req.user.id) {
      return res.status(403).json({
        error: { message: "Forbidden: You are not the owner of this event" },
      });
    }

    // 4-5. Eşitse güncelle ve 200 döndür
    const event = await Event.findByIdAndUpdate(req.params.id, body, {
      returnDocument: "after",
      runValidators: true,
    });
    res.json(event);
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400)
        .json({ error: { message: err.message } });
    }
    next(err);
  }
}

// DELETE /events/:id
export async function deleteEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);

    // 1. Etkinliği bul
    const existing = await Event.findById(req.params.id);
    // 2. Yoksa 404 döndür
    if (!existing) return notFound(res);

    // 3. Sahibi değilse 403 döndür
    if (existing.owner.toString() !== req.user.id) {
      return res.status(403).json({
        error: { message: "Forbidden: You are not the owner of this event" },
      });
    }

    // 4-5. Eşitse sil ve 204 döndür
    await Event.findByIdAndDelete(req.params.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

// GET /events/:id
export async function getEventById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404)
        .json({ error: { message: "Event not found" } });
    }
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404)
        .json({ error: { message: "Event not found" } });
    }
    res.json(event);
  } catch (err) {
    next(err);
  }
}

// POST /events
// POST /events
export async function createEvent(req, res, next) {
  try {
    const event = await Event.create({
      ...(req.body ?? {}),
      owner: req.user.id,
    });
    res.status(201).json(event);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400)
        .json({ error: { message: err.message } });
    }
    next(err);
  }
}