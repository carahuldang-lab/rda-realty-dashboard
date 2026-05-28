"""MahaRERA portal client — Playwright-based browsing + extraction.

Why Playwright vs requests: the MahaRERA portal is heavily JS-driven and uses
view-state + ASP.NET postbacks. Playwright handles this transparently.
"""
from __future__ import annotations
import asyncio
from contextlib import asynccontextmanager
from typing import AsyncIterator, Iterable

from loguru import logger
from playwright.async_api import async_playwright, BrowserContext, Page
from tenacity import retry, stop_after_attempt, wait_exponential

from .config import config


@asynccontextmanager
async def browser_context() -> AsyncIterator[BrowserContext]:
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=config.headless)
        ctx = await browser.new_context(
            user_agent=config.user_agent,
            viewport={"width": 1366, "height": 900},
            java_script_enabled=True,
        )
        try:
            yield ctx
        finally:
            await ctx.close()
            await browser.close()


class MahaReraClient:
    """Thin wrapper around the public MahaRERA search."""

    SEARCH_URL = "/projects/search-project"  # appended to base_url

    def __init__(self, ctx: BrowserContext):
        self.ctx = ctx

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=2, max=20))
    async def _open(self, url: str) -> Page:
        page = await self.ctx.new_page()
        await page.goto(url, wait_until="networkidle", timeout=45_000)
        await asyncio.sleep(config.request_delay_ms / 1000.0)
        return page

    async def search_by_pin(self, pin_code: str) -> list[dict]:
        """Search MahaRERA projects by pin code; returns list of brief result dicts."""
        url = f"{config.base_url}{self.SEARCH_URL}?pincode={pin_code}"
        page = await self._open(url)
        try:
            await page.wait_for_selector("table tbody tr", timeout=20_000)
            rows = await page.query_selector_all("table tbody tr")
            results = []
            for row in rows:
                cells = await row.query_selector_all("td")
                if len(cells) < 3:
                    continue
                results.append({
                    "maharera_id": (await cells[0].inner_text()).strip(),
                    "name": (await cells[1].inner_text()).strip(),
                    "builder_name": (await cells[2].inner_text()).strip(),
                    "detail_href": await (await cells[1].query_selector("a")).get_attribute("href"),
                })
            return results
        except Exception as e:
            logger.warning(f"search_by_pin({pin_code}) failed: {e}")
            return []
        finally:
            await page.close()

    async def fetch_detail(self, maharera_id: str, detail_href: str | None = None) -> dict:
        """Fetch the full project detail page and return a structured dict."""
        url = detail_href if detail_href and detail_href.startswith("http") \
              else f"{config.base_url}{detail_href}" if detail_href \
              else f"{config.base_url}/project-details/{maharera_id}"
        page = await self._open(url)
        try:
            # Field extraction — selectors will need calibration after first live run.
            data: dict = {"maharera_id": maharera_id, "source_url": url, "pdfs": []}

            async def text(sel: str) -> str | None:
                el = await page.query_selector(sel)
                return (await el.inner_text()).strip() if el else None

            data["name"]            = await text("[data-field='project-name'], .project-name")
            data["builder_name"]    = await text("[data-field='promoter-name'], .promoter-name")
            data["address"]         = await text("[data-field='project-address'], .project-address")
            data["locality"]        = await text("[data-field='locality'], .locality")
            data["city"]            = await text("[data-field='district'], .district")
            data["pin_code"]        = await text("[data-field='pincode'], .pincode")
            data["total_units"]     = await text("[data-field='total-units']")
            data["registration_status"] = await text("[data-field='reg-status']")
            data["registration_date"]   = await text("[data-field='reg-date']")
            data["possession_date"]     = await text("[data-field='possession-date']")
            data["project_type"]    = await text("[data-field='project-type']")
            data["description"]     = await text("[data-field='description'], .project-description")

            # PDF links — registration cert, sanctioned plans, etc.
            for anchor in await page.query_selector_all("a[href$='.pdf']"):
                href = await anchor.get_attribute("href")
                label = (await anchor.inner_text()).strip()
                if href:
                    if href.startswith("/"):
                        href = config.base_url + href
                    data["pdfs"].append({"label": label or "Document", "url": href})

            return data
        finally:
            await page.close()
