from pydantic import BaseModel, HttpUrl
from typing import Optional, List, Dict
from datetime import datetime


FILE_TYPES = {
    "doc_file": ["doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv", "rtf", "pdf", 
                 "epub", "mobi", "azw3", "txt", "md", "chm", "odt", "ods", "odp", 
                 "pages", "numbers", "key"],
    "graphic_design": ["psd", "ai", "cdr", "tif", "tiff", "svg", "eps", "ico", 
                       "icns", "sketch", "xd", "fig", "indd", "xcf"],
    "archive": ["zip", "rar", "7z", "tar", "gz", "bz2", "xz", "tgz", "tar.gz", 
                "tar.bz2", "tar.xz", "zst", "iso"],
    "mechanical_2d": ["dwg", "dxf", "dwt", "dft", "dgn"],
    "model_3d": ["step", "stp", "iges", "igs", "stl", "obj", "sldprt", "sldasm", 
                 "slddrw", "prt", "asm", "drw", "CATPart", "CATProduct", 
                 "CATDrawing", "ipt", "iam", "idw", "max", "mb", "ma", "fbx", 
                 "sat", "x_t", "jt"],
    "instrument_control": ["s1p", "s2p", "s3p", "s4p", "s5p", "s6p", "snp", 
                           "touch", "m", "fig", "mat", "mlx", "p", "mex", "vi", 
                           "vit", "ctl", "ctt", "llb", "lvlib", "lvclass", 
                           "lvproj", "tdms", "lvm", "xkt", "ckt", "ck1", "ies", 
                           "zvc", "wfm"],
    "circuit_design": ["sch", "schdoc", "dsn", "ewb", "cir", "asc", "lib", "sym", 
                       "pcb", "pcbdoc", "brd", "kicad_pcb", "kicad_sch", "gbr", 
                       "gtl", "gbl", "gts", "gbs", "gto", "gbo", "gmp", "drl", 
                       "odb", "step", "pos", "bom", "net", "ext", "sol"]
}


class TaskCreate(BaseModel):
    target_url: str
    task_name: Optional[str] = None
    use_csv: bool = False
    expected_file_count: Optional[int] = None
    file_types: Optional[Dict[str, List[str]]] = None
    storage_type: str = "local"
    local_folder_name: Optional[str] = None
    google_drive_folder_name: Optional[str] = None
    enable_email_notification: bool = True
    notification_email: Optional[str] = None


class TaskResponse(BaseModel):
    id: int
    user_id: int
    task_name: Optional[str] = None
    target_url: str
    use_csv: bool
    status: str
    progress: int
    total_urls: int
    processed_urls: int
    expected_file_count: Optional[int] = None
    actual_file_count: int
    file_types: Optional[Dict[str, List[str]]] = None
    storage_type: str
    local_folder_name: Optional[str] = None
    local_folder_path: Optional[str] = None
    google_drive_folder_name: Optional[str] = None
    google_drive_folder_link: Optional[str] = None
    enable_email_notification: bool
    notification_email: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TaskProgress(BaseModel):
    id: int
    status: str
    progress: int
    total_urls: int
    processed_urls: int
    actual_file_count: int
    error_message: Optional[str] = None


class CrawledFileResponse(BaseModel):
    id: int
    task_id: int
    source_url: str
    file_name: str
    file_extension: str
    file_category: str
    file_size: Optional[int] = None
    local_path: Optional[str] = None
    google_drive_link: Optional[str] = None
    downloaded_at: datetime

    class Config:
        from_attributes = True


class FileTypesResponse(BaseModel):
    file_types: Dict[str, List[str]]
