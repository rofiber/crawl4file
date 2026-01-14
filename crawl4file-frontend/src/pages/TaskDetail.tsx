import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tasksApi, filesApi } from '../services/api';
import type { Task, CrawledFile } from '../types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  ArrowLeft, RefreshCw, Trash2, StopCircle, Upload, ExternalLink, 
  FolderOpen, FileText, Clock, CheckCircle, XCircle, Loader2, Ban,
  Download, File
} from 'lucide-react';

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode; color: string }> = {
  pending: { label: 'Pending', variant: 'secondary', icon: <Clock className="w-4 h-4" />, color: 'text-slate-400' },
  running: { label: 'Running', variant: 'default', icon: <Loader2 className="w-4 h-4 animate-spin" />, color: 'text-blue-400' },
  completed: { label: 'Completed', variant: 'outline', icon: <CheckCircle className="w-4 h-4" />, color: 'text-green-400' },
  failed: { label: 'Failed', variant: 'destructive', icon: <XCircle className="w-4 h-4" />, color: 'text-red-400' },
  cancelled: { label: 'Cancelled', variant: 'secondary', icon: <Ban className="w-4 h-4" />, color: 'text-slate-400' },
};

const FILE_CATEGORY_LABELS: Record<string, string> = {
  doc_file: 'Documents',
  graphic_design: 'Graphic Design',
  archive: 'Archives',
  mechanical_2d: '2D CAD',
  model_3d: '3D Models',
  instrument_control: 'Instrument Control',
  circuit_design: 'Circuit Design',
  unknown: 'Other',
};

export default function TaskDetail() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [task, setTask] = useState<Task | null>(null);
  const [files, setFiles] = useState<CrawledFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const fetchTask = async () => {
    if (!taskId) return;
    try {
      const data = await tasksApi.get(parseInt(taskId));
      setTask(data);
    } catch (err) {
      setError('Failed to load task');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFiles = async () => {
    if (!taskId) return;
    try {
      const category = selectedCategory === 'all' ? undefined : selectedCategory;
      const data = await tasksApi.getFiles(parseInt(taskId), category);
      setFiles(data);
    } catch (err) {
      console.error('Failed to load files:', err);
    }
  };

  useEffect(() => {
    fetchTask();
  }, [taskId]);

  useEffect(() => {
    if (task) {
      fetchFiles();
    }
  }, [task, selectedCategory]);

  useEffect(() => {
    if (task?.status === 'running' || task?.status === 'pending') {
      const interval = setInterval(fetchTask, 3000);
      return () => clearInterval(interval);
    }
  }, [task?.status]);

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !taskId) return;

    setIsUploading(true);
    try {
      await tasksApi.uploadCsv(parseInt(taskId), file);
      fetchTask();
    } catch (err) {
      setError('Failed to upload CSV');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancel = async () => {
    if (!taskId) return;
    try {
      await tasksApi.cancel(parseInt(taskId));
      fetchTask();
    } catch (err) {
      setError('Failed to cancel task');
    }
  };

  const handleDelete = async () => {
    if (!taskId) return;
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await tasksApi.delete(parseInt(taskId));
      navigate('/dashboard');
    } catch (err) {
      setError('Failed to delete task');
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString();
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileCategories = () => {
    const categories = new Set(files.map(f => f.file_category));
    return Array.from(categories);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64 bg-slate-700" />
        <Skeleton className="h-48 bg-slate-700" />
        <Skeleton className="h-96 bg-slate-700" />
      </div>
    );
  }

  if (!task) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Task not found</AlertDescription>
      </Alert>
    );
  }

  const status = statusConfig[task.status] || statusConfig.pending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-white">{task.task_name || `Task #${task.id}`}</h1>
            <p className="text-slate-400 mt-1 truncate max-w-lg">{task.target_url}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchTask} className="border-slate-600 text-slate-300 hover:bg-slate-700">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          {(task.status === 'pending' || task.status === 'running') && (
            <Button variant="outline" onClick={handleCancel} className="border-orange-600 text-orange-400 hover:bg-orange-900/20">
              <StopCircle className="w-4 h-4 mr-2" />
              Cancel
            </Button>
          )}
          <Button variant="outline" onClick={handleDelete} className="border-red-600 text-red-400 hover:bg-red-900/20">
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-slate-700 bg-slate-800/50 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Task Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
              <Badge variant={status.variant} className="flex items-center gap-1 text-base px-3 py-1">
                {status.icon}
                {status.label}
              </Badge>
              {task.error_message && (
                <span className="text-red-400 text-sm">{task.error_message}</span>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Progress</span>
                <span className="text-white">{task.progress}%</span>
              </div>
              <Progress value={task.progress} className="h-3" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-slate-400 text-sm">URLs Processed</p>
                <p className="text-2xl font-bold text-white">{task.processed_urls} / {task.total_urls}</p>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-slate-400 text-sm">Files Found</p>
                <p className="text-2xl font-bold text-cyan-400">{task.actual_file_count}</p>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-slate-400 text-sm">Expected Files</p>
                <p className="text-2xl font-bold text-white">{task.expected_file_count || '-'}</p>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-slate-400 text-sm">Storage</p>
                <p className="text-lg font-bold text-white capitalize">{task.storage_type}</p>
              </div>
            </div>

            {task.use_csv && task.status === 'pending' && !task.csv_file_path && (
              <div className="bg-slate-700/30 rounded-lg p-6 text-center">
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-white mb-2">Upload CSV File</h3>
                <p className="text-slate-400 mb-4">Upload a CSV file with URLs to start crawling</p>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleCsvUpload}
                  accept=".csv"
                  className="hidden"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Select CSV File
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-700 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FolderOpen className="w-5 h-5" />
              Storage Location
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {task.local_folder_path && (
              <div className="space-y-2">
                <p className="text-slate-400 text-sm">Local Path</p>
                <p className="text-white text-sm font-mono bg-slate-700/50 p-2 rounded break-all">
                  {task.local_folder_path}
                </p>
              </div>
            )}
            {task.google_drive_folder_link && (
              <div className="space-y-2">
                <p className="text-slate-400 text-sm">Google Drive</p>
                <a
                  href={task.google_drive_folder_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open in Google Drive
                </a>
              </div>
            )}
            <div className="pt-4 border-t border-slate-700 space-y-2">
              <p className="text-slate-400 text-sm">Created</p>
              <p className="text-white">{formatDate(task.created_at)}</p>
            </div>
            {task.started_at && (
              <div className="space-y-2">
                <p className="text-slate-400 text-sm">Started</p>
                <p className="text-white">{formatDate(task.started_at)}</p>
              </div>
            )}
            {task.completed_at && (
              <div className="space-y-2">
                <p className="text-slate-400 text-sm">Completed</p>
                <p className="text-white">{formatDate(task.completed_at)}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-700 bg-slate-800/50">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <File className="w-5 h-5" />
            Downloaded Files ({files.length})
          </CardTitle>
          <CardDescription className="text-slate-400">
            Files downloaded during this crawl task
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="bg-slate-700 mb-4 flex-wrap h-auto">
              <TabsTrigger value="all" className="data-[state=active]:bg-slate-600">All</TabsTrigger>
              {getFileCategories().map((cat) => (
                <TabsTrigger key={cat} value={cat} className="data-[state=active]:bg-slate-600">
                  {FILE_CATEGORY_LABELS[cat] || cat}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {files.length === 0 ? (
            <div className="text-center py-12">
              <File className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-300">No files yet</h3>
              <p className="text-slate-400 mt-1">Files will appear here as they are downloaded</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700 hover:bg-slate-700/50">
                  <TableHead className="text-slate-400">File Name</TableHead>
                  <TableHead className="text-slate-400">Category</TableHead>
                  <TableHead className="text-slate-400">Extension</TableHead>
                  <TableHead className="text-slate-400">Size</TableHead>
                  <TableHead className="text-slate-400">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {files.map((file) => (
                  <TableRow key={file.id} className="border-slate-700 hover:bg-slate-700/50">
                    <TableCell className="text-white font-medium max-w-xs truncate">
                      {file.file_name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-slate-300">
                        {FILE_CATEGORY_LABELS[file.file_category] || file.file_category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-300 uppercase">{file.file_extension}</TableCell>
                    <TableCell className="text-slate-300">{formatFileSize(file.file_size)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {file.local_path && (
                          <a href={filesApi.downloadFile(file.id)} download>
                            <Button size="sm" variant="ghost" className="text-cyan-400 hover:text-cyan-300">
                              <Download className="w-4 h-4" />
                            </Button>
                          </a>
                        )}
                        {file.google_drive_link && (
                          <a href={file.google_drive_link} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="ghost" className="text-cyan-400 hover:text-cyan-300">
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
