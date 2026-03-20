"use client";

import { useState, KeyboardEvent } from "react";
import { Handle, Position, useReactFlow } from "@xyflow/react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  GripHorizontal, Copy, Check, Braces, Brackets, 
  Edit2, Navigation, Maximize2, Eye, EyeOff 
} from "lucide-react";
import { useInspector } from "@/lib/InspectorContext";

export function JsonNode({ id, data, selected }: { id: string; data: any; selected?: boolean }) {
  const { setNodes, setEdges, getEdges, getNodes, getNode, setCenter } = useReactFlow();
  const { openInspector } = useInspector();
  
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [isCollapsed, setIsCollapsed] = useState(false);

  // --- 1. CLIPBOARD LOGIC ---
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // --- 2. INLINE EDITING LOGIC ---
  const startEditing = (key: string, value: any) => {
    setEditingKey(key);
    setEditValue(String(value));
  };

  const saveEdit = (key: string) => {
    let parsedValue: string | number | boolean = editValue;
    if (editValue === "true") parsedValue = true;
    else if (editValue === "false") parsedValue = false;
    else if (!isNaN(Number(editValue)) && editValue.trim() !== "") parsedValue = Number(editValue);

    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === id) {
          return {
            ...node,
            data: {
              ...node.data,
              primitives: { ...node.data.primitives, [key]: parsedValue },
            },
          };
        }
        return node;
      })
    );
    setEditingKey(null);
  };

  // --- 3. NAVIGATION LOGIC (Fly to child) ---
  const jumpToChild = (childKey: string) => {
    const edges = getEdges();
    const edge = edges.find((e) => e.source === id && e.sourceHandle === childKey);

    if (edge && edge.target) {
      const targetNode = getNode(edge.target);
      if (targetNode) {
        const nodeWidth = targetNode.measured?.width || 320;
        const nodeHeight = targetNode.measured?.height || 150;
        const centerX = targetNode.position.x + nodeWidth / 2;
        const centerY = targetNode.position.y + nodeHeight / 2;
        setCenter(centerX, centerY, { zoom: 1.2, duration: 800 });
      }
    }
  };

  // --- 4. RECURSIVE COLLAPSE LOGIC ---
  const toggleCollapse = (e: React.MouseEvent) => {
    e.stopPropagation(); // Don't trigger node selection
    const allEdges = getEdges();
    
    const getDescendants = (nodeId: string): string[] => {
      const outEdges = allEdges.filter(e => e.source === nodeId);
      const childIds = outEdges.map(e => e.target);
      return childIds.reduce((acc, childId) => [...acc, childId, ...getDescendants(childId)], [] as string[]);
    };

    const descendants = getDescendants(id);
    const newState = !isCollapsed;

    setNodes((nds) => nds.map((node) => 
      descendants.includes(node.id) ? { ...node, hidden: newState } : node
    ));

    setEdges((eds) => eds.map((edge) => 
      descendants.includes(edge.target) || descendants.includes(edge.source) 
        ? { ...edge, hidden: newState } : edge
    ));

    setIsCollapsed(newState);
  };

  return (
    <Card 
      className={`w-80 shadow-2xl backdrop-blur-md text-slate-200 rounded-xl overflow-hidden transition-all duration-300 ${
        selected 
          ? "bg-slate-800 border-2 border-indigo-400 shadow-[0_0_30px_rgba(99,102,241,0.4)] scale-[1.02]" 
          : "bg-slate-900/95 border border-slate-700/60"
      }`}
    >
      <Handle type="target" position={Position.Left} className="w-3 h-3 bg-blue-500 border-2 border-slate-900" />
      
      <CardHeader className="bg-slate-800/50 p-3 border-b border-slate-700/60">
        <CardTitle className="text-sm font-mono flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-slate-300">
              <GripHorizontal size={16} />
            </div>
            <span className="text-blue-400 font-bold truncate max-w-[100px]">{data.label}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {data.childrenKeys.length > 0 && (
              <button 
                onClick={toggleCollapse}
                className={`p-1 rounded hover:bg-slate-700 transition-colors ${isCollapsed ? 'text-indigo-400' : 'text-slate-500'}`}
              >
                {isCollapsed ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            )}
            <Badge variant="outline" className="text-[10px] px-1.5 h-5 border-slate-600 bg-slate-800 flex items-center gap-1">
              {data.isArray ? <Brackets size={12} className="text-yellow-500"/> : <Braces size={12} className="text-purple-500"/>}
              {data.isArray ? "Arr" : "Obj"}
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className={`p-0 font-mono text-xs nodrag cursor-default transition-all duration-300 ${isCollapsed ? "opacity-20 pointer-events-none max-h-0" : "opacity-100 max-h-[1000px]"}`}>
        {/* Primitives */}
        {Object.entries(data.primitives).map(([key, value]) => {
          const isString = typeof value === "string";
          const isEditing = editingKey === key;
          
          return (
            <div key={key} className="group flex justify-between items-center p-3 border-b border-slate-800/50 hover:bg-slate-800/40 min-h-[40px]">
              <span className="text-slate-400 mr-4 shrink-0">{key}:</span>
              <div className="flex items-center gap-2 overflow-hidden flex-1 justify-end">
                {isEditing ? (
                  <input
                    autoFocus
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => saveEdit(key)}
                    onKeyDown={(e) => e.key === "Enter" && saveEdit(key)}
                    className="w-full bg-slate-950 border border-blue-500 text-white px-1.5 py-0.5 rounded outline-none text-right"
                  />
                ) : (
                  <>
                    <span 
                      onClick={() => startEditing(key, value)}
                      className={`truncate cursor-pointer hover:underline underline-offset-2 ${typeof value === 'number' ? 'text-green-400' : typeof value === 'boolean' ? 'text-purple-400' : 'text-amber-400'}`}
                    >
                      {isString ? `"${value}"` : String(value)}
                    </span>
                    <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
                      {isString && (
                        <button onClick={() => openInspector(id, key, String(value))} className="text-slate-500 hover:text-indigo-400"><Maximize2 size={12} /></button>
                      )}
                      <button onClick={() => startEditing(key, value)} className="text-slate-500 hover:text-blue-400"><Edit2 size={12} /></button>
                      <button onClick={() => handleCopy(String(value), key)} className="text-slate-500 hover:text-white">
                        {copiedKey === key ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {/* References */}
        {data.childrenKeys.map((key: string) => (
          <div 
            key={key} 
            onClick={() => jumpToChild(key)}
            className="relative p-3 border-b border-slate-800/50 bg-slate-950/40 flex justify-between items-center group cursor-pointer hover:bg-slate-800/80 transition-colors"
          >
            <div className="flex items-center gap-2">
              <span className="text-slate-300 font-semibold">{key}</span>
              <Navigation size={12} className="text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity -rotate-45" />
            </div>
            <span className="text-slate-500 text-[10px] bg-slate-800 px-2 py-0.5 rounded-full group-hover:bg-blue-900/50 group-hover:text-blue-300">Ref</span>
            <Handle type="source" position={Position.Right} id={key} className="w-3 h-3 bg-indigo-500 border-2 border-slate-900 -right-[7px] group-hover:scale-150 transition-transform" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}