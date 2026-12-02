import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/user-model.js";

// POST /auth/register
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};

    // 1-2. Alanlardan biri eksikse 400 döndür
    if (!name || !email || !password) {
      return res.status(400).json({
        error: { message: "name, email and password are required" },
      });
    }

    // 3. Parola 6 karakterden kısaysa 400 döndür
    if (String(password).length < 6) {
      return res.status(400).json({
        error: { message: "Password must be at least 6 characters" },
      });
    }

    // 4. Bu e-postayla kullanıcı zaten varsa 409 Conflict döndür
    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        error: { message: "Email already in use" },
      });
    }

    // 5. Parolayı hash'le (maliyet = 10, await zorunlu)
    const passwordHash = await bcrypt.hash(String(password), 10);

    // 6. Kullanıcıyı oluştur
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
    });

    // 7. 201 ile oluşan kullanıcıyı döndür
    res.status(201).json(user);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: { message: "Email already in use" },
      });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({
        error: { message: err.message },
      });
    }
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};

    // 1. E-posta veya parola eksikse 400 döndür
    if (!email || !password) {
      return res.status(400).json({
        error: { message: "email and password are required" },
      });
    }

    // 2. E-postayla kullanıcıyı bul
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    // 3. Kullanıcı yoksa 401 döndür
    if (!user) {
      return res.status(401).json({
        error: { message: "Invalid email or password" },
      });
    }

    // 4. Gelen parolayı kayıtlı hash ile karşılaştır (uymuyorsa aynı 401 mesajı)
    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        error: { message: "Invalid email or password" },
      });
    }

    // 5. Token imzala (payload: sub, secret, expiresIn)
    const token = jwt.sign(
      { sub: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
    );

    // 6. 200 ile { token, user } döndür
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

// GET /auth/me (auth middleware'inden sonra çalışır)
export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({
        error: { message: "User not found" },
      });
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
}