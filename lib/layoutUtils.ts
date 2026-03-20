import dagre from 'dagre';
import { Node, Edge } from '@xyflow/react';

const nodeWidth = 320; // Matches the 'w-80' Tailwind class in JsonNode.tsx

/**
 * Positions nodes in a tree/flow structure using the Dagre engine.
 * @param nodes - Current array of React Flow nodes
 * @param edges - Current array of React Flow edges
 * @param direction - 'LR' (Left to Right) or 'TB' (Top to Bottom)
 */
export const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = 'LR') => {
  const dagreGraph = new dagre.graphlib.Graph();
  
  // Set default settings for the graph math
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  
  // rankdir: Direction of the layout
  // ranksep: Distance between levels of the tree
  // nodesep: Distance between nodes on the same level
  dagreGraph.setGraph({ 
    rankdir: direction, 
    ranksep: 120, 
    nodesep: 80,
    marginx: 50,
    marginy: 50
  });

  nodes.forEach((node) => {
    // 1. Skip hidden nodes (collapsed branches) so they don't take up space
    if (node.hidden) return;

    // 2. Dynamic Height Calculation:
    // Because JSON objects vary, we estimate height to prevent overlapping.
    // Base Header (~60px) + (Rows * RowHeight (~42px)) + Padding (~20px)
    const primitiveCount = Object.keys(node.data.primitives || {}).length;
    const childCount = (node.data.childrenKeys || []).length;
    const estimatedHeight = 80 + ((primitiveCount + childCount) * 42);

    dagreGraph.setNode(node.id, { width: nodeWidth, height: estimatedHeight });
  });

  edges.forEach((edge) => {
    // 3. Only calculate edges for visible nodes
    if (edge.hidden) return;
    dagreGraph.setEdge(edge.source, edge.target);
  });

  // 4. Run the actual Dagre layout algorithm
  dagre.layout(dagreGraph);

  // 5. Map the calculated positions back to the React Flow nodes
  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    
    // If the node was hidden, we keep its old position or hide it at 0,0
    if (node.hidden || !nodeWithPosition) return node;

    return {
      ...node,
      position: {
        // Dagre centers nodes; we shift them to top-left for React Flow
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeWithPosition.height / 2,
      },
    };
  });

  return { layoutedNodes, layoutedEdges: edges };
};