"""MahaRERA scraper entry point.

Usage:
  python -m src.main --pin 411045
  python -m src.main --pins 411045,411057,411014 --max 50
  python -m src.main --maharera-id P52100012345

Designed to be invoked by n8n cron OR locally.
"""
from __future__ import annotations
import argparse
import asyncio
import sys

from loguru import logger

from .config import config
from .maharera_client import MahaReraClient, browser_context
from .pdf_downloader import download_and_upload
from .supabase_writer import upsert_project


async def run_pin(pin: str, max_results: int) -> int:
    async with browser_context() as ctx:
        client = MahaReraClient(ctx)
        listings = (await client.search_by_pin(pin))[:max_results]
        logger.info(f"pin {pin}: {len(listings)} listings")

        count = 0
        for item in listings:
            try:
                detail = await client.fetch_detail(item["maharera_id"], item.get("detail_href"))
                detail["pin_code"] = detail.get("pin_code") or pin

                uploads = []
                for pdf in detail.get("pdfs", []):
                    try:
                        u = download_and_upload(
                            pdf["url"], detail.get("pin_code") or pin,
                            detail["maharera_id"], pdf["label"]
                        )
                        u["label"] = pdf["label"]
                        uploads.append(u)
                    except Exception as e:
                        logger.error(f"pdf upload failed ({pdf['url']}): {e}")

                upsert_project(detail, uploads)
                count += 1
            except Exception as e:
                logger.exception(f"failed project {item.get('maharera_id')}: {e}")
        return count


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pin",  help="Single pin code")
    parser.add_argument("--pins", help="Comma-separated pin codes")
    parser.add_argument("--max",  type=int, default=100, help="Max projects per pin")
    args = parser.parse_args()

    config.validate()
    logger.remove(); logger.add(sys.stderr, level=config.log_level)

    pins: list[str] = []
    if args.pin:  pins.append(args.pin)
    if args.pins: pins.extend([p.strip() for p in args.pins.split(",") if p.strip()])
    if not pins:
        logger.error("Provide --pin or --pins")
        return 2

    total = 0
    for pin in pins:
        total += asyncio.run(run_pin(pin, args.max))
    logger.success(f"scrape complete: {total} projects upserted")
    return 0


if __name__ == "__main__":
    sys.exit(main())
