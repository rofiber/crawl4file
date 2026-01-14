import asyncio
import os
import re
import csv
import aiofiles
from typing import List, Dict, Set, Optional, Tuple
from urllib.parse import urljoin, urlparse
from datetime import datetime
import logging

from sqlalchemy.orm import Session

from app.config import settings
from app.models import CrawlTask, CrawledFile, TaskStatus
from app.schemas.task import FILE_TYPES

logger = logging.getLogger(__name__)


def get_all_extensions() -> Set[str]:
    extensions = set()
    for category_exts in FILE_TYPES.values():
        extensions.update(ext.lower() for ext in category_exts)
    return extensions


def get_extension_category(extension: str) -> str:
    ext_lower = extension.lower().lstrip(".")
    for category, exts in FILE_TYPES.items():
        if ext_lower in [e.lower() for e in exts]:
            return category
    return "unknown"


def extract_domain_name(url: str) -> str:
    parsed = urlparse(url)
    domain = parsed.netloc
    domain = re.sub(r"^www\.", "", domain)
    domain = domain.split(".")[0]
    return domain or "unknown"


def is_document_link(url: str, allowed_extensions: Set[str]) -> bool:
    parsed = urlparse(url.lower())
    path = parsed.path
    for ext in allowed_extensions:
        if path.endswith(f".{ext}"):
            return True
    return False


async def parse_csv_urls(csv_path: str) -> List[str]:
    urls = []
    try:
        async with aiofiles.open(csv_path, mode="r", encoding="utf-8") as f:
            content = await f.read()
            reader = csv.DictReader(content.splitlines())
            for row in reader:
                if "url" in row and row["url"]:
                    urls.append(row["url"].strip())
    except Exception as e:
        logger.error(f"Error parsing CSV: {e}")
    return urls


class Crawl4FileCrawler:
    def __init__(
        self,
        db: Session,
        task: CrawlTask,
        file_types: Optional[Dict[str, List[str]]] = None,
    ):
        self.db = db
        self.task = task
        self.file_types = file_types or FILE_TYPES
        self.allowed_extensions = self._get_allowed_extensions()
        self.visited_urls: Set[str] = set()
        self.document_urls: Set[str] = set()
        self.downloaded_files: List[Dict] = []
        
    def _get_allowed_extensions(self) -> Set[str]:
        extensions = set()
        for category, exts in self.file_types.items():
            extensions.update(ext.lower() for ext in exts)
        return extensions
    
    def _update_task_status(self, status: str, **kwargs):
        self.task.status = status
        for key, value in kwargs.items():
            if hasattr(self.task, key):
                setattr(self.task, key, value)
        self.db.commit()
        self.db.refresh(self.task)
    
    def _update_progress(self, processed: int, total: int):
        progress = int((processed / total) * 100) if total > 0 else 0
        self.task.processed_urls = processed
        self.task.total_urls = total
        self.task.progress = progress
        self.db.commit()
    
    async def crawl(self) -> Tuple[int, List[Dict]]:
        try:
            from crawl4ai import AsyncWebCrawler
            from crawl4ai.async_configs import BrowserConfig, CrawlerRunConfig
        except ImportError:
            logger.error("crawl4ai not installed")
            self._update_task_status(
                TaskStatus.FAILED.value,
                error_message="crawl4ai library not installed"
            )
            return 0, []
        
        self._update_task_status(
            TaskStatus.RUNNING.value,
            started_at=datetime.utcnow()
        )
        
        try:
            if self.task.use_csv and self.task.csv_file_path:
                urls_to_crawl = await parse_csv_urls(self.task.csv_file_path)
            else:
                urls_to_crawl = [self.task.target_url]
            
            self._update_progress(0, len(urls_to_crawl))
            
            browser_config = BrowserConfig(
                headless=True,
                verbose=False,
            )
            
            async with AsyncWebCrawler(config=browser_config) as crawler:
                for i, url in enumerate(urls_to_crawl):
                    if url in self.visited_urls:
                        continue
                    
                    self.visited_urls.add(url)
                    
                    try:
                        run_config = CrawlerRunConfig(
                            wait_until="networkidle",
                            page_timeout=30000,
                        )
                        
                        result = await crawler.arun(url=url, config=run_config)
                        
                        if result.success:
                            await self._extract_document_links(result, url)
                            
                            if not self.task.use_csv:
                                internal_links = self._extract_internal_links(result, url)
                                for link in internal_links:
                                    if link not in self.visited_urls and link not in urls_to_crawl:
                                        urls_to_crawl.append(link)
                        
                    except Exception as e:
                        logger.error(f"Error crawling {url}: {e}")
                    
                    self._update_progress(i + 1, len(urls_to_crawl))
                    await asyncio.sleep(1)
            
            await self._download_documents()
            
            self._update_task_status(
                TaskStatus.COMPLETED.value,
                completed_at=datetime.utcnow(),
                actual_file_count=len(self.downloaded_files)
            )
            
            return len(self.downloaded_files), self.downloaded_files
            
        except Exception as e:
            logger.error(f"Crawl failed: {e}")
            self._update_task_status(
                TaskStatus.FAILED.value,
                error_message=str(e)
            )
            return 0, []
    
    async def _extract_document_links(self, result, base_url: str):
        if not result.links:
            return
        
        for link_type, links in result.links.items():
            for link_info in links:
                href = link_info.get("href", "") if isinstance(link_info, dict) else str(link_info)
                if href:
                    full_url = urljoin(base_url, href)
                    if is_document_link(full_url, self.allowed_extensions):
                        self.document_urls.add(full_url)
                        logger.info(f"Found document: {full_url}")
    
    def _extract_internal_links(self, result, base_url: str) -> List[str]:
        internal_links = []
        base_domain = urlparse(base_url).netloc
        
        if not result.links:
            return internal_links
        
        for link_type, links in result.links.items():
            for link_info in links:
                href = link_info.get("href", "") if isinstance(link_info, dict) else str(link_info)
                if href:
                    full_url = urljoin(base_url, href)
                    parsed = urlparse(full_url)
                    if parsed.netloc == base_domain and not is_document_link(full_url, self.allowed_extensions):
                        normalized = f"{parsed.scheme}://{parsed.netloc}{parsed.path}"
                        if normalized not in internal_links:
                            internal_links.append(normalized)
        
        return internal_links[:100]
    
    async def _download_documents(self):
        import aiohttp
        
        storage_path = self._get_storage_path()
        os.makedirs(storage_path, exist_ok=True)
        
        for category in self.file_types.keys():
            category_path = os.path.join(storage_path, category)
            os.makedirs(category_path, exist_ok=True)
        
        async with aiohttp.ClientSession() as session:
            for doc_url in self.document_urls:
                try:
                    async with session.get(doc_url, timeout=aiohttp.ClientTimeout(total=60)) as response:
                        if response.status == 200:
                            content = await response.read()
                            
                            filename = os.path.basename(urlparse(doc_url).path)
                            ext = filename.split(".")[-1].lower() if "." in filename else ""
                            category = get_extension_category(ext)
                            
                            file_path = os.path.join(storage_path, category, filename)
                            
                            async with aiofiles.open(file_path, "wb") as f:
                                await f.write(content)
                            
                            crawled_file = CrawledFile(
                                task_id=self.task.id,
                                source_url=doc_url,
                                file_name=filename,
                                file_extension=ext,
                                file_category=category,
                                file_size=len(content),
                                local_path=file_path,
                            )
                            self.db.add(crawled_file)
                            self.db.commit()
                            
                            self.downloaded_files.append({
                                "url": doc_url,
                                "filename": filename,
                                "category": category,
                                "path": file_path,
                                "size": len(content),
                            })
                            
                            logger.info(f"Downloaded: {filename}")
                            
                except Exception as e:
                    logger.error(f"Error downloading {doc_url}: {e}")
                
                await asyncio.sleep(0.5)
    
    def _get_storage_path(self) -> str:
        base_path = settings.STORAGE_BASE_PATH
        
        if self.task.local_folder_name:
            folder_name = self.task.local_folder_name
        else:
            folder_name = extract_domain_name(self.task.target_url)
        
        storage_path = os.path.join(base_path, folder_name)
        
        self.task.local_folder_name = folder_name
        self.task.local_folder_path = storage_path
        self.db.commit()
        
        return storage_path


async def run_crawl_task(db: Session, task_id: int):
    task = db.query(CrawlTask).filter(CrawlTask.id == task_id).first()
    if not task:
        logger.error(f"Task {task_id} not found")
        return
    
    file_types = task.file_types if task.file_types else FILE_TYPES
    
    crawler = Crawl4FileCrawler(db, task, file_types)
    file_count, files = await crawler.crawl()
    
    if task.expected_file_count and file_count < task.expected_file_count:
        from app.services.email import send_low_file_count_notification
        if task.enable_email_notification and task.notification_email:
            await send_low_file_count_notification(
                task.notification_email,
                task.task_name or task.target_url,
                task.expected_file_count,
                file_count
            )
    
    return file_count, files
