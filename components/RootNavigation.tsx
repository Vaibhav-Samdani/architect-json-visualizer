import { useState } from "react";
import { Panel, useReactFlow } from "@xyflow/react";
import { Home, Wand2, Camera, Loader2 } from "lucide-react";
import { getLayoutedElements } from "@/lib/layoutUtils";
import { toPng } from "html-to-image";

export default function RootNavigation() {
  const { getNodes, getEdges, setCenter, setNodes, setEdges, fitView } = useReactFlow();
  const [isDownloading, setIsDownloading] = useState(false);

  const jumpToRoot = () => {
    const nodes = getNodes();
    const edges = getEdges();
    if (nodes.length === 0) return;

    const targetIds = new Set(edges.map((e) => e.target));
    const rootNode = nodes.find((n) => !targetIds.has(n.id)) || nodes[0];

    if (rootNode) {
      const nodeWidth = rootNode.measured?.width || 320;
      const nodeHeight = rootNode.measured?.height || 150;
      const centerX = rootNode.position.x + (nodeWidth / 2);
      const centerY = rootNode.position.y + (nodeHeight / 2);

      setCenter(centerX, centerY, { zoom: 1.2, duration: 800 });
    }
  };

  const applyAutoLayout = () => {
    const nodes = getNodes();
    const edges = getEdges();
    const { layoutedNodes, layoutedEdges } = getLayoutedElements(nodes, edges);
    
    setNodes([...layoutedNodes]);
    setEdges([...layoutedEdges]);
    
    setTimeout(() => {
      fitView({ duration: 800, padding: 0.2 });
    }, 50);
  };

  const downloadImage = () => {
    setIsDownloading(true);

    // The Double-Frame Yield:
    // This forces the browser to paint the "Capturing..." UI to the screen 
    // before the main thread gets locked up by the heavy image processing.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // Target the main wrapper so we can filter its children
        const flowElement = document.querySelector('.react-flow') as HTMLElement;
        
        if (!flowElement) {
          setIsDownloading(false);
          return;
        }

        toPng(flowElement, {
          backgroundColor: '#020617', 
          quality: 1,
          pixelRatio: 1.5, // Slightly lowered from 2 to save processing time while keeping text crisp
          fontEmbedCSS: '', // Bypass the strict CSS/CORS checks
          filter: (node) => {
            // FILTER OPTIMIZATION: 
            // Tell the library to completely ignore our UI overlays.
            // This cuts out hundreds of DOM elements from the cloning process.
            if (
              node?.classList?.contains('react-flow__minimap') ||
              node?.classList?.contains('react-flow__controls') ||
              node?.classList?.contains('react-flow__panel') ||
              node?.tagName === 'BUTTON'
            ) {
              return false;
            }
            return true;
          }
        }).then((dataUrl) => {
          const a = document.createElement('a');
          a.setAttribute('download', 'json-diagram.png');
          a.setAttribute('href', dataUrl);
          a.click();
        }).catch((err) => {
          console.error("Failed to export image", err);
          alert("Failed to capture image. Please try again.");
        }).finally(() => {
          setIsDownloading(false);
        });
      });
    });
  };

  return (
    <Panel 
      position="top-center" 
      className="bg-slate-900/80 backdrop-blur-md p-1.5 border border-slate-700/60 rounded-xl shadow-2xl z-50 mt-4 flex gap-2"
    >
      <button
        onClick={applyAutoLayout}
        disabled={isDownloading}
        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-sm font-semibold rounded-lg transition-all border border-slate-600"
      >
        <Wand2 size={16} className="text-amber-400" />
        Auto-Layout
      </button>

      <button
        onClick={downloadImage}
        disabled={isDownloading}
        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-sm font-semibold rounded-lg transition-all border border-slate-600 w-36 justify-center"
      >
        {isDownloading ? (
          <>
            <Loader2 size={16} className="text-green-400 animate-spin" />
            Capturing...
          </>
        ) : (
          <>
            <Camera size={16} className="text-green-400" />
            Screenshot
          </>
        )}
      </button>

      <div className="w-px bg-slate-700 mx-1 my-1"></div>

      <button
        onClick={jumpToRoot}
        disabled={isDownloading}
        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-all shadow-lg"
      >
        <Home size={16} />
        Back to Root
      </button>
    </Panel>
  );
}