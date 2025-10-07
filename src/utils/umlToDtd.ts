import { UMLDiagram, UMLClass, UMLRelation, Multiplicity } from '../types/uml'; //ignorar warning, es mejor tener los valores cargados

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

  // inicializar mapa de clases procesadas
  classes.forEach(cls => {
    const inDegree = relations.filter(r => r.targetId === cls.id).length;
    processedClasses.set(cls.id, {
      name: cls.name,
      inDegree,
      requiresId: false,
      processed: cls.isAbstract
    });
  });

  // ordenar clases por grado de entrada (dependencias primero)
  const sortedClasses = Array.from(processedClasses.entries())
    .sort(([, a], [, b]) => a.inDegree - b.inDegree);

  // recorrer clases y genera dtd
  for (const [classId, classInfo] of sortedClasses) {
    if (classInfo.processed) continue;

    const cls = classes.find(c => c.id === classId);
    if (!cls) continue;

    // hereda atributos del padre
    const parentRelation = relations.find(
      r => r.type === 'inheritance' && r.targetId === classId
    );
    const parentClass = parentRelation
      ? classes.find(c => c.id === parentRelation.sourceId)
      : null;

    const inheritedAttributes = parentClass
      ? parentClass.attributes.map(a => a.name)
      : [];

    let elementContent = [...inheritedAttributes, ...cls.attributes.map(attr => attr.name)].join(', ');

    // relaciona asociacion y herencia
    const relationsFromClass = relations.filter(r => r.sourceId === classId);

    for (const relation of relationsFromClass) {
      const targetClass = classes.find(c => c.id === relation.targetId);
      if (!targetClass) continue;

      if (relation.type === 'inheritance') {
        // manejo de herencia para las subclases como alternativas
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
        // asociaciones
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

    // reglas de id ej: clases con multiples referencias entrates
    const idAttr = classInfo.requiresId || classInfo.inDegree >= 2
      ? `\n<!ATTLIST ${cls.name} id ID #REQUIRED>`
      : '';

    // crea el elemento principal
    if (!definedElements.has(cls.name)) {
      dtdLines.push(`<!ELEMENT ${cls.name} (${elementContent || 'EMPTY'})>${idAttr}`);
      definedElements.add(cls.name);
    }

    // crea elementos para los atributos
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

// reglas de multiplicidad
function applyMultiplicityRule(
  targetName: string,
  multiplicity: Multiplicity,
  processedClasses: Map<string, ProcessedClass>,
  targetId: string // ignorar warning, target id es recursivo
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

// genera elementos de la coleccion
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

// genera apuntadores polimorficos
export function generatePointerElements(diagram: UMLDiagram): string {
  const lines: string[] = [];
  const definedPointers = new Set<string>();

  // genera apuntadores comunes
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

  // apuntadores polimorficos para cuando las clases son multiples
  const superclasses = diagram.relations
    .filter(r => r.type === 'inheritance')
    .map(r => r.sourceId);

  superclasses.forEach(sid => {
    const subs = diagram.relations
      .filter(r => r.type === 'inheritance' && r.sourceId === sid)
      .map(r => diagram.classes.find(c => c.id === r.targetId)?.name)
      .filter(Boolean) as string[];

    if (subs.length > 1) {
      const pointerName = `ap${subs.join('')}`;
      if (!definedPointers.has(pointerName)) {
        lines.push(`<!ELEMENT ${pointerName} EMPTY>`);
        lines.push(`<!ATTLIST ${pointerName} point IDREF #REQUIRED>`);
        definedPointers.add(pointerName);
      }
    }
  });

  return lines.join('\n');
}