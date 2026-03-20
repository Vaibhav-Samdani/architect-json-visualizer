"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  MiniMap,
  useReactFlow,
  ReactFlowProvider
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { JsonNode } from "@/components/JsonNode";
import { parseJsonToFlow, parseFlowToJson } from "@/lib/jsonParser";
import { getLayoutedElements } from "@/lib/layoutUtils"; 
import { generateTypeScript } from "@/lib/codeGenerator"; 
import Editor from "@monaco-editor/react";
import RootNavigation from "@/components/RootNavigation";
import FileToolbar from "@/components/FileToolbar";
import { InspectorContext } from "@/lib/InspectorContext";
import { X, CheckCircle2, Upload, Copy } from "lucide-react";
import CommandPalette from "@/components/CommandPalette";

const initialSample = {
  project: "Advanced JSON Visualizer",
  isLive: true,
  features: ["Drag & Drop", "Code Gen", "Auto-Layout"],
  settings: { theme: "dark", version: 3.0 },
};

function VisualizerInner() {
  const { fitView } = useReactFlow();
  const [jsonInput, setJsonInput] = useState(JSON.stringify(initialSample, null, 2));
  const [error, setError] = useState("");
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  
  // --- UI States ---
  const [activeTab, setActiveTab] = useState<"JSON" | "TS">("JSON");
  const [sidebarWidth, setSidebarWidth] = useState(450);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [inspectorData, setInspectorData] = useState<{ nodeId: string; key: string; value: string } | null>(null);

  const isTyping = useRef(false);
  const isResizing = useRef(false);

  const nodeTypes = useMemo(() => ({ jsonNode: JsonNode }), []);

  // --- Resizable Sidebar Logic ---
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return;
      const newWidth = Math.min(Math.max(e.clientX, 250), 800);
      setSidebarWidth(newWidth);
    };
    const onMouseUp = () => { isResizing.current = false; };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  // --- Drag & Drop Logic ---
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.type === "application/json" || file.name.endsWith(".json"))) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setJsonInput(content);
        isTyping.current = true;
        setTimeout(() => fitView({ duration: 800, padding: 0.2 }), 1000);
      };
      reader.readAsText(file);
    }
  };

  // --- Data Sync Logic ---
  const tsCode = useMemo(() => {
    try { return generateTypeScript(JSON.parse(jsonInput)); } 
    catch { return "// Invalid JSON structure"; }
  }, [jsonInput]);

  useEffect(() => {
    const { nodes: initialNodes, edges: initialEdges } = parseJsonToFlow(JSON.parse(jsonInput));
    const { layoutedNodes, layoutedEdges } = getLayoutedElements(initialNodes, initialEdges);
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, []);

  useEffect(() => {
    if (!isTyping.current) return;
    const debounceTimer = setTimeout(() => {
      try {
        const parsed = JSON.parse(jsonInput);
        const { nodes: n, edges: e } = parseJsonToFlow(parsed);
        const { layoutedNodes, layoutedEdges } = getLayoutedElements(n, e);
        setNodes(layoutedNodes);
        setEdges(layoutedEdges);
        setError("");
        isTyping.current = false;
      } catch (err) { setError("Invalid JSON syntax"); }
    }, 800);
    return () => clearTimeout(debounceTimer);
  }, [jsonInput, setNodes, setEdges]);

  const saveInspectorValue = () => {
    if (!inspectorData) return;
    setNodes((nds) => nds.map((node) => node.id === inspectorData.nodeId ? {
      ...node, data: { ...node.data, primitives: { ...node.data.primitives, [inspectorData.key]: inspectorData.value } }
    } : node));
    setInspectorData(null);
  };

  return (
    <InspectorContext.Provider value={{ openInspector: (nodeId, key, value) => setInspectorData({ nodeId, key, value }) }}>
      <main 
        onDragOver={(e) => { e.preventDefault(); setIsDraggingFile(true); }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDrop}
        className="h-screen w-full bg-slate-950 flex font-sans overflow-hidden relative"
      >
        {/* Drag & Drop Overlay */}
        {isDraggingFile && (
          <div className="absolute inset-0 z-[200] bg-indigo-600/10 backdrop-blur-md border-4 border-dashed border-indigo-500 m-6 rounded-3xl flex flex-col items-center justify-center pointer-events-none animate-in fade-in zoom-in-95">
            <div className="bg-slate-900 p-8 rounded-full shadow-2xl mb-4"><Upload size={48} className="text-indigo-400 animate-bounce" /></div>
            <h2 className="text-3xl font-bold text-white">Drop JSON Here</h2>
          </div>
        )}

        {/* SIDEBAR */}
        <div style={{ width: `${sidebarWidth}px` }} className="h-full bg-slate-900 border-r border-slate-800 flex flex-col z-10 shadow-2xl shrink-0">
          <div className="p-6 border-b border-slate-800">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></span>
              Live Architect <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">⌘ + K</span>
            </h1>
          </div>

          <FileToolbar jsonInput={jsonInput} onUploadSuccess={(c) => { setJsonInput(c); isTyping.current = true; }} onUploadError={setError} />

          <div className="flex border-b border-slate-800 bg-slate-950">
            {["JSON", "TS"].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab as any)} className={`flex-1 py-3 text-sm font-semibold transition-colors ${activeTab === tab ? "text-indigo-400 border-b-2 border-indigo-500 bg-slate-900/50" : "text-slate-500 hover:text-slate-300"}`}>{tab}</button>
            ))}
          </div>

          <div className="flex-1 relative overflow-hidden">
            <div className={`h-full ${activeTab === "JSON" ? "block" : "hidden"}`}>
              <Editor height="100%" defaultLanguage="json" theme="vs-dark" value={jsonInput} onChange={(v) => { setJsonInput(v || ""); isTyping.current = true; }} options={{ minimap: { enabled: false }, wordWrap: "on", fontSize: 12, automaticLayout: true }} />
            </div>
            <div className={`h-full ${activeTab === "TS" ? "block" : "hidden"}`}>
              <button onClick={() => navigator.clipboard.writeText(tsCode)} className="absolute top-4 right-8 z-50 p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-md border border-slate-700 text-xs flex items-center gap-2"><Copy size={12}/> Copy</button>
              <Editor height="100%" defaultLanguage="typescript" theme="vs-dark" value={tsCode} options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, automaticLayout: true }} />
            </div>
            {error && activeTab === "JSON" && <div className="absolute bottom-6 left-6 right-6 text-red-400 text-xs bg-red-950/90 border border-red-900/50 p-3 rounded-md z-50">⚠️ {error}</div>}
          </div>
        </div>

        {/* RESIZER */}
        <div onMouseDown={() => { isResizing.current = true; }} className="w-1.5 h-full cursor-col-resize bg-slate-950 hover:bg-indigo-500/50 transition-colors z-20 flex items-center justify-center group"><div className="w-[2px] h-8 bg-slate-800 group-hover:bg-indigo-400 rounded-full" /></div>

        {/* CANVAS */}
        <div className="flex-1 h-full relative overflow-hidden flex" onClick={() => { isTyping.current = false; }}>
          <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} nodeTypes={nodeTypes} fitView minZoom={0.05} maxZoom={4} panOnScroll selectionOnDrag className="bg-slate-950">
            <CommandPalette />
            <RootNavigation />
            <Background color="#1e293b" gap={16} size={1} />
            <Controls className="bg-slate-800 border-slate-700 fill-white flex flex-col shadow-xl" />
            <MiniMap nodeColor={(n) => n.selected ? '#818cf8' : '#3b82f6'} maskColor="rgba(2, 6, 23, 0.8)" className="bg-slate-900 border border-slate-800 rounded-lg" zoomable pannable />
          </ReactFlow>

          {/* INSPECTOR PANEL */}
          {inspectorData && <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm z-40" onClick={() => setInspectorData(null)} />}
          <div className={`absolute top-0 right-0 h-full w-[450px] bg-slate-900 border-l border-slate-700 shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ${inspectorData ? "translate-x-0" : "translate-x-full"}`}>
            {inspectorData && (
              <>
                <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                  <h2 className="text-white font-semibold text-sm">Inspector: <span className="text-amber-400">{inspectorData.key}</span></h2>
                  <button onClick={() => setInspectorData(null)} className="text-slate-400 hover:text-white bg-slate-800 p-1 rounded"><X size={16} /></button>
                </div>
                <div className="flex-1 p-4"><textarea value={inspectorData.value} onChange={(e) => setInspectorData({ ...inspectorData, value: e.target.value })} className="w-full h-full bg-slate-950 text-amber-400 font-mono text-sm p-4 rounded-lg border border-slate-700 outline-none resize-none" /></div>
                <div className="p-4 border-t border-slate-800 flex justify-end gap-3">
                  <button onClick={() => setInspectorData(null)} className="px-4 py-2 text-sm text-slate-300">Cancel</button>
                  <button onClick={saveInspectorValue} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg"><CheckCircle2 size={16} /> Save</button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </InspectorContext.Provider>
  );
}

export default function Home() {
  return (
    <ReactFlowProvider>
      <VisualizerInner />
    </ReactFlowProvider>
  );
}