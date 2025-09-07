import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import Papa from 'papaparse';
import { 
  Upload, 
  Search, 
  Filter, 
  Phone, 
  MessageSquare, 
  UserX,
  FileText,
  Users,
  Zap
} from 'lucide-react';

export default function LeadsPage() {
  const [search, setSearch] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isImportAndCallOpen, setIsImportAndCallOpen] = useState(false);
  const [batchCallData, setBatchCallData] = useState({
    campaignName: '',
    systemPrompt: '',
    maxConcurrency: 5
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch leads
  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['/api/leads', search],
    enabled: true
  });

  // Import leads mutation
  const importMutation = useMutation({
    mutationFn: api.importLeads,
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      toast({
        title: 'Import successful',
        description: `${data.imported || data.length || 'Some'} leads imported successfully`,
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Import failed',
        description: error.message,
      });
    }
  });

  // Suppress lead mutation
  const suppressMutation = useMutation({
    mutationFn: api.suppressLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      toast({
        title: 'Lead suppressed',
        description: 'Lead has been added to suppression list',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Suppress failed',
        description: error.message,
      });
    }
  });

  // Import and call mutation
  const importAndCallMutation = useMutation({
    mutationFn: ({ leads, ...params }: any) => api.importAndCall(leads, params.campaignName, params.systemPrompt, params.maxConcurrency),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      setIsImportAndCallOpen(false);
      setBatchCallData({ campaignName: '', systemPrompt: '', maxConcurrency: 5 });
      toast({
        title: 'Batch calling started!',
        description: data.message || 'Campaign started successfully',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Batch call failed',
        description: error.message,
      });
    }
  });

  // CSV file upload mutation
  const csvUploadMutation = useMutation({
    mutationFn: api.importCsvFile,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      toast({
        title: 'CSV imported successfully!',
        description: `Imported: ${data.inserted}, Skipped invalid: ${data.skipped_invalid}, Skipped duplicates: ${data.skipped_duplicates}`,
      });
      setIsUploading(false);
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'CSV import failed',
        description: error.message,
      });
      setIsUploading(false);
    }
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    csvUploadMutation.mutate(file);
    event.target.value = '';
  };

  const handleSuppressLead = (id: string) => {
    suppressMutation.mutate(id);
  };

  // Import CSV and start campaign mutation
  const importCsvAndStartMutation = useMutation({
    mutationFn: ({ file, campaignData }: { file: File; campaignData: any }) => {
      console.log('Starting CSV upload with file:', file.name, 'campaign:', campaignData.name);
      return api.importCsvAndStartCampaign(file, campaignData);
    },
    onSuccess: (data) => {
      console.log('Campaign started successfully:', data);
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      setIsImportAndCallOpen(false);
      setBatchCallData({ campaignName: '', systemPrompt: '', maxConcurrency: 5 });
      toast({
        title: '🎉 Campaign Started!',
        description: `${data.importSummary?.imported || 0} leads imported. Campaign "${data.campaignId ? 'created' : 'started'}" successfully!`,
      });
      setIsUploading(false);
    },
    onError: (error: any) => {
      console.error('Campaign start error details:', error);
      const errorMessage = error?.message || error?.toString() || 'Unknown error occurred';
      toast({
        variant: 'destructive',
        title: 'Failed to start campaign',
        description: errorMessage,
      });
      setIsUploading(false);
    }
  });

  const handleImportAndCall = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      console.log('No file selected');
      return;
    }

    console.log('File selected:', file.name, file.size, 'bytes');

    if (!batchCallData.campaignName.trim()) {
      toast({
        variant: 'destructive',
        title: 'Campaign name required',
        description: 'Please enter a campaign name for batch calling',
      });
      return;
    }

    setIsUploading(true);
    
    const campaignData = {
      name: batchCallData.campaignName,
      system_prompt: batchCallData.systemPrompt || undefined,
      max_concurrency: batchCallData.maxConcurrency,
      window_start: "09:00",
      window_end: "18:00"
    };

    console.log('Submitting campaign data:', campaignData);
    importCsvAndStartMutation.mutate({ file, campaignData });
    event.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Leads</h1>
          <p className="text-gray-600">Manage your contact database</p>
        </div>
      </div>

      {/* Upload Section - ElevenLabs Style */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-dashed border-blue-200">
        <CardContent className="p-8">
          <div className="text-center space-y-6">
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <Upload className="h-8 w-8 text-blue-600" />
            </div>
            
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Upload Your Leads</h2>
              <p className="text-gray-600 max-w-2xl mx-auto">
                Upload a CSV file to import leads, or use Import & Call to start an AI calling campaign immediately
              </p>
            </div>

            <div className="flex items-center justify-center space-x-4">
              {/* Standard CSV Upload */}
              <div>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="csv-upload"
                  data-testid="input-csv-upload"
                />
                <label htmlFor="csv-upload">
                  <Button 
                    size="lg"
                    variant="outline"
                    className="cursor-pointer px-8 py-3" 
                    disabled={isUploading || csvUploadMutation.isPending}
                    data-testid="button-upload-csv"
                  >
                    <FileText className="h-5 w-5 mr-2" />
                    {isUploading || csvUploadMutation.isPending ? 'Uploading...' : 'Upload CSV'}
                  </Button>
                </label>
              </div>

              <div className="text-gray-400 font-medium">OR</div>

              {/* Import & Call */}
              <Dialog open={isImportAndCallOpen} onOpenChange={setIsImportAndCallOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700" data-testid="button-import-and-call">
                    <Zap className="h-5 w-5 mr-2" />
                    Import & Call with AI
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px]">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold">Import CSV & Start AI Calling</DialogTitle>
                    <p className="text-sm text-gray-600">
                      Upload leads and immediately start an AI calling campaign like ElevenLabs
                    </p>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Campaign Name *</label>
                      <Input
                        placeholder="e.g. Q1 Real Estate Outreach"
                        value={batchCallData.campaignName}
                        onChange={(e) => setBatchCallData({ ...batchCallData, campaignName: e.target.value })}
                        data-testid="input-batch-campaign-name"
                        className="text-base"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">AI Instructions (Optional)</label>
                      <Textarea
                        placeholder="You are a friendly sales assistant calling about real estate opportunities. Be conversational and helpful..."
                        value={batchCallData.systemPrompt}
                        onChange={(e) => setBatchCallData({ ...batchCallData, systemPrompt: e.target.value })}
                        className="h-24 text-base"
                        data-testid="input-batch-system-prompt"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Max Concurrent Calls</label>
                      <Input
                        type="number"
                        min="1"
                        max="20"
                        value={batchCallData.maxConcurrency}
                        onChange={(e) => setBatchCallData({ ...batchCallData, maxConcurrency: parseInt(e.target.value) })}
                        data-testid="input-batch-concurrency"
                        className="text-base"
                      />
                    </div>

                    <div className="border-t pt-6">
                      <div 
                        className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:bg-gray-100 transition-colors cursor-pointer"
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.add('border-blue-400', 'bg-blue-50');
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.remove('border-blue-400', 'bg-blue-50');
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.remove('border-blue-400', 'bg-blue-50');
                          const files = e.dataTransfer.files;
                          if (files.length > 0) {
                            const file = files[0];
                            if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
                              if (!batchCallData.campaignName.trim()) {
                                toast({
                                  variant: 'destructive',
                                  title: 'Campaign name required',
                                  description: 'Please enter a campaign name first',
                                });
                                return;
                              }
                              setIsUploading(true);
                              const campaignData = {
                                name: batchCallData.campaignName,
                                system_prompt: batchCallData.systemPrompt || undefined,
                                max_concurrency: batchCallData.maxConcurrency,
                                window_start: "09:00",
                                window_end: "18:00"
                              };
                              importCsvAndStartMutation.mutate({ file, campaignData });
                            } else {
                              toast({
                                variant: 'destructive',
                                title: 'Invalid file type',
                                description: 'Please upload a CSV file',
                              });
                            }
                          }
                        }}
                      >
                        <input
                          type="file"
                          accept=".csv"
                          onChange={handleImportAndCall}
                          className="hidden"
                          id="csv-import-and-call"
                          data-testid="input-csv-import-and-call"
                        />
                        <label htmlFor="csv-import-and-call" className="cursor-pointer block">
                          <div>
                            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-600 mb-4">Drop your CSV file here or click to browse</p>
                            <Button 
                              className="w-full cursor-pointer bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700" 
                              disabled={isUploading || importCsvAndStartMutation.isPending || !batchCallData.campaignName.trim()}
                              data-testid="button-upload-and-call"
                              size="lg"
                              type="button"
                            >
                              <Zap className="h-5 w-5 mr-2" />
                              {isUploading || importCsvAndStartMutation.isPending ? 'Starting Campaign...' : 'Upload CSV & Start Calling'}
                            </Button>
                          </div>
                        </label>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="text-sm text-blue-800 space-y-1">
                        <p className="font-medium">📋 Requirements:</p>
                        <p>• CSV must contain "name" and "phone" columns</p>
                        <p>• Calls start immediately after upload</p>
                        <p>• AI will call within business hours (9 AM - 6 PM)</p>
                        <p>• Powered by ElevenLabs AI voice technology</p>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="text-sm text-gray-500">
              Supports CSV files with name, phone, notes, and tags columns
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Array.isArray(leads) ? leads.length : 0}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <Phone className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Array.isArray(leads) ? leads.filter((l: any) => !l.suppressed).length : 0}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Suppressed</CardTitle>
            <UserX className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Array.isArray(leads) ? leads.filter((l: any) => l.suppressed).length : 0}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tagged</CardTitle>
            <Filter className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Array.isArray(leads) ? leads.filter((l: any) => l.tags?.length > 0).length : 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search leads..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-leads"
          />
        </div>
        <Button variant="outline" data-testid="button-filter">
          <Filter className="h-4 w-4 mr-2" />
          Filters
        </Button>
      </div>

      {/* Leads Table */}
      <Card>
        <CardContent className="p-0">
          {!Array.isArray(leads) || leads.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No leads yet</h3>
              <p className="text-gray-600 mb-4">Upload a CSV file to get started with your leads</p>
              <label htmlFor="csv-upload">
                <Button className="cursor-pointer">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload CSV
                </Button>
              </label>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.isArray(leads) && leads.map((lead: any) => (
                  <TableRow key={lead.id} data-testid={`row-lead-${lead.id}`}>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>{lead.phone}</TableCell>
                    <TableCell className="max-w-xs truncate">{lead.notes || '-'}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {lead.tags?.map((tag: string, index: number) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        )) || '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={lead.suppressed ? 'destructive' : 'default'}>
                        {lead.suppressed ? 'Suppressed' : 'Active'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-sms-${lead.id}`}
                        >
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleSuppressLead(lead.id)}
                          disabled={lead.suppressed || suppressMutation.isPending}
                          data-testid={`button-suppress-${lead.id}`}
                        >
                          <UserX className="h-4 w-4" />
                        </Button>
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