import { useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Upload } from "lucide-react";

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  acceptedFileTypes?: string;
  maxFiles?: number;
  className?: string;
}

export function FileDropzone({
  onFilesSelected,
  acceptedFileTypes = "*",
  maxFiles = 1,
  className = "",
}: FileDropzoneProps) {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        onFilesSelected(files.slice(0, maxFiles));
      }
    },
    [onFilesSelected, maxFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) {
        onFilesSelected(files.slice(0, maxFiles));
      }
    },
    [onFilesSelected, maxFiles]
  );

  return (
    <Card 
      className={`border-2 border-dashed border-border hover:border-primary/50 transition-colors ${className} relative`}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      data-testid="file-dropzone"
    >
      <div className="p-8 text-center relative">
        <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">
            Drop your CSV file here, or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            Supported formats: {acceptedFileTypes}
          </p>
        </div>
        <input
          type="file"
          accept={acceptedFileTypes}
          multiple={maxFiles > 1}
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          data-testid="file-input"
        />
      </div>
    </Card>
  );
}
