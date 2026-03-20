export const downloadJson = (jsonString: string, filename: string = "edited_data.json") => {
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const readJsonFile = (
  file: File,
  onSuccess: (content: string) => void,
  onError: (error: string) => void
) => {
  const reader = new FileReader();
  
  reader.onload = (event) => {
    const content = event.target?.result as string;
    if (content) {
      try {
        // Validate it's actually JSON before parsing to the canvas
        JSON.parse(content);
        onSuccess(content);
      } catch (err) {
        onError("Invalid JSON file uploaded.");
      }
    }
  };
  
  reader.onerror = () => onError("Failed to read the file.");
  reader.readAsText(file);
};