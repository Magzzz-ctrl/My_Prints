# MyPrints Security Rules
1. Never hardcode API keys or secrets; always use `.env` variables.
2. Hash passwords with `bcryptjs` (salt rounds >= 12) and store JWT Refresh Tokens in `HttpOnly` cookies.
3. Enable `helmet()`, strict `cors()` with `credentials: true`, `express-rate-limit`, and `express-mongo-sanitize`.
4. Validate all inputs with `zod` and enforce Role-Based Access Control (`customer` vs `admin`).
5. Restrict Multer file uploads to `png/jpeg/webp` under `5MB` and store only Cloudinary HTTPS URLs in MongoDB.
