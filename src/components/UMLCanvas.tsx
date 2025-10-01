import { useState, useRef } from 'react';
import { UMLClass, UMLRelation, UMLDiagram, Multiplicity } from '../types/uml';
import { Plus, Trash2, Link, X, GitBranch } from 'lucide-react';
import ClassNode from './ClassNode';
import RelationLine from './RelationLine';

interface UMLCanvasProps {
  diagram: UMLDiagram;
  onDiagramChange: (diagram: UMLDiagram) => void;
}

export default function UMLCanvas({ diagram, onDiagramChange }: UMLCanvasProps) {
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [relationMode, setRelationMode] = useState(false);
  const [relationSource, setRelationSource] = useState<string | null>(null);
  const [showRelationModal, setShowRelationModal] = useState(false);
  const [showRelationsPanel, setShowRelationsPanel] = useState(false);
  const [pendingRelation, setPendingRelation] = useState<{
    sourceId: string;
    targetId: string;
  } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const addClass = () => {
    const newClass: UMLClass = {
      id: `class-${Date.now()}`,
      name: `Class${diagram.classes.length + 1}`,
      attributes: [],
      isAbstract: false,
      x: 100 + (diagram.classes.length * 30),
      y: 100 + (diagram.classes.length * 30)
    };

    onDiagramChange({
      ...diagram,
      classes: [...diagram.classes, newClass]
    });
    setSelectedClassId(newClass.id);
  };

  const updateClass = (id: string, updates: Partial<UMLClass>) => {
    onDiagramChange({
      ...diagram,
      classes: diagram.classes.map(c => c.id === id ? { ...c, ...updates } : c)
    });
  };

  const deleteClass = (id: string) => {
    onDiagramChange({
      classes: diagram.classes.filter(c => c.id !== id),
      relations: diagram.relations.filter(r => r.sourceId !== id && r.targetId !== id)
    });
    setSelectedClassId(null);
  };

  const handleClassClick = (classId: string, e: React.MouseEvent) => {
    if (relationMode) {
      if (!relationSource) {
        setRelationSource(classId);
      } else if (relationSource !== classId) {
        setPendingRelation({
          sourceId: relationSource,
          targetId: classId
        });
        setShowRelationModal(true);
      }
    } else {
      setSelectedClassId(classId);
    }
  };

  const createRelation = (type: 'association' | 'inheritance', multiplicity: Multiplicity) => {
    if (!pendingRelation) return;

    const newRelation: UMLRelation = {
      id: `rel-${Date.now()}`,
      sourceId: pendingRelation.sourceId,
      targetId: pendingRelation.targetId,
      multiplicity,
      type
    };

    onDiagramChange({
      ...diagram,
      relations: [...diagram.relations, newRelation]
    });

    setShowRelationModal(false);
    setPendingRelation(null);
    setRelationSource(null);
    setRelationMode(false);
  };

  const cancelRelation = () => {
    setShowRelationModal(false);
    setPendingRelation(null);
    setRelationSource(null);
    setRelationMode(false);
  };

  const deleteRelation = (id: string) => {
    onDiagramChange({
      ...diagram,
      relations: diagram.relations.filter(r => r.id !== id)
    });
  };

  const updateRelation = (id: string, updates: Partial<UMLRelation>) => {
    onDiagramChange({
      ...diagram,
      relations: diagram.relations.map(r => r.id === id ? { ...r, ...updates } : r)
    });
  };

  const selectedClass = diagram.classes.find(c => c.id === selectedClassId);
  const sourceClass = pendingRelation && diagram.classes.find(c => c.id === pendingRelation.sourceId);
  const targetClass = pendingRelation && diagram.classes.find(c => c.id === pendingRelation.targetId);

  const calculateCanvasBounds = () => {
    if (diagram.classes.length === 0) {
      return { width: 2000, height: 2000 };
    }

    let maxX = 0;
    let maxY = 0;

    diagram.classes.forEach(cls => {
      maxX = Math.max(maxX, cls.x + 200);
      maxY = Math.max(maxY, cls.y + 150);
    });

    return {
      width: Math.max(2000, maxX + 500),
      height: Math.max(2000, maxY + 500)
    };
  };

  const canvasBounds = calculateCanvasBounds();

  return (
    <div className="flex h-full">
      <div className="flex-1 relative bg-white border-r overflow-auto" ref={canvasRef}>
        <div className="absolute top-4 left-4 flex gap-2 z-10">
          <button
            onClick={addClass}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
          >
            <Plus size={20} />
            Añadir Clase
          </button>
          <button
            onClick={() => {
              setRelationMode(!relationMode);
              setRelationSource(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors shadow-md ${
              relationMode
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {relationMode ? <X size={20} /> : <Link size={20} />}
            {relationMode ? 'Cancelar Relación' : 'Añadir Relación'}
          </button>
          <button
            onClick={() => {
              setShowRelationsPanel(!showRelationsPanel);
              setSelectedClassId(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors shadow-md ${
              showRelationsPanel
                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <GitBranch size={20} />
            Relaciones ({diagram.relations.length})
          </button>
        </div>

        {relationMode && !relationSource && (
          <div className="absolute top-20 left-4 bg-blue-100 border-2 border-blue-400 px-4 py-3 rounded-lg shadow-lg max-w-md">
            <p className="font-semibold text-blue-900">Paso 1: Selecciona la clase origen</p>
            <p className="text-sm text-blue-700 mt-1">Haz clic en la clase desde donde partirá la relación</p>
          </div>
        )}

        {relationMode && relationSource && (
          <div className="absolute top-20 left-4 bg-green-100 border-2 border-green-400 px-4 py-3 rounded-lg shadow-lg max-w-md">
            <p className="font-semibold text-green-900">Paso 2: Selecciona la clase destino</p>
            <p className="text-sm text-green-700 mt-1">
              Clase origen: <span className="font-bold">{diagram.classes.find(c => c.id === relationSource)?.name}</span>
            </p>
            <p className="text-sm text-green-700">Ahora haz clic en la clase destino</p>
          </div>
        )}

        <div
          className="relative bg-grid-pattern"
          style={{
            width: `${canvasBounds.width}px`,
            height: `${canvasBounds.height}px`,
            minWidth: '100%',
            minHeight: '100%'
          }}
        >
          <svg
            className="absolute top-0 left-0 pointer-events-none"
            style={{
              width: `${canvasBounds.width}px`,
              height: `${canvasBounds.height}px`,
              zIndex: 1
            }}
          >
            {diagram.relations.map(relation => {
              const source = diagram.classes.find(c => c.id === relation.sourceId);
              const target = diagram.classes.find(c => c.id === relation.targetId);
              if (!source || !target) return null;

              return (
                <RelationLine
                  key={relation.id}
                  relation={relation}
                  source={source}
                  target={target}
                />
              );
            })}
          </svg>

          {diagram.classes.map(cls => (
            <ClassNode
              key={cls.id}
              umlClass={cls}
              isSelected={cls.id === selectedClassId}
              isRelationSource={cls.id === relationSource}
              onClick={(e) => handleClassClick(cls.id, e)}
              onPositionChange={(x, y) => updateClass(cls.id, { x, y })}
            />
          ))}

          {diagram.classes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center text-gray-400">
              <div className="text-center">
                <p className="text-xl font-semibold mb-2">Canvas vacío</p>
                <p className="text-sm">Haz clic en "Añadir Clase" para comenzar</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-80 bg-gray-50 p-4 overflow-y-auto">
        <h2 className="text-lg font-bold mb-4">
          {showRelationsPanel ? 'Gestión de Relaciones' : 'Propiedades'}
        </h2>

        {showRelationsPanel ? (
          <div className="space-y-4">
            {diagram.relations.length === 0 ? (
              <div className="text-center py-8">
                <GitBranch size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">No hay relaciones</p>
                <p className="text-sm text-gray-400 mt-2">Usa el botón "Añadir Relación" para crear conexiones entre clases</p>
              </div>
            ) : (
              diagram.relations.map(rel => {
                const source = diagram.classes.find(c => c.id === rel.sourceId);
                const target = diagram.classes.find(c => c.id === rel.targetId);

                return (
                  <div key={rel.id} className="p-4 bg-white border-2 border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="font-semibold text-gray-800 mb-1">
                          {source?.name}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <div className="w-8 border-t-2 border-gray-400"></div>
                          <span>→</span>
                        </div>
                        <div className="font-semibold text-gray-800 mt-1">
                          {target?.name}
                        </div>
                      </div>
                      <button
                        onClick={() => deleteRelation(rel.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded transition-colors"
                        title="Eliminar relación"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tipo de Relación</label>
                        <select
                          value={rel.type}
                          onChange={(e) => updateRelation(rel.id, { type: e.target.value as any })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="association">Asociación</option>
                          <option value="inheritance">Herencia</option>
                        </select>
                      </div>

                      {rel.type === 'association' && (
                        <div>
                          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Multiplicidad</label>
                          <select
                            value={rel.multiplicity}
                            onChange={(e) => updateRelation(rel.id, { multiplicity: e.target.value as Multiplicity })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          >
                            <option value="1">1 (uno a uno)</option>
                            <option value="0..1">0..1 (cero o uno)</option>
                            <option value="1..*">1..* (uno a muchos)</option>
                            <option value="0..*">0..* (cero a muchos)</option>
                          </select>
                        </div>
                      )}

                      {rel.type === 'association' && (
                        <div className="pt-2 border-t border-gray-200">
                          <div className="text-xs text-gray-500 space-y-1">
                            <div className="flex justify-between">
                              <span>De:</span>
                              <span className="font-semibold text-gray-700">{source?.name}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>A:</span>
                              <span className="font-semibold text-gray-700">{target?.name}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Multiplicidad:</span>
                              <span className="font-semibold text-blue-600">{rel.multiplicity}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : selectedClass ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre de la Clase</label>
              <input
                type="text"
                value={selectedClass.name}
                onChange={(e) => updateClass(selectedClass.id, { name: e.target.value })}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isAbstract"
                checked={selectedClass.isAbstract}
                onChange={(e) => updateClass(selectedClass.id, { isAbstract: e.target.checked })}
                className="rounded"
              />
              <label htmlFor="isAbstract" className="text-sm">Clase Abstracta</label>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium">Atributos</label>
                <button
                  onClick={() => {
                    const newAttr = {
                      id: `attr-${Date.now()}`,
                      name: `atributo${selectedClass.attributes.length + 1}`,
                      type: 'String'
                    };
                    updateClass(selectedClass.id, {
                      attributes: [...selectedClass.attributes, newAttr]
                    });
                  }}
                  className="text-sm text-blue-600 hover:text-blue-800 font-semibold"
                >
                  + Añadir
                </button>
              </div>

              <div className="space-y-2">
                {selectedClass.attributes.map((attr, index) => (
                  <div key={attr.id} className="flex gap-2">
                    <input
                      type="text"
                      value={attr.name}
                      onChange={(e) => {
                        const newAttrs = [...selectedClass.attributes];
                        newAttrs[index] = { ...attr, name: e.target.value };
                        updateClass(selectedClass.id, { attributes: newAttrs });
                      }}
                      className="flex-1 px-2 py-1 border rounded text-sm focus:ring-1 focus:ring-blue-500"
                      placeholder="Nombre"
                    />
                    <input
                      type="text"
                      value={attr.type}
                      onChange={(e) => {
                        const newAttrs = [...selectedClass.attributes];
                        newAttrs[index] = { ...attr, type: e.target.value };
                        updateClass(selectedClass.id, { attributes: newAttrs });
                      }}
                      className="w-24 px-2 py-1 border rounded text-sm focus:ring-1 focus:ring-blue-500"
                      placeholder="Tipo"
                    />
                    <button
                      onClick={() => {
                        updateClass(selectedClass.id, {
                          attributes: selectedClass.attributes.filter(a => a.id !== attr.id)
                        });
                      }}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {selectedClass.attributes.length === 0 && (
                  <p className="text-sm text-gray-500 italic">No hay atributos</p>
                )}
              </div>
            </div>

            <button
              onClick={() => deleteClass(selectedClass.id)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
            >
              <Trash2 size={20} />
              Eliminar Clase
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Selecciona una clase para editar sus propiedades</p>

            {diagram.classes.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <p className="text-sm">Añade clases para comenzar</p>
              </div>
            )}
          </div>
        )}
      </div>

      {showRelationModal && pendingRelation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">Configurar Relación</h3>

            <div className="mb-4 p-3 bg-gray-100 rounded">
              <p className="text-sm text-gray-600">De:</p>
              <p className="font-semibold text-lg">{sourceClass?.name}</p>
              <p className="text-sm text-gray-600 mt-2">Hacia:</p>
              <p className="font-semibold text-lg">{targetClass?.name}</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Tipo de Relación</label>
                <div className="space-y-2">
                  <button
                    onClick={() => createRelation('association', '1')}
                    className="w-full px-4 py-3 bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 rounded-lg text-left transition-colors"
                  >
                    <div className="font-semibold text-blue-900">Asociación</div>
                    <div className="text-sm text-blue-700">Relación entre clases con multiplicidad</div>
                  </button>
                  <button
                    onClick={() => createRelation('inheritance', '1')}
                    className="w-full px-4 py-3 bg-purple-50 hover:bg-purple-100 border-2 border-purple-200 rounded-lg text-left transition-colors"
                  >
                    <div className="font-semibold text-purple-900">Herencia</div>
                    <div className="text-sm text-purple-700">Relación de generalización/especialización</div>
                  </button>
                </div>
              </div>

              <button
                onClick={cancelRelation}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
