import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Upload, Download, Edit } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Papa from "papaparse";
import type { Lead } from "@shared/schema";

export default function Leads() {
  const [searchTerm, setSearchTerm] = useState("");
  const [tagFilter, setTagFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [showUpload, setShowUpload] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ["/api/leads", { page, limit: 50 }],
  });

  const importLeadsMutation = useMutation({
    mutationFn: async (leadsData: any[]) => {
      const response = await apiRequest("POST", "/api/leads/import", {
        leads: leadsData
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({
        title: "Success",
        description: `Imported ${data.imported} leads successfully`,
      });
      setShowUpload(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to import leads. Please check your CSV format.",
        variant: "destructive",
      });
    },
  });

  const filteredLeads = (leads as Lead[]).filter((lead) => {
    const matchesSearch = !searchTerm || 
      lead.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.phone.includes(searchTerm);
    
    const matchesTag = tagFilter === "all" || 
      (lead.tags && lead.tags.includes(tagFilter));
    
    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "active" && !lead.suppressed) ||
      (statusFilter === "suppressed" && lead.suppressed);

    return matchesSearch && matchesTag && matchesStatus;
  });

  const getTagVariant = (tag: string) => {
    switch (tag) {
      case "Hot Lead":
        return "bg-chart-1/10 text-chart-1";
      case "Follow Up":
        return "bg-chart-3/10 text-chart-3";
      case "Cold Lead":
        return "bg-muted text-muted-foreground";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const handleFileUpload = (files: File[]) => {
    if (!files.length) return;
    
    const file = files[0];
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast({
        title: "Error",
        description: "Please upload a CSV file",
        variant: "destructive",
      });
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header: string) => {
        // Normalize headers to match our schema
        const headerMap: { [key: string]: string } = {
          'name': 'name',
          'full name': 'name',
          'first name': 'name', 
          'phone': 'phone',
          'phone number': 'phone',
          'mobile': 'phone',
          'notes': 'notes',
          'note': 'notes',
          'tags': 'tags',
          'tag': 'tags'
        };
        return headerMap[header.toLowerCase()] || header.toLowerCase();
      },
      complete: (results: any) => {
        try {
          const leadsData = results.data.map((row: any) => {
            // Clean and validate the data
            const lead = {
              name: row.name || 'Unknown',
              phone: row.phone?.replace(/[^\d+]/g, '') || '', // Clean phone number
              notes: row.notes || '',
              tags: row.tags ? [row.tags] : [],
              suppressed: false
            };

            // Accept any phone format - no strict validation
            if (!lead.phone) {
              lead.phone = 'No phone provided';
            }

            return lead;
          });

          if (leadsData.length === 0) {
            toast({
              title: "Error", 
              description: "No valid leads found in CSV",
              variant: "destructive",
            });
            return;
          }

          importLeadsMutation.mutate(leadsData);
        } catch (error) {
          toast({
            title: "Error",
            description: `CSV parsing error: ${error instanceof Error ? error.message : 'Invalid format'}`,
            variant: "destructive",
          });
        }
      },
      error: (error: any) => {
        toast({
          title: "Error",
          description: `Failed to parse CSV: ${error.message}`,
          variant: "destructive",
        });
      }
    });
  };

  const handleExportCSV = () => {
    if (!(leads as Lead[]).length) {
      toast({
        title: "No data",
        description: "No leads to export",
        variant: "destructive",
      });
      return;
    }

    const csvData = (leads as Lead[]).map(lead => ({
      name: lead.name,
      phone: lead.phone,
      notes: lead.notes || '',
      tags: Array.isArray(lead.tags) ? lead.tags.join(', ') : '',
      suppressed: lead.suppressed ? 'Yes' : 'No',
      created: lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : ''
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `leads-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    toast({
      title: "Success",
      description: `Exported ${(leads as Lead[]).length} leads to CSV`,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-4 bg-muted rounded w-1/2"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Leads</h2>
          <p className="text-muted-foreground">Manage your lead database</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button 
            variant="secondary"
            onClick={handleExportCSV}
            data-testid="button-export-csv"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button 
            onClick={() => setShowUpload(true)}
            data-testid="button-import-leads"
          >
            <Upload className="w-4 h-4 mr-2" />
            Import Leads
          </Button>
        </div>
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Import Leads</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Upload any CSV file - we'll automatically map the columns
                </p>
                <FileDropzone
                  onFilesSelected={handleFileUpload}
                  acceptedFileTypes=".csv"
                  maxFiles={1}
                  className="mb-4"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={() => setShowUpload(false)}
                  disabled={importLeadsMutation.isPending}
                  data-testid="button-cancel-upload"
                >
                  Cancel
                </Button>
                {importLeadsMutation.isPending && (
                  <Button disabled>
                    Importing...
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search and Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <Input 
                placeholder="Search leads..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="input-search-leads"
              />
            </div>
            <Select value={tagFilter} onValueChange={setTagFilter}>
              <SelectTrigger className="w-32" data-testid="select-tag-filter">
                <SelectValue placeholder="All Tags" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tags</SelectItem>
                <SelectItem value="Hot Lead">Hot Lead</SelectItem>
                <SelectItem value="Follow Up">Follow Up</SelectItem>
                <SelectItem value="Cold Lead">Cold Lead</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32" data-testid="select-status-filter">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suppressed">Suppressed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Leads Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox data-testid="checkbox-select-all" />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Added</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLeads.map((lead) => (
              <TableRow key={lead.id} className="hover:bg-muted/50">
                <TableCell>
                  <Checkbox data-testid={`checkbox-lead-${lead.id}`} />
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium text-foreground">{lead.name || "Unknown"}</p>
                    <p className="text-sm text-muted-foreground">lead@example.com</p>
                  </div>
                </TableCell>
                <TableCell className="text-foreground">{lead.phone}</TableCell>
                <TableCell>
                  {lead.tags && lead.tags.length > 0 && (
                    <Badge 
                      className={getTagVariant(lead.tags[0])}
                      data-testid={`tag-${lead.id}`}
                    >
                      {lead.tags[0]}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <Badge 
                    className={lead.suppressed 
                      ? "bg-destructive/10 text-destructive" 
                      : "bg-chart-2/10 text-chart-2"
                    }
                    data-testid={`status-${lead.id}`}
                  >
                    {lead.suppressed ? "Suppressed" : "Active"}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(lead.createdAt!).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    data-testid={`button-edit-${lead.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-6">
        <p className="text-sm text-muted-foreground">
          Showing {filteredLeads.length} of {leads.length} results
        </p>
        <div className="flex items-center space-x-2">
          <Button 
            variant="outline" 
            size="sm" 
            disabled={page === 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            data-testid="button-previous-page"
          >
            Previous
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="bg-primary text-primary-foreground"
            data-testid="button-current-page"
          >
            {page}
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setPage(p => p + 1)}
            data-testid="button-next-page"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
