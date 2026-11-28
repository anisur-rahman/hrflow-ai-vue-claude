import "dotenv/config";
import pg from "pg";

// PostgreSQL + pgvector, started with `docker compose up -d` (see docker-compose.yml).
const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL
        || "postgresql://hrflow:hrflow@127.0.0.1:5433/hrflow",
    max: 5
});

// An idle connection that drops (e.g. the database restarts) must not crash the server.
pool.on("error", error => {
    console.error("Database connection error:", error.message);
});

export default pool;
