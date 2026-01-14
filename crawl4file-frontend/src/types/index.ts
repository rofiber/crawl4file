export interface User {
  id: number;
  email: string;
  username: string | null;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface Task {
  id: number;
  user_id: number;
  task_name: string | null;
  target_url: string;
  use_csv: boolean;
  csv_file_path: string | null;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  total_urls: number;
  processed_urls: number;
  expected_file_count: number | null;
  actual_file_count: number;
  file_types: FileTypes | null;
  storage_type: string;
  local_folder_name: string | null;
  local_folder_path: string | null;
  google_drive_folder_name: string | null;
  google_drive_folder_link: string | null;
  enable_email_notification: boolean;
  notification_email: string | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface TaskProgress {
  id: number;
  status: string;
  progress: number;
  total_urls: number;
  processed_urls: number;
  actual_file_count: number;
  error_message: string | null;
}

export interface CrawledFile {
  id: number;
  task_id: number;
  source_url: string;
  file_name: string;
  file_extension: string;
  file_category: string;
  file_size: number | null;
  local_path: string | null;
  google_drive_link: string | null;
  downloaded_at: string;
}

export interface FileTypes {
  doc_file: string[];
  graphic_design: string[];
  archive: string[];
  mechanical_2d: string[];
  model_3d: string[];
  instrument_control: string[];
  circuit_design: string[];
}

export interface SystemSettings {
  id: number;
  smtp_host: string | null;
  smtp_port: number | null;
  smtp_user: string | null;
  smtp_from_email: string | null;
  crawl4ai_llm_provider: string | null;
  storage_base_path: string | null;
  updated_at: string | null;
}

export interface TaskCreateRequest {
  target_url: string;
  task_name?: string;
  use_csv?: boolean;
  expected_file_count?: number;
  file_types?: FileTypes;
  storage_type?: string;
  local_folder_name?: string;
  google_drive_folder_name?: string;
  enable_email_notification?: boolean;
  notification_email?: string;
}

export const DEFAULT_FILE_TYPES: FileTypes = {
  doc_file: ["doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv", "rtf", "pdf", 
             "epub", "mobi", "azw3", "txt", "md", "chm", "odt", "ods", "odp", 
             "pages", "numbers", "key"],
  graphic_design: ["psd", "ai", "cdr", "tif", "tiff", "svg", "eps", "ico", 
                   "icns", "sketch", "xd", "fig", "indd", "xcf"],
  archive: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz", "tgz", "tar.gz", 
            "tar.bz2", "tar.xz", "zst", "iso"],
  mechanical_2d: ["dwg", "dxf", "dwt", "dft", "dgn"],
  model_3d: ["step", "stp", "iges", "igs", "stl", "obj", "sldprt", "sldasm", 
             "slddrw", "prt", "asm", "drw", "CATPart", "CATProduct", 
             "CATDrawing", "ipt", "iam", "idw", "max", "mb", "ma", "fbx", 
             "sat", "x_t", "jt"],
  instrument_control: ["s1p", "s2p", "s3p", "s4p", "s5p", "s6p", "snp", 
                       "touch", "m", "fig", "mat", "mlx", "p", "mex", "vi", 
                       "vit", "ctl", "ctt", "llb", "lvlib", "lvclass", 
                       "lvproj", "tdms", "lvm", "xkt", "ckt", "ck1", "ies", 
                       "zvc", "wfm"],
  circuit_design: ["sch", "schdoc", "dsn", "ewb", "cir", "asc", "lib", "sym", 
                   "pcb", "pcbdoc", "brd", "kicad_pcb", "kicad_sch", "gbr", 
                   "gtl", "gbl", "gts", "gbs", "gto", "gbo", "gmp", "drl", 
                   "odb", "step", "pos", "bom", "net", "ext", "sol"]
};
