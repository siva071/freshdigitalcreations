"""App settings, read from environment variables (see .env.example)."""
import os

from dotenv import load_dotenv

load_dotenv()  # loads backend/.env when running locally; real env vars win


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "sqlite:///./flymycart.db")
    # Neon/Heroku style URLs -> SQLAlchemy + psycopg driver
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://"):]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


DATABASE_URL = _database_url()
JWT_SECRET = os.getenv("JWT_SECRET", "dev-only-secret-change-me")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "10080"))  # 7 days
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,https://flymycart-clone.vercel.app",
    ).split(",")
    if o.strip()
]
# Public frontend address, used in canonical links and the sitemap
SITE_URL = os.getenv("SITE_URL", "https://flymycart-clone.vercel.app").rstrip("/")
PORT = int(os.getenv("PORT", "8000"))
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
# Set to 1 to sign in with ADMIN_PASSWORD again if the password changed in the panel is lost
ADMIN_PASSWORD_RESET = os.getenv("ADMIN_PASSWORD_RESET", "") == "1"
# AI support agent (agent.py). Without a key the chat answers that it is not set up.
GEMINI_API_KEY = (os.getenv("GEMINI_API_KEY") or os.getenv("gemini_api_key") or "").strip()
# The first model answers; the next ones are used when it is busy
GEMINI_MODELS = [m.strip() for m in os.getenv("GEMINI_MODELS", "gemini-3.5-flash-lite,gemini-3.6-flash,gemini-3.1-flash-lite").split(",") if m.strip()]
