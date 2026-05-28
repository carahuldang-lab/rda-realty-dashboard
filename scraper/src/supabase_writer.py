"""Write scraped projects + documents into Supabase via the service-role client."""
from __future__ import annotations
from datetime import datetime
from typing import Iterable

from loguru import logger
from supabase import create_client, Client

from .config import config


def _client() -> Client:
    return create_client(config.supabase_url, config.supabase_service_key)


def _guess_doc_type(label: str) -> str:
    l = (label or "").lower()
    if "register" in l or "certificate" in l: return "registration_cert"
    if "sanction" in l or "plan" in l:        return "sanctioned_plan"
    if "completion" in l or "occupancy" in l: return "completion_cert"
    if "sale" in l or "agreement" in l:       return "sale_agreement"
    if "approval" in l or "noc" in l:         return "approval"
    return "other"


def upsert_project(detail: dict, pdf_uploads: list[dict]) -> str:
    """Upsert one project + replace its documents. Returns project UUID."""
    sb = _client()

    payload = {
        "source": "maharera_auto",
        "maharera_id":         detail.get("maharera_id"),
        "name":                detail.get("name") or "(unknown)",
        "builder_name":        detail.get("builder_name") or "(unknown)",
        "locality":            detail.get("locality"),
        "city":                detail.get("city"),
        "pin_code":            detail.get("pin_code"),
        "address":             detail.get("address"),
        "project_type":        detail.get("project_type"),
        "registration_status": detail.get("registration_status"),
        "description":         detail.get("description"),
        "total_units":         _to_int(detail.get("total_units")),
        "raw_payload":         detail,
        "last_scraped_at":     datetime.utcnow().isoformat(),
    }

    # Upsert by maharera_id (the column has UNIQUE constraint in schema.sql)
    res = sb.table("projects").upsert(payload, on_conflict="maharera_id").execute()
    project_id = res.data[0]["id"]

    if pdf_uploads:
        # Replace all docs for this project
        sb.table("project_documents").delete().eq("project_id", project_id).execute()
        rows = []
        for u in pdf_uploads:
            rows.append({
                "project_id":    project_id,
                "doc_type":      _guess_doc_type(u.get("label", "")),
                "file_name":     u["file_name"],
                "drive_file_id": u["drive_file_id"],
                "drive_url":     u["drive_url"],
                "file_size_kb":  u.get("file_size_kb"),
                "mime_type":     u.get("mime_type", "application/pdf"),
            })
        sb.table("project_documents").insert(rows).execute()

    logger.info(f"upserted project {detail.get('maharera_id')} ({len(pdf_uploads)} PDFs)")
    return project_id


def _to_int(s):
    try: return int(str(s).replace(",", "").strip()) if s else None
    except Exception: return None
