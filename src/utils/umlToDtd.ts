import { UMLDiagram, UMLClass, UMLRelation, Multiplicity } from '../types/uml';

interface ProcessedClass {
  name: string;
  inDegree: number;
  requiresId: boolean;
  processed: boolean;
}

export function transformUMLToDTD(diagram: UMLDiagram): string {
  const { classes, relations } = diagram;
  const dtdLines: string[] = [];
  const processedClasses = new Map<string, ProcessedClass>();
  const definedElements = new Set<string>();

  classes.forEach(cls => {
    const inDegree = relations.filter(r => r.targetId === cls.id).length;
    processedClasses.set(cls.id, {
      name: cls.name,
      inDegree,
      requiresId: false,
      processed: cls.isAbstract
    });
  });

  const sortedClasses = Array.from(processedClasses.entries())
    .sort(([, a], [, b]) => a.inDegree - b.inDegree);

  for (const [classId, classInfo] of sortedClasses) {
    if (classInfo.processed) continue;

    const cls = classes.find(c => c.id === classId);
    if (!cls) continue;

    const relationsFromClass = relations.filter(r => r.sourceId === classId);

    let elementContent = cls.attributes.map(attr => attr.name).join(', ');

    for (const relation of relationsFromClass) {
      const targetClass = classes.find(c => c.id === relation.targetId);
      if (!targetClass) continue;

      if (relation.type === 'inheritance') {
        const subclasses = relations
          .filter(r => r.type === 'inheritance' && r.sourceId === classId)
          .map(r => classes.find(c => c.id === r.targetId))
          .filter(c => c && !c.isAbstract)
          .map(c => c!.name);

        if (subclasses.length > 0) {
          const alternatives = subclasses.join(' | ');
          elementContent += elementContent ? `, (${alternatives})` : `(${alternatives})`;
        }
      } else {
        const element = applyMultiplicityRule(
          targetClass.name,
          relation.multiplicity,
          processedClasses,
          relation.targetId
        );
        if (elementContent) {
          elementContent += `, ${element}`;
        } else {
          elementContent = element;
        }
      }
    }

    const idAttr = classInfo.requiresId || classInfo.inDegree >= 2
      ? `\n<!ATTLIST ${cls.name} id ID #REQUIRED>`
      : '';

    if (!definedElements.has(cls.name)) {
      dtdLines.push(`<!ELEMENT ${cls.name} (${elementContent || 'EMPTY'})>${idAttr}`);
      definedElements.add(cls.name);
    }

    cls.attributes.forEach(attr => {
      if (!definedElements.has(attr.name)) {
        dtdLines.push(`<!ELEMENT ${attr.name} (#PCDATA)>`);
        definedElements.add(attr.name);
      }
    });

    classInfo.processed = true;
  }

  return dtdLines.join('\n');
}

function applyMultiplicityRule(
  targetName: string,
  multiplicity: Multiplicity,
  processedClasses: Map<string, ProcessedClass>,
  targetId: string
): string {
  const targetInfo = Array.from(processedClasses.values()).find(
    pc => pc.name === targetName
  );

  switch (multiplicity) {
    case '1':
      if (targetInfo && targetInfo.inDegree > 1) {
        return `ap${targetName}`;
      }
      return targetName;

    case '0..1':
      if (targetInfo && targetInfo.inDegree > 1) {
        return `ap${targetName}?`;
      }
      return `${targetName}?`;

    case '1..*':
      return `Col${targetName}`;

    case '0..*':
      return `Col${targetName}?`;

    default:
      return targetName;
  }
}

export function generateCollectionElements(diagram: UMLDiagram): string {
  const lines: string[] = [];
  const definedCollections = new Set<string>();

  diagram.relations.forEach(relation => {
    if (relation.multiplicity === '1..*' || relation.multiplicity === '0..*') {
      const targetClass = diagram.classes.find(c => c.id === relation.targetId);
      if (!targetClass) return;

      const colName = `Col${targetClass.name}`;
      if (!definedCollections.has(colName)) {
        const operator = relation.multiplicity === '1..*' ? '+' : '*';
        lines.push(`<!ELEMENT ${colName} (${targetClass.name}${operator})>`);
        definedCollections.add(colName);
      }
    }
  });

  return lines.join('\n');
}

export function generatePointerElements(diagram: UMLDiagram): string {
  const lines: string[] = [];
  const definedPointers = new Set<string>();

  diagram.classes.forEach(cls => {
    const incomingRelations = diagram.relations.filter(r => r.targetId === cls.id);

    if (incomingRelations.length > 1) {
      const pointerName = `ap${cls.name}`;
      if (!definedPointers.has(pointerName)) {
        lines.push(`<!ELEMENT ${pointerName} EMPTY>`);
        lines.push(`<!ATTLIST ${pointerName} point IDREF #REQUIRED>`);
        definedPointers.add(pointerName);
      }
    }
  });

  return lines.join('\n');
}
