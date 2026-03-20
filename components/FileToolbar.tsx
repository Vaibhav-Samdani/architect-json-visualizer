import { useRef } from "react";
import { Upload, Download } from "lucide-react";
import { downloadJson, readJsonFile } from "@/lib/fileUtils";

interface FileToolbarProps {
  jsonInput: string;
  onUploadSuccess: (content: string) => void;
  onUploadError: (error: string) => void;
}

export default function FileToolbar({ jsonInput, onUploadSuccess, onUploadError }: FileToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    readJsonFile(file, onUploadSuccess, onUploadError);
    
    // Reset the input so the user can upload the same file again if needed
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex border-b border-slate-800 bg-slate-900/50">
      <input 
        type="file" 
        accept=".json" 
        ref={fileInputRef} 
        onChange={handleUpload} 
        className="hidden" 
      />
      
      <button 
        onClick={() => fileInputRef.current?.click()}
        className="flex-1 flex items-center justify-center gap-2 py-3 text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition-colors border-r border-slate-800"
      >
        <Upload size={16} className="text-blue-400" />
        Import JSON
      </button>
      
      <button 
        onClick={() => downloadJson(jsonInput)}
        className="flex-1 flex items-center justify-center gap-2 py-3 text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
      >
        <Download size={16} className="text-green-400" />
        Export JSON
      </button>
    </div>
  );
}