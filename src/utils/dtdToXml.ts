export function generateXMLFromDTD(dtd: string, rootElement: string = 'Root'): string {
  const lines: string[] = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push(`<${rootElement}>`);

  const elementPattern = /<!ELEMENT\s+(\w+)\s+\(([^)]+)\)>/g;
  const elements = new Map<string, string>();

  let match;
  while ((match = elementPattern.exec(dtd)) !== null) {
    const [, elementName, content] = match;
    elements.set(elementName, content);
  }

  elements.forEach((content, elementName) => {
    if (elementName !== rootElement) {
      lines.push(generateElementInstance(elementName, content, elements, 2));
    }
  });

  lines.push(`</${rootElement}>`);
  return lines.join('\n');
}

function generateElementInstance(
  elementName: string,
  content: string,
  allElements: Map<string, string>,
  indent: number
): string {
  const indentStr = ' '.repeat(indent);
  const lines: string[] = [];

  // generar atributos id o idref
  const idAttr =
    elementName.startsWith('ap')
      ? ` point="ref-${elementName}-${Math.floor(Math.random() * 1000)}"`
      : ` id="${elementName}-${Math.floor(Math.random() * 1000)}"`;

  // caso empty
  if (content === 'EMPTY') {
    lines.push(`${indentStr}<${elementName}${idAttr}/>`);
    return lines.join('\n');
  }

  // caso de texto pcdata
  if (content === '#PCDATA') {
    lines.push(`${indentStr}<${elementName}${idAttr}>Sample Data</${elementName}>`);
    return lines.join('\n');
  }

  // caso cuando el elemento es compuesto
  lines.push(`${indentStr}<${elementName}${idAttr}>`);

  const childElements = parseContentModel(content);
  childElements.forEach(child => {
    const childContent = allElements.get(child.name);
    if (childContent) {
      if (child.isOptional && Math.random() > 0.5) {
        return;
      }

      const count = child.isMultiple ? 2 : 1;
      for (let i = 0; i < count; i++) {
        lines.push(generateElementInstance(child.name, childContent, allElements, indent + 2));
      }
    }
  });

  lines.push(`${indentStr}</${elementName}>`);
  return lines.join('\n');
}

function parseContentModel(
  content: string
): Array<{ name: string; isOptional: boolean; isMultiple: boolean }> {
  const elements: Array<{ name: string; isOptional: boolean; isMultiple: boolean }> = [];

  const parts = content.split(/[,|]/).map(p => p.trim());

  parts.forEach(part => {
    const isOptional = part.includes('?');
    const isMultiple = part.includes('+') || part.includes('*');
    const name = part.replace(/[?+*()]/g, '').trim();

    if (name && !name.includes('#PCDATA')) {
      elements.push({ name, isOptional, isMultiple });
    }
  });

  return elements;
}
