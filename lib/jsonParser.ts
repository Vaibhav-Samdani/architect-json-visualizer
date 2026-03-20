import { Node, Edge } from '@xyflow/react';

export function parseJsonToFlow(json: any) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  let yOffset = 0; // Simple layout variable

  function traverse(data: any, parentId: string | null = null, sourceKey: string = 'root', depth: number = 0) {
    const id = `node-${Math.random().toString(36).substr(2, 9)}`;
    const isArray = Array.isArray(data);

    const primitives: Record<string, any> = {};
    const childrenKeys: string[] = [];

    // Separate primitive values (strings, numbers) from nested objects
    if (typeof data === 'object' && data !== null) {
      Object.entries(data).forEach(([key, value]) => {
        if (typeof value === 'object' && value !== null) {
          childrenKeys.push(key);
          // Recursively process nested objects/arrays
          traverse(value, id, key, depth + 1);
        } else {
          primitives[key] = value;
        }
      });
    }

    // Create the Node
    nodes.push({
      id,
      position: { x: depth * 400, y: yOffset * 200 }, // Staggered layout
      data: { label: sourceKey, isArray, primitives, childrenKeys },
      type: 'jsonNode',
    });

    yOffset++;

    // Create the Edge connecting to the parent
    if (parentId) {
      edges.push({
        id: `e-${parentId}-${id}`,
        source: parentId,
        target: id,
        sourceHandle: sourceKey, // Connects exactly from the specific row
        animated: true,
        style: { stroke: '#64748b', strokeWidth: 2 },
      });
    }
  }

  traverse(json);
  return { nodes, edges };
}

export function parseFlowToJson(nodes: Node[], edges: Edge[]) {
  if (nodes.length === 0) return {};

  // 1. Find the Root Node (A node that has no incoming edges)
  const targetIds = new Set(edges.map((e) => e.target));
  const rootNode = nodes.find((n) => !targetIds.has(n.id)) || nodes[0];

  if (!rootNode) return {};

  // 2. Recursively build the JSON
  function buildNode(nodeId: string): any {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return null;

    const { isArray, primitives } = node.data as any;
    const result: any = isArray ? [] : {};

    // Add all primitive values (strings, numbers, booleans)
    if (primitives) {
      Object.entries(primitives).forEach(([key, value]) => {
        result[key] = value;
      });
    }

    // Find all outgoing edges to get child objects/arrays
    const childEdges = edges.filter((e) => e.source === nodeId);
    childEdges.forEach((edge) => {
      const childKey = edge.sourceHandle; // The key where the arrow originated
      if (childKey !== null && childKey !== undefined) {
        result[childKey] = buildNode(edge.target);
      }
    });

    // If it's an array, ensure it behaves like a clean JS array
    if (isArray) {
      const cleanArray: any[] = [];
      Object.keys(result).forEach((key) => {
        cleanArray[Number(key)] = result[key];
      });
      return cleanArray;
    }

    return result;
  }

  return buildNode(rootNode.id);
}