#!/usr/bin/env python3
"""
Thorlabs Document Scraper

This script crawls the Thorlabs website (https://www.thorlabs.com) and extracts
links to documents with the following extensions:
PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, STL, STEP, SLDPRT, DWG, DXF, ZXR, ZMX, RAR, ZIP

The results are saved to a CSV file.
"""

import csv
import logging
import re
import time
from collections import deque
from datetime import datetime
from typing import Set
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
from webdriver_manager.chrome import ChromeDriverManager

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
    handlers=[logging.StreamHandler(), logging.FileHandler("scraper.log")],
)
logger = logging.getLogger(__name__)

DOCUMENT_EXTENSIONS = {
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".ppt",
    ".pptx",
    ".stl",
    ".step",
    ".sldprt",
    ".dwg",
    ".dxf",
    ".zxr",
    ".zmx",
    ".rar",
    ".zip",
}

BASE_URL = "https://www.thorlabs.com"
MAX_PAGES = 10000
REQUEST_DELAY = 1.0


class ThorlabsScraper:
    def __init__(self, headless: bool = True, max_pages: int = MAX_PAGES):
        self.headless = headless
        self.max_pages = max_pages
        self.visited_urls: Set[str] = set()
        self.document_links: Set[str] = set()
        self.driver = None

    def setup_driver(self):
        chrome_options = Options()
        if self.headless:
            chrome_options.add_argument("--headless")
        chrome_options.add_argument("--no-sandbox")
        chrome_options.add_argument("--disable-dev-shm-usage")
        chrome_options.add_argument("--disable-gpu")
        chrome_options.add_argument("--window-size=1920,1080")
        chrome_options.add_argument(
            "--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        )

        service = Service(ChromeDriverManager().install())
        self.driver = webdriver.Chrome(service=service, options=chrome_options)
        self.driver.set_page_load_timeout(30)
        logger.info("Chrome driver initialized successfully")

    def close_driver(self):
        if self.driver:
            self.driver.quit()
            logger.info("Chrome driver closed")

    def is_valid_thorlabs_url(self, url: str) -> bool:
        parsed = urlparse(url)
        return parsed.netloc == "" or "thorlabs.com" in parsed.netloc

    def is_document_link(self, url: str) -> bool:
        parsed = urlparse(url.lower())
        path = parsed.path
        for ext in DOCUMENT_EXTENSIONS:
            if path.endswith(ext):
                return True
        return False

    def normalize_url(self, url: str) -> str:
        parsed = urlparse(url)
        normalized = f"{parsed.scheme}://{parsed.netloc}{parsed.path}"
        return normalized

    def extract_links(self, page_url: str) -> tuple[Set[str], Set[str]]:
        page_links = set()
        doc_links = set()

        try:
            self.driver.get(page_url)
            WebDriverWait(self.driver, 10).until(
                EC.presence_of_element_located((By.TAG_NAME, "body"))
            )
            time.sleep(0.5)

            soup = BeautifulSoup(self.driver.page_source, "html.parser")

            for a_tag in soup.find_all("a", href=True):
                href = a_tag["href"]
                full_url = urljoin(page_url, href)

                if self.is_document_link(full_url):
                    doc_links.add(full_url)
                    logger.info(f"Found document: {full_url}")
                elif self.is_valid_thorlabs_url(full_url):
                    normalized = self.normalize_url(full_url)
                    if normalized.startswith("http"):
                        page_links.add(normalized)

        except Exception as e:
            logger.error(f"Error extracting links from {page_url}: {e}")

        return page_links, doc_links

    def crawl(self):
        logger.info(f"Starting crawl from {BASE_URL}")
        self.setup_driver()

        queue = deque([BASE_URL])
        pages_crawled = 0

        try:
            while queue and pages_crawled < self.max_pages:
                current_url = queue.popleft()

                if current_url in self.visited_urls:
                    continue

                self.visited_urls.add(current_url)
                pages_crawled += 1

                logger.info(
                    f"Crawling page {pages_crawled}/{self.max_pages}: {current_url}"
                )

                page_links, doc_links = self.extract_links(current_url)

                self.document_links.update(doc_links)

                for link in page_links:
                    if link not in self.visited_urls:
                        queue.append(link)

                time.sleep(REQUEST_DELAY)

                if pages_crawled % 100 == 0:
                    logger.info(
                        f"Progress: {pages_crawled} pages crawled, "
                        f"{len(self.document_links)} documents found"
                    )

        except KeyboardInterrupt:
            logger.info("Crawl interrupted by user")
        finally:
            self.close_driver()

        logger.info(
            f"Crawl completed. Total pages: {pages_crawled}, "
            f"Documents found: {len(self.document_links)}"
        )

    def save_to_csv(self, filename: str = None):
        if filename is None:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"thorlabs_documents_{timestamp}.csv"

        with open(filename, "w", newline="", encoding="utf-8") as csvfile:
            writer = csv.writer(csvfile)
            writer.writerow(["URL", "Filename", "Extension", "Source"])

            for url in sorted(self.document_links):
                parsed = urlparse(url)
                path = parsed.path
                filename_part = path.split("/")[-1] if "/" in path else path
                ext_match = re.search(r"\.([a-zA-Z0-9]+)$", filename_part.lower())
                extension = ext_match.group(1) if ext_match else "unknown"

                writer.writerow([url, filename_part, extension, "thorlabs.com"])

        logger.info(f"Results saved to {filename}")
        return filename


def main():
    scraper = ThorlabsScraper(headless=True, max_pages=MAX_PAGES)

    try:
        scraper.crawl()
        output_file = scraper.save_to_csv()
        print("\nScraping completed!")
        print(f"Total documents found: {len(scraper.document_links)}")
        print(f"Results saved to: {output_file}")
    except Exception as e:
        logger.error(f"Scraping failed: {e}")
        raise


if __name__ == "__main__":
    main()
