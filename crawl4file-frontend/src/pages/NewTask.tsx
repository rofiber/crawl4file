import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tasksApi, filesApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { DEFAULT_FILE_TYPES } from '../types';
import type { FileTypes } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Globe, Upload, FolderOpen, Mail, FileType, Download } from 'lucide-react';

const FILE_TYPE_LABELS: Record<keyof FileTypes, string> = {
  doc_file: 'Documents',
  graphic_design: 'Graphic Design',
  archive: 'Archives',
  mechanical_2d: '2D CAD',
  model_3d: '3D Models',
  instrument_control: 'Instrument Control',
  circuit_design: 'Circuit Design',
};

export default function NewTask() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [targetUrl, setTargetUrl] = useState('');
  const [taskName, setTaskName] = useState('');
  const [useCsv, setUseCsv] = useState(false);
  const [expectedFileCount, setExpectedFileCount] = useState<number | undefined>();

  const [selectedFileTypes, setSelectedFileTypes] = useState<Record<keyof FileTypes, boolean>>({
    doc_file: true,
    graphic_design: true,
    archive: true,
    mechanical_2d: true,
    model_3d: true,
    instrument_control: true,
    circuit_design: true,
  });

  const [storageType, setStorageType] = useState('local');
  const [localFolderName, setLocalFolderName] = useState('');
  const [googleDriveFolderName, setGoogleDriveFolderName] = useState('');

  const [enableEmailNotification, setEnableEmailNotification] = useState(true);
  const [notificationEmail, setNotificationEmail] = useState(user?.email || '');

  const handleFileTypeToggle = (type: keyof FileTypes) => {
    setSelectedFileTypes(prev => ({ ...prev, [type]: !prev[type] }));
  };

  const getSelectedFileTypes = (): FileTypes => {
    const result: Partial<FileTypes> = {};
    for (const [key, selected] of Object.entries(selectedFileTypes)) {
      if (selected) {
        result[key as keyof FileTypes] = DEFAULT_FILE_TYPES[key as keyof FileTypes];
      }
    }
    return result as FileTypes;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const task = await tasksApi.create({
        target_url: targetUrl,
        task_name: taskName || undefined,
        use_csv: useCsv,
        expected_file_count: expectedFileCount,
        file_types: getSelectedFileTypes(),
        storage_type: storageType,
        local_folder_name: localFolderName || undefined,
        google_drive_folder_name: googleDriveFolderName || undefined,
        enable_email_notification: enableEmailNotification,
        notification_email: notificationEmail || undefined,
      });

      navigate(`/tasks/${task.id}`);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create task';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Create New Task</h1>
        <p className="text-slate-400 mt-1">Configure your web crawling task</p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="border-slate-700 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Globe className="w-5 h-5" />
              Website Information
            </CardTitle>
            <CardDescription className="text-slate-400">
              Enter the website URL to crawl
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="targetUrl" className="text-slate-200">Target URL *</Label>
              <Input
                id="targetUrl"
                type="url"
                placeholder="https://www.example.com"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                required
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="taskName" className="text-slate-200">Task Name (optional)</Label>
              <Input
                id="taskName"
                type="text"
                placeholder="My Crawl Task"
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
              />
            </div>
            <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
              <div className="space-y-1">
                <Label className="text-slate-200">Use CSV for targeted crawling</Label>
                <p className="text-sm text-slate-400">Upload a CSV file with specific URLs to crawl</p>
              </div>
              <Switch checked={useCsv} onCheckedChange={setUseCsv} />
            </div>
            {useCsv && (
              <div className="flex items-center gap-4 p-4 bg-slate-700/30 rounded-lg">
                <Upload className="w-8 h-8 text-slate-400" />
                <div className="flex-1">
                  <p className="text-slate-300">Upload CSV after creating the task</p>
                  <a
                    href={filesApi.downloadTemplate()}
                    className="text-cyan-400 hover:text-cyan-300 text-sm flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    Download CSV template (url.csv)
                  </a>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="expectedFileCount" className="text-slate-200">Expected File Count (optional)</Label>
              <Input
                id="expectedFileCount"
                type="number"
                placeholder="100"
                value={expectedFileCount || ''}
                onChange={(e) => setExpectedFileCount(e.target.value ? parseInt(e.target.value) : undefined)}
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
              />
              <p className="text-sm text-slate-400">You'll be notified if fewer files are found</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-700 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FileType className="w-5 h-5" />
              File Types
            </CardTitle>
            <CardDescription className="text-slate-400">
              Select which file types to download
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {(Object.keys(FILE_TYPE_LABELS) as Array<keyof FileTypes>).map((type) => (
                <div
                  key={type}
                  className="flex items-center space-x-2 p-3 bg-slate-700/50 rounded-lg cursor-pointer hover:bg-slate-700"
                  onClick={() => handleFileTypeToggle(type)}
                >
                  <Checkbox
                    checked={selectedFileTypes[type]}
                    onCheckedChange={() => handleFileTypeToggle(type)}
                  />
                  <div>
                    <Label className="text-slate-200 cursor-pointer">{FILE_TYPE_LABELS[type]}</Label>
                    <p className="text-xs text-slate-400">{DEFAULT_FILE_TYPES[type].length} extensions</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-700 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FolderOpen className="w-5 h-5" />
              Storage Settings
            </CardTitle>
            <CardDescription className="text-slate-400">
              Choose where to save downloaded files
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={storageType} onValueChange={setStorageType}>
              <TabsList className="bg-slate-700">
                <TabsTrigger value="local" className="data-[state=active]:bg-slate-600">Local Storage</TabsTrigger>
                <TabsTrigger value="google_drive" className="data-[state=active]:bg-slate-600">Google Drive</TabsTrigger>
                <TabsTrigger value="both" className="data-[state=active]:bg-slate-600">Both</TabsTrigger>
              </TabsList>
              <TabsContent value="local" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="localFolderName" className="text-slate-200">Folder Name (optional)</Label>
                  <Input
                    id="localFolderName"
                    type="text"
                    placeholder="Leave empty to use domain name"
                    value={localFolderName}
                    onChange={(e) => setLocalFolderName(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                  />
                  <p className="text-sm text-slate-400">Files will be saved to: /mwphoton/knowledge/datasheet/{localFolderName || '{domain}'}/</p>
                </div>
              </TabsContent>
              <TabsContent value="google_drive" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="googleDriveFolderName" className="text-slate-200">Google Drive Folder Name (optional)</Label>
                  <Input
                    id="googleDriveFolderName"
                    type="text"
                    placeholder="Leave empty to use domain name"
                    value={googleDriveFolderName}
                    onChange={(e) => setGoogleDriveFolderName(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                  />
                  <p className="text-sm text-slate-400">Files will be saved to: knowledge/{googleDriveFolderName || '{domain}'}/</p>
                </div>
              </TabsContent>
              <TabsContent value="both" className="space-y-4 mt-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="localFolderNameBoth" className="text-slate-200">Local Folder Name</Label>
                    <Input
                      id="localFolderNameBoth"
                      type="text"
                      placeholder="Leave empty to use domain name"
                      value={localFolderName}
                      onChange={(e) => setLocalFolderName(e.target.value)}
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="googleDriveFolderNameBoth" className="text-slate-200">Google Drive Folder Name</Label>
                    <Input
                      id="googleDriveFolderNameBoth"
                      type="text"
                      placeholder="Leave empty to use domain name"
                      value={googleDriveFolderName}
                      onChange={(e) => setGoogleDriveFolderName(e.target.value)}
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="border-slate-700 bg-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Email Notifications
            </CardTitle>
            <CardDescription className="text-slate-400">
              Get notified about task completion and issues
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
              <div className="space-y-1">
                <Label className="text-slate-200">Enable email notifications</Label>
                <p className="text-sm text-slate-400">Receive alerts when task completes or encounters issues</p>
              </div>
              <Switch checked={enableEmailNotification} onCheckedChange={setEnableEmailNotification} />
            </div>
            {enableEmailNotification && (
              <div className="space-y-2">
                <Label htmlFor="notificationEmail" className="text-slate-200">Notification Email</Label>
                <Input
                  id="notificationEmail"
                  type="email"
                  placeholder="you@example.com"
                  value={notificationEmail}
                  onChange={(e) => setNotificationEmail(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                />
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/dashboard')}
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              'Create Task'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
