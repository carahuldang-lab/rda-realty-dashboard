"""Environment + runtime configuration for the MahaRERA scraper."""
from __future__ import annotations
import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


@dataclass
class Config:
    # Supabase
    supabase_url: str = os.getenv("NEXT_PUBLIC_SUPABASE_URL", "")
    supabase_service_key: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

    # Google Drive
    google_sa_b64: str = os.getenv("GOOGLE_DRIVE_SERVICE_ACCOUNT_B64", "")
    drive_maharera_folder_id: str = os.getenv("GOOGLE_DRIVE_MAHARERA_FOLDER_ID", "")

    # MahaRERA
    base_url: str = os.getenv("MAHARERA_BASE_URL", "https://maharera.maharashtra.gov.in")
    user_agent: str = os.getenv("MAHARERA_USER_AGENT", "RDARealtyDashboard/1.0")
    request_delay_ms: int = int(os.getenv("MAHARERA_REQUEST_DELAY_MS", "2000"))
    headless: bool = os.getenv("MAHARERA_HEADLESS", "true").lower() == "true"
    log_level: str = os.getenv("SCRAPER_LOG_LEVEL", "INFO")

    def validate(self) -> None:
        missing = [k for k, v in {
            "NEXT_PUBLIC_SUPABASE_URL": self.supabase_url,
            "SUPABASE_SERVICE_ROLE_KEY": self.supabase_service_key,
            "GOOGLE_DRIVE_SERVICE_ACCOUNT_B64": self.google_sa_b64,
            "GOOGLE_DRIVE_MAHARERA_FOLDER_ID": self.drive_maharera_folder_id,
        }.items() if not v]
        if missing:
            raise RuntimeError(f"Missing required env vars: {', '.join(missing)}")


config = Config()
