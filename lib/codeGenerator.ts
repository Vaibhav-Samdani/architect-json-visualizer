export function generateTypeScript(jsonObj: any, rootName = "Root"): string {
  // Safety check for non-objects
  if (jsonObj === null) return "type Root = null;";
  if (Array.isArray(jsonObj)) {
      const itemType = jsonObj.length > 0 ? typeof jsonObj[0] : "any";
      return `type ${rootName} = ${itemType}[];`;
  }
  if (typeof jsonObj !== "object") return `type ${rootName} = ${typeof jsonObj};`;

  let interfaces: string[] = [];
  const seenInterfaces = new Set<string>();

  function processObject(obj: any, name: string): string {
    if (obj === null) return "null";
    if (typeof obj !== "object") return typeof obj;
    if (Array.isArray(obj)) {
      const type = obj.length > 0 ? processObject(obj[0], `${name}Item`) : "any";
      return `${type}[]`;
    }

    // Clean name to be a valid TS Identifier
    const interfaceName = name.charAt(0).toUpperCase() + name.slice(1).replace(/[^a-zA-Z0-0]/g, "");
    
    if (seenInterfaces.has(interfaceName)) return interfaceName;
    seenInterfaces.add(interfaceName);

    let res = `export interface ${interfaceName} {\n`;
    for (const key in obj) {
      const value = obj[key];
      // Format key: add quotes if it contains special characters
      const formattedKey = /^[a-zA-Z_$][a-zA-Z0-0_$]*$/.test(key) ? key : `"${key}"`;
      res += `  ${formattedKey}: ${processObject(value, key)};\n`;
    }
    res += "}";
    
    interfaces.push(res);
    return interfaceName;
  }

  processObject(jsonObj, rootName);
  
  // Return all gathered interfaces joined by newlines
  return interfaces.reverse().join("\n\n");
}