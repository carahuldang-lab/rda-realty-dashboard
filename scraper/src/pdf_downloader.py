"""Download PDFs from MahaRERA and upload to Google Drive under
/MahaRERA/{pin_code}/{maharera_id}/{filename}."""
from __future__ import annotations
import base64
import io
import json
import os
from pathlib import Path

import httpx
from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseUpload
from loguru import logger
from tenacity import retry, stop_after_attempt, wait_exponential

from .config import config


def _drive_service():
    sa_json = base64.b64decode(config.google_sa_b64).decode("utf-8")
    creds = Credentials.from_service_account_info(
        json.loads(sa_json),
        scopes=["https://www.googleapis.com/auth/drive"],
    )
    return build("drive", "v3", credentials=creds, cache_discovery=False)


def _ensure_folder(service, name: str, parent_id: str) -> str:
    """Find-or-create a Drive folder under parent_id; returns folder ID."""
    q = (f"name = '{name}' and mimeType = 'application/vnd.google-apps.folder' "
         f"and '{parent_id}' in parents and trashed = false")
    res = service.files().list(q=q, fields="files(id, name)", pageSize=1).execute()
    if res.get("files"):
        return res["files"][0]["id"]
    meta = {"name": name, "mimeType": "application/vnd.google-apps.folder", "parents": [parent_id]}
    created = service.files().create(body=meta, fields="id").execute()
    return created["id"]


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=2, max=20))
def download_and_upload(pdf_url: str, pin_code: str, maharera_id: str, label: str) -> dict:
    """Stream a MahaRERA PDF directly into Drive. Returns metadata for DB."""
    service = _drive_service()
    pin_folder_id = _ensure_folder(service, pin_code or "unknown", config.drive_maharera_folder_id)
    project_folder_id = _ensure_folder(service, maharera_id, pin_folder_id)

    safe_label = "".join(c if c.isalnum() or c in "._- " else "_" for c in label).strip()
    file_name = (safe_label or "document") + ".pdf"

    with httpx.Client(timeout=60.0, headers={"User-Agent": config.user_agent}) as client:
        r = client.get(pdf_url)
        r.raise_for_status()
        content = r.content

    media = MediaIoBaseUpload(io.BytesIO(content), mimetype="application/pdf", resumable=False)
    file = service.files().create(
        body={"name": file_name, "parents": [project_folder_id]},
        media_body=media,
        fields="id, name, size, webViewLink",
    ).execute()

    return {
        "drive_file_id": file["id"],
        "drive_url": file["webViewLink"],
        "file_name": file_name,
        "file_size_kb": int(len(content) / 1024),
        "mime_type": "application/pdf",
    }
