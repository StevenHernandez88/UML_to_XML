export type Multiplicity = '1' | '0..1' | '1..*' | '0..*';

export interface UMLAttribute {
  id: string;
  name: string;
  type: string;
}

export interface UMLClass {
  id: string;
  name: string;
  attributes: UMLAttribute[];
  isAbstract: boolean;
  x: number;
  y: number;
}

export interface UMLRelation {
  id: string;
  sourceId: string;
  targetId: string;
  multiplicity: Multiplicity;
  type: 'association' | 'inheritance';
  sourceLabel?: string;
  targetLabel?: string;
}

export interface UMLDiagram {
  classes: UMLClass[];
  relations: UMLRelation[];
}
