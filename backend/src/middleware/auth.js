import jwt from "jsonwebtoken";

export function auth(req, res, next) {
  // 1. Authorization başlığını oku
  const header = req.headers.authorization;

  // 2. "Bearer " ile başlamıyorsa (ya da hiç yoksa) 401 döndür
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      error: { message: "Unauthorized" },
    });
  }

  // 3. Baştaki "Bearer " (7 karakter) kısmını atıp token'ı al
  const token = header.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      error: { message: "Unauthorized" },
    });
  }

  try {
    // 4. Token'ı secret ile doğrula (decode değil verify!)
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // 6. Başarılıysa payload'daki sub'ı req.user = { id } olarak kaydet
    req.user = { id: payload.sub };

    // 7. Sıradaki middleware veya controller'a geç
    next();
  } catch (err) {
    // 5. Token bozuksa, süresi dolmuşsa veya sahteyse 401 döndür
    return res.status(401).json({
      error: { message: "Invalid or expired token" },
    });
  }
}