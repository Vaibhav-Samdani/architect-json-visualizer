import { createContext, useContext } from 'react';

type InspectorContextType = {
  openInspector: (nodeId: string, key: string, initialValue: string) => void;
};

export const InspectorContext = createContext<InspectorContextType | null>(null);

export const useInspector = () => {
  const context = useContext(InspectorContext);
  if (!context) throw new Error("useInspector must be used within an InspectorProvider");
  return context;
};