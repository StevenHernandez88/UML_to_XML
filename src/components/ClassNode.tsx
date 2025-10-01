import { useState, useRef, useEffect } from 'react';
import { UMLClass } from '../types/uml';

interface ClassNodeProps {
  umlClass: UMLClass;
  isSelected: boolean;
  isRelationSource: boolean;
  onClick: (e: React.MouseEvent) => void;
  onPositionChange: (x: number, y: number) => void;
}

export default function ClassNode({
  umlClass,
  isSelected,
  isRelationSource,
  onClick,
  onPositionChange
}: ClassNodeProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        e.preventDefault();
        const deltaX = e.clientX - dragStart.x;
        const deltaY = e.clientY - dragStart.y;

        onPositionChange(umlClass.x + deltaX, umlClass.y + deltaY);
        setDragStart({ x: e.clientX, y: e.clientY });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStart, umlClass.x, umlClass.y, onPositionChange]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDragStart({ x: e.clientX, y: e.clientY });
    setIsDragging(true);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isDragging) {
      onClick(e);
    }
  };

  return (
    <div
      ref={nodeRef}
      className={`absolute bg-white border-2 rounded-lg shadow-lg select-none ${
        isRelationSource
          ? 'border-green-500 ring-4 ring-green-200'
          : isSelected
          ? 'border-blue-500 ring-2 ring-blue-200'
          : 'border-gray-300 hover:border-gray-400'
      } ${isDragging ? 'opacity-70 cursor-grabbing' : 'cursor-grab'}`}
      style={{
        left: `${umlClass.x}px`,
        top: `${umlClass.y}px`,
        minWidth: '200px',
        zIndex: isSelected || isRelationSource ? 10 : 5
      }}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      <div className="bg-gray-100 px-4 py-2 border-b border-gray-300 rounded-t-lg pointer-events-none">
        <div className={`font-bold text-center ${umlClass.isAbstract ? 'italic' : ''}`}>
          {umlClass.name}
        </div>
        {umlClass.isAbstract && (
          <div className="text-xs text-center text-gray-500">
            &lt;&lt;abstract&gt;&gt;
          </div>
        )}
      </div>

      {umlClass.attributes.length > 0 && (
        <div className="px-4 py-2 pointer-events-none">
          {umlClass.attributes.map((attr) => (
            <div key={attr.id} className="text-sm py-1">
              - {attr.name}: {attr.type}
            </div>
          ))}
        </div>
      )}

      {isRelationSource && (
        <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-green-600 text-white px-3 py-1 rounded text-xs whitespace-nowrap font-semibold">
          Clase origen seleccionada
        </div>
      )}
    </div>
  );
}
