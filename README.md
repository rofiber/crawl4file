# Thorlabs Document Scraper

A web scraper that crawls the Thorlabs website (https://www.thorlabs.com) and extracts links to downloadable documents.

## Supported Document Types

The scraper extracts links to files with the following extensions:
- Documents: PDF, DOC, DOCX
- Spreadsheets: XLS, XLSX
- Presentations: PPT, PPTX
- CAD Files: STL, STEP, SLDPRT, DWG, DXF
- Optical Design: ZXR, ZMX
- Archives: RAR, ZIP

## Installation

```bash
pip install -r requirements.txt
```

## Usage

Run the scraper:

```bash
python thorlabs_scraper.py
```

The scraper will:
1. Start from the Thorlabs homepage
2. Crawl pages following internal links
3. Extract all document links matching the supported extensions
4. Save results to a CSV file with timestamp

## Output

The CSV file contains the following columns:
- URL: Full URL to the document
- Filename: Name of the file
- Extension: File extension
- Source: Source website (thorlabs.com)

## Configuration

You can modify the following constants in `thorlabs_scraper.py`:
- `MAX_PAGES`: Maximum number of pages to crawl (default: 10000)
- `REQUEST_DELAY`: Delay between requests in seconds (default: 1.0)
- `DOCUMENT_EXTENSIONS`: Set of file extensions to extract

## Requirements

- Python 3.8+
- Chrome browser (for Selenium WebDriver)
