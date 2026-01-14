# crawl4file

A web-based document crawler system that extracts and downloads documents from websites. Built with FastAPI (Python) backend and React (TypeScript) frontend.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              crawl4file System                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐       │
│  │   React Frontend │────▶│  FastAPI Backend │────▶│  SQLite Database │       │
│  │   (Port 5173)   │     │   (Port 8000)   │     │                 │       │
│  └─────────────────┘     └─────────────────┘     └─────────────────┘       │
│           │                      │                                          │
│           │                      ├──────────────────────────────────┐       │
│           │                      │                                  │       │
│           │              ┌───────▼───────┐              ┌───────────▼──────┐│
│           │              │   Crawl4AI    │              │   Google Drive   ││
│           │              │   (Crawler)   │              │      API         ││
│           │              └───────────────┘              └──────────────────┘│
│           │                      │                                          │
│           │              ┌───────▼───────┐              ┌──────────────────┐│
│           │              │ Local Storage │              │    SMTP Email    ││
│           │              │  /mwphoton/   │              │   Notifications  ││
│           │              └───────────────┘              └──────────────────┘│
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.11+)
- **Database**: SQLite (can be configured for MySQL)
- **Crawler**: Crawl4AI (Playwright-based)
- **Authentication**: JWT tokens with bcrypt password hashing
- **Email**: aiosmtplib for async email notifications
- **Cloud Storage**: Google Drive API

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Routing**: React Router v6

## Features

### User Management
- User registration with email
- JWT-based authentication
- First registered user becomes admin
- Admin can configure system settings

### Crawling
- Automatic website crawling with Crawl4AI
- CSV-based targeted crawling for anti-bot sites
- Real-time progress tracking
- Anti-bot detection handling with stealth mode

### File Types Supported
| Category | Extensions |
|----------|------------|
| Documents | doc, docx, xls, xlsx, ppt, pptx, csv, rtf, pdf, epub, mobi, azw3, txt, md, chm, odt, ods, odp, pages, numbers, key |
| Graphic Design | psd, ai, cdr, tif, tiff, svg, eps, ico, icns, sketch, xd, fig, indd, xcf |
| Archives | zip, rar, 7z, tar, gz, bz2, xz, tgz, tar.gz, tar.bz2, tar.xz, zst, iso |
| 2D CAD | dwg, dxf, dwt, dft, dgn |
| 3D Models | step, stp, iges, igs, stl, obj, sldprt, sldasm, slddrw, prt, asm, drw, CATPart, CATProduct, CATDrawing, ipt, iam, idw, max, mb, ma, fbx, sat, x_t, jt |
| Instrument Control | s1p, s2p, s3p, s4p, s5p, s6p, snp, touch, m, fig, mat, mlx, p, mex, vi, vit, ctl, ctt, llb, lvlib, lvclass, lvproj, tdms, lvm, xkt, ckt, ck1, ies, zvc, wfm |
| Circuit Design | sch, schdoc, dsn, ewb, cir, asc, lib, sym, pcb, pcbdoc, brd, kicad_pcb, kicad_sch, gbr, gtl, gbl, gts, gbs, gto, gbo, gmp, drl, odb, step, pos, bom, net, ext, sol |

### Storage Options
- **Local Storage**: Files saved to `/mwphoton/knowledge/datasheet/{folder}/`
- **Google Drive**: Files uploaded to `knowledge/{folder}/` in Google Drive
- **Both**: Simultaneous local and cloud storage

### Notifications
- Email alerts when file count is below expected
- Task completion notifications
- Registration welcome emails

## Project Structure

```
website/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI application entry point
│   │   ├── config.py            # Configuration settings
│   │   ├── models/              # SQLAlchemy models
│   │   │   ├── database.py      # Database connection
│   │   │   ├── user.py          # User and SystemSettings models
│   │   │   └── task.py          # CrawlTask and CrawledFile models
│   │   ├── schemas/             # Pydantic schemas
│   │   │   ├── user.py          # User-related schemas
│   │   │   └── task.py          # Task-related schemas
│   │   ├── services/            # Business logic
│   │   │   ├── auth.py          # Authentication service
│   │   │   ├── crawler.py       # Crawl4AI crawler service
│   │   │   ├── email.py         # Email notification service
│   │   │   └── google_drive.py  # Google Drive integration
│   │   ├── routers/             # API endpoints
│   │   │   ├── auth.py          # Authentication routes
│   │   │   ├── tasks.py         # Task management routes
│   │   │   ├── settings.py      # Admin settings routes
│   │   │   └── files.py         # File download routes
│   │   └── utils/               # Utility functions
│   ├── requirements.txt
│   └── .env
│
├── crawl4file-frontend/
│   ├── src/
│   │   ├── App.tsx              # Main application component
│   │   ├── main.tsx             # Entry point
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx  # Authentication context
│   │   ├── pages/
│   │   │   ├── Login.tsx        # Login page
│   │   │   ├── Register.tsx     # Registration page
│   │   │   ├── Dashboard.tsx    # Task dashboard
│   │   │   ├── NewTask.tsx      # Create new task
│   │   │   ├── TaskDetail.tsx   # Task details and progress
│   │   │   └── Settings.tsx     # Admin settings
│   │   ├── components/
│   │   │   ├── Layout.tsx       # Main layout component
│   │   │   └── ui/              # shadcn/ui components
│   │   ├── services/
│   │   │   └── api.ts           # API client
│   │   └── types/
│   │       └── index.ts         # TypeScript types
│   ├── package.json
│   └── .env
│
└── README.md
```

## Installation

### Prerequisites
- Python 3.11+
- Node.js 18+
- npm or yarn

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Run the server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Setup

```bash
cd crawl4file-frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your API URL

# Run development server
npm run dev
```

## Configuration

### Backend Environment Variables (.env)

```env
APP_NAME=crawl4file
DATABASE_URL=sqlite:///./crawl4file.db
SECRET_KEY=your-secret-key-change-in-production
STORAGE_BASE_PATH=/mwphoton/knowledge/datasheet

# SMTP Settings (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com

# Google Drive (optional)
GOOGLE_DRIVE_CREDENTIALS_FILE=path/to/credentials.json

# Crawl4AI LLM (optional)
CRAWL4AI_LLM_API_KEY=your-api-key
CRAWL4AI_LLM_PROVIDER=openai
```

### Frontend Environment Variables (.env)

```env
VITE_API_URL=http://localhost:8000
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT token
- `GET /api/auth/me` - Get current user info

### Tasks
- `POST /api/tasks/` - Create new crawl task
- `GET /api/tasks/` - List all tasks
- `GET /api/tasks/{id}` - Get task details
- `GET /api/tasks/{id}/progress` - Get task progress
- `GET /api/tasks/{id}/files` - Get downloaded files
- `POST /api/tasks/{id}/upload-csv` - Upload CSV for targeted crawling
- `POST /api/tasks/{id}/cancel` - Cancel running task
- `DELETE /api/tasks/{id}` - Delete task

### Settings (Admin only)
- `GET /api/settings/` - Get system settings
- `PUT /api/settings/` - Update system settings
- `GET /api/settings/file-types` - Get supported file types
- `POST /api/settings/test-email` - Send test email
- `POST /api/settings/test-google-drive` - Test Google Drive connection

### Files
- `GET /api/files/template/url.csv` - Download CSV template
- `GET /api/files/download/{id}` - Download file
- `GET /api/files/browse/{task_id}` - Browse task files

## Usage

1. **Register**: Create an account (first user becomes admin)
2. **Login**: Sign in with your credentials
3. **Create Task**: Enter website URL and configure options
4. **Monitor Progress**: Watch real-time crawling progress
5. **Download Files**: Access downloaded files locally or via Google Drive

### CSV Template for Targeted Crawling

```csv
url,category
https://www.example.com/page1,
https://www.example.com/page2,
https://www.example.com/documents/file.pdf,
```

## License

Copyright (c) crawl4file. All rights reserved.
