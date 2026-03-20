import { useEffect, useState, useMemo } from "react";
import { useReactFlow } from "@xyflow/react";
import { Search, Text, Braces } from "lucide-react";

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  
  // Access the canvas data and camera controls
  const { getNodes, setCenter, setNodes } = useReactFlow();

  // 1. Keyboard Shortcut Listener (Cmd+K or Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // 2. Real-time Search Engine
  const results = useMemo(() => {
    if (!query.trim()) return [];
    
    const lowerQuery = query.toLowerCase();
    const nodes = getNodes();
    const matches: any[] = [];

    nodes.forEach((node) => {
      const { label, primitives } = node.data as any;

      // Check if the Node's main title matches
      if (label && label.toLowerCase().includes(lowerQuery)) {
        matches.push({ id: node.id, type: "Object", match: label, label: label });
      }

      // Check if any Key or Value inside the node matches
      if (primitives) {
        Object.entries(primitives).forEach(([key, val]) => {
          const strVal = String(val);
          if (key.toLowerCase().includes(lowerQuery) || strVal.toLowerCase().includes(lowerQuery)) {
            matches.push({
              id: node.id,
              type: "Value",
              match: `${key}: ${strVal}`,
              label: label, // Knowing which object it belongs to helps context
            });
          }
        });
      }
    });

    return matches.slice(0, 15); // Limit to top 15 results for performance
  }, [query, getNodes, isOpen]);

  // 3. Fly to the Node when clicked
  const handleSelect = (nodeId: string) => {
    const nodes = getNodes();
    const targetNode = nodes.find((n) => n.id === nodeId);

    if (targetNode) {
      // Unselect all nodes, then select the target one to trigger the Glow effect
      setNodes((nds) =>
        nds.map((n) => ({ ...n, selected: n.id === nodeId }))
      );

      // Calculate center and fly camera
      const nodeWidth = targetNode.measured?.width || 320;
      const nodeHeight = targetNode.measured?.height || 150;
      const centerX = targetNode.position.x + nodeWidth / 2;
      const centerY = targetNode.position.y + nodeHeight / 2;

      setCenter(centerX, centerY, { zoom: 1.5, duration: 800 });
    }

    setIsOpen(false);
    setQuery("");
  };

  if (!isOpen) return null;

  return (
    <div 
      className="absolute inset-0 z-[100] flex justify-center items-start pt-[15vh] bg-slate-950/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && setIsOpen(false)} // Close if clicking outside
    >
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 shadow-2xl rounded-xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        
        {/* Search Input */}
        <div className="flex items-center px-4 py-4 border-b border-slate-800">
          <Search size={20} className="text-blue-500 mr-3 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search keys, values, or objects..."
            className="flex-1 bg-transparent text-white placeholder-slate-500 outline-none text-lg font-sans"
          />
          <div className="text-xs text-slate-500 font-mono bg-slate-800 px-2 py-1 rounded">ESC to close</div>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {query.trim() !== "" && results.length === 0 && (
            <div className="p-8 text-center text-slate-500">No results found for "{query}"</div>
          )}

          {results.map((result, idx) => (
            <button
              key={`${result.id}-${idx}`}
              onClick={() => handleSelect(result.id)}
              className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-slate-800 focus:bg-slate-800 outline-none transition-colors text-left group"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                {result.type === "Object" ? (
                  <Braces size={16} className="text-purple-400 shrink-0" />
                ) : (
                  <Text size={16} className="text-amber-400 shrink-0" />
                )}
                
                <div className="truncate flex flex-col">
                  <span className="text-slate-200 font-medium truncate">{result.match}</span>
                  <span className="text-slate-500 text-xs mt-0.5">Found in {result.label}</span>
                </div>
              </div>
              <span className="text-slate-600 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                Jump to node ⏎
              </span>
            </button>
          ))}
          
          {query === "" && (
            <div className="p-8 text-center text-slate-500 text-sm">
              Start typing to search your JSON tree...
            </div>
          )}
        </div>

      </div>
    </div>
  );
}