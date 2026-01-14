import { useState, useEffect } from 'react';
import { settingsApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { SystemSettings } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Mail, Cloud, Bot, FolderOpen, Send, CheckCircle } from 'lucide-react';

export default function Settings() {
  const { user } = useAuth();
  const [_settings, setSettings] = useState<SystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [smtpFromEmail, setSmtpFromEmail] = useState('');

  const [googleDriveCredentials, setGoogleDriveCredentials] = useState('');

  const [llmApiKey, setLlmApiKey] = useState('');
  const [llmProvider, setLlmProvider] = useState('');

  const [storageBasePath, setStorageBasePath] = useState('/mwphoton/knowledge/datasheet');

  const [testEmail, setTestEmail] = useState(user?.email || '');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const data = await settingsApi.get();
      setSettings(data);
      setSmtpHost(data.smtp_host || '');
      setSmtpPort(String(data.smtp_port || 587));
      setSmtpUser(data.smtp_user || '');
      setSmtpFromEmail(data.smtp_from_email || '');
      setLlmProvider(data.crawl4ai_llm_provider || '');
      setStorageBasePath(data.storage_base_path || '/mwphoton/knowledge/datasheet');
    } catch (err) {
      setError('Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    setIsSaving(true);

    try {
      await settingsApi.update({
        smtp_host: smtpHost || undefined,
        smtp_port: parseInt(smtpPort) || 587,
        smtp_user: smtpUser || undefined,
        smtp_password: smtpPassword || undefined,
        smtp_from_email: smtpFromEmail || undefined,
        google_drive_credentials: googleDriveCredentials || undefined,
        crawl4ai_llm_api_key: llmApiKey || undefined,
        crawl4ai_llm_provider: llmProvider || undefined,
        storage_base_path: storageBasePath || undefined,
      });
      setSuccess('Settings saved successfully');
      setSmtpPassword('');
      setGoogleDriveCredentials('');
      setLlmApiKey('');
    } catch (err) {
      setError('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) return;
    setError('');
    setSuccess('');
    setIsTesting(true);

    try {
      await settingsApi.testEmail(testEmail);
      setSuccess('Test email sent successfully');
    } catch (err) {
      setError('Failed to send test email. Check your SMTP settings.');
    } finally {
      setIsTesting(false);
    }
  };

  const handleTestGoogleDrive = async () => {
    setError('');
    setSuccess('');
    setIsTesting(true);

    try {
      const result = await settingsApi.testGoogleDrive();
      setSuccess(`Google Drive connected! Test folder: ${result.test_folder_link}`);
    } catch (err) {
      setError('Failed to connect to Google Drive. Check your credentials.');
    } finally {
      setIsTesting(false);
    }
  };

  if (!user?.is_admin) {
    return (
      <div className="max-w-4xl mx-auto">
        <Alert variant="destructive">
          <AlertDescription>You don't have permission to access this page. Only administrators can manage settings.</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-10 w-64 bg-slate-700" />
        <Skeleton className="h-96 bg-slate-700" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 mt-1">Configure system settings (Admin only)</p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-600 bg-green-900/20">
          <CheckCircle className="h-4 w-4 text-green-400" />
          <AlertDescription className="text-green-400">{success}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="email">
        <TabsList className="bg-slate-700">
          <TabsTrigger value="email" className="data-[state=active]:bg-slate-600">
            <Mail className="w-4 h-4 mr-2" />
            Email
          </TabsTrigger>
          <TabsTrigger value="google-drive" className="data-[state=active]:bg-slate-600">
            <Cloud className="w-4 h-4 mr-2" />
            Google Drive
          </TabsTrigger>
          <TabsTrigger value="llm" className="data-[state=active]:bg-slate-600">
            <Bot className="w-4 h-4 mr-2" />
            LLM API
          </TabsTrigger>
          <TabsTrigger value="storage" className="data-[state=active]:bg-slate-600">
            <FolderOpen className="w-4 h-4 mr-2" />
            Storage
          </TabsTrigger>
        </TabsList>

        <TabsContent value="email" className="mt-6">
          <Card className="border-slate-700 bg-slate-800/50">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Email Settings (SMTP)
              </CardTitle>
              <CardDescription className="text-slate-400">
                Configure SMTP settings for sending email notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtpHost" className="text-slate-200">SMTP Host</Label>
                  <Input
                    id="smtpHost"
                    type="text"
                    placeholder="smtp.gmail.com"
                    value={smtpHost}
                    onChange={(e) => setSmtpHost(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPort" className="text-slate-200">SMTP Port</Label>
                  <Input
                    id="smtpPort"
                    type="number"
                    placeholder="587"
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtpUser" className="text-slate-200">SMTP Username</Label>
                  <Input
                    id="smtpUser"
                    type="text"
                    placeholder="your-email@gmail.com"
                    value={smtpUser}
                    onChange={(e) => setSmtpUser(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPassword" className="text-slate-200">SMTP Password</Label>
                  <Input
                    id="smtpPassword"
                    type="password"
                    placeholder="Enter to update"
                    value={smtpPassword}
                    onChange={(e) => setSmtpPassword(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtpFromEmail" className="text-slate-200">From Email</Label>
                <Input
                  id="smtpFromEmail"
                  type="email"
                  placeholder="noreply@yourdomain.com"
                  value={smtpFromEmail}
                  onChange={(e) => setSmtpFromEmail(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                />
              </div>

              <div className="pt-4 border-t border-slate-700">
                <Label className="text-slate-200 mb-2 block">Test Email</Label>
                <div className="flex gap-2">
                  <Input
                    type="email"
                    placeholder="test@example.com"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                  />
                  <Button
                    onClick={handleTestEmail}
                    disabled={isTesting || !testEmail}
                    variant="outline"
                    className="border-slate-600 text-slate-300 hover:bg-slate-700"
                  >
                    {isTesting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Send Test
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="google-drive" className="mt-6">
          <Card className="border-slate-700 bg-slate-800/50">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Cloud className="w-5 h-5" />
                Google Drive API
              </CardTitle>
              <CardDescription className="text-slate-400">
                Configure Google Drive API for cloud storage
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="googleDriveCredentials" className="text-slate-200">Service Account Credentials (JSON)</Label>
                <Textarea
                  id="googleDriveCredentials"
                  placeholder='Paste your service account JSON credentials here...'
                  value={googleDriveCredentials}
                  onChange={(e) => setGoogleDriveCredentials(e.target.value)}
                  rows={8}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400 font-mono text-sm"
                />
                <p className="text-sm text-slate-400">
                  Create a service account in Google Cloud Console and download the JSON key file.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-700">
                <Button
                  onClick={handleTestGoogleDrive}
                  disabled={isTesting}
                  variant="outline"
                  className="border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  {isTesting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Cloud className="w-4 h-4 mr-2" />
                  )}
                  Test Connection
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="llm" className="mt-6">
          <Card className="border-slate-700 bg-slate-800/50">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Bot className="w-5 h-5" />
                Crawl4AI LLM Settings
              </CardTitle>
              <CardDescription className="text-slate-400">
                Configure LLM API for advanced content extraction (optional)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="llmProvider" className="text-slate-200">LLM Provider</Label>
                <Input
                  id="llmProvider"
                  type="text"
                  placeholder="openai, anthropic, etc."
                  value={llmProvider}
                  onChange={(e) => setLlmProvider(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="llmApiKey" className="text-slate-200">API Key</Label>
                <Input
                  id="llmApiKey"
                  type="password"
                  placeholder="Enter to update"
                  value={llmApiKey}
                  onChange={(e) => setLlmApiKey(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                />
              </div>
              <p className="text-sm text-slate-400">
                LLM integration is optional. The crawler works without it using CSS/XPath selectors.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="storage" className="mt-6">
          <Card className="border-slate-700 bg-slate-800/50">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <FolderOpen className="w-5 h-5" />
                Storage Settings
              </CardTitle>
              <CardDescription className="text-slate-400">
                Configure local storage path for downloaded files
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="storageBasePath" className="text-slate-200">Base Storage Path</Label>
                <Input
                  id="storageBasePath"
                  type="text"
                  placeholder="/mwphoton/knowledge/datasheet"
                  value={storageBasePath}
                  onChange={(e) => setStorageBasePath(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-400 font-mono"
                />
                <p className="text-sm text-slate-400">
                  Downloaded files will be stored in subdirectories under this path.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Settings'
          )}
        </Button>
      </div>
    </div>
  );
}
