import { UMLClass, UMLRelation } from '../types/uml';

interface RelationLineProps {
  relation: UMLRelation;
  source: UMLClass;
  target: UMLClass;
}

export default function RelationLine({ relation, source, target }: RelationLineProps) {
  const sourceX = source.x + 100;
  const sourceY = source.y + 50;
  const targetX = target.x + 100;
  const targetY = target.y + 50;

  const midX = (sourceX + targetX) / 2;
  const midY = (sourceY + targetY) / 2;

  const angle = Math.atan2(targetY - sourceY, targetX - sourceX);
  const arrowSize = 12;

  const arrowPoints = relation.type === 'inheritance'
    ? `${targetX - arrowSize * Math.cos(angle - Math.PI / 6)},${targetY - arrowSize * Math.sin(angle - Math.PI / 6)} ${targetX},${targetY} ${targetX - arrowSize * Math.cos(angle + Math.PI / 6)},${targetY - arrowSize * Math.sin(angle + Math.PI / 6)}`
    : '';

  const labelOffsetX = -Math.sin(angle) * 15;
  const labelOffsetY = Math.cos(angle) * 15;

  return (
    <g>
      <line
        x1={sourceX}
        y1={sourceY}
        x2={targetX}
        y2={targetY}
        stroke={relation.type === 'inheritance' ? '#6B7280' : '#2563EB'}
        strokeWidth="2.5"
        strokeDasharray={relation.type === 'inheritance' ? '0' : '8,4'}
        markerEnd={relation.type === 'association' ? 'url(#arrowhead)' : undefined}
      />

      {relation.type === 'inheritance' ? (
        <polygon
          points={arrowPoints}
          fill="white"
          stroke="#6B7280"
          strokeWidth="2.5"
        />
      ) : (
        <>
          <rect
            x={midX + labelOffsetX - 25}
            y={midY + labelOffsetY - 12}
            width="50"
            height="24"
            fill="white"
            stroke="#2563EB"
            strokeWidth="1.5"
            rx="4"
          />
          <text
            x={midX + labelOffsetX}
            y={midY + labelOffsetY + 5}
            fill="#1E40AF"
            fontSize="14"
            fontWeight="bold"
            textAnchor="middle"
            className="pointer-events-none"
          >
            {relation.multiplicity}
          </text>
        </>
      )}

      {relation.type === 'inheritance' && (
        <>
          <rect
            x={midX - 40}
            y={midY - 12}
            width="80"
            height="24"
            fill="white"
            stroke="#6B7280"
            strokeWidth="1.5"
            rx="4"
          />
          <text
            x={midX}
            y={midY + 5}
            fill="#374151"
            fontSize="13"
            fontWeight="600"
            textAnchor="middle"
            className="pointer-events-none"
          >
            Herencia
          </text>
        </>
      )}

      <defs>
        <marker
          id="arrowhead"
          markerWidth="10"
          markerHeight="10"
          refX="9"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 10 3, 0 6" fill="#2563EB" />
        </marker>
      </defs>
    </g>
  );
}
