import { memo, useState } from 'react';
import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from 'reactflow';

export interface ArchEdgeRenderData {
  relation: string;
  label?: string;
  color: string;
  dash?: string;
  isHighlighted?: boolean;
  isFlowEdge?: boolean;
  isDimmed?: boolean;
}

export const ArchRelationEdge = memo(function ArchRelationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  selected,
  data,
}: EdgeProps<ArchEdgeRenderData>) {
  const [hovered, setHovered] = useState(false);

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.28,
  });

  const isHighlighted = Boolean(selected || data?.isHighlighted || data?.isFlowEdge || hovered);
  const strokeColor = selected
    ? '#D97706'
    : data?.isFlowEdge
      ? '#0284C7'
      : data?.isHighlighted || hovered
        ? '#2563EB'
        : data?.color || '#64748B';

  const strokeOpacity = data?.isDimmed && !isHighlighted ? 0.34 : isHighlighted ? 0.98 : 0.72;
  const strokeWidth = selected ? 2.5 : isHighlighted ? 2.1 : 1.35;
  const displayLabel = data?.label || data?.relation || '';
  const showLabel = Boolean(
    displayLabel && (selected || data?.isHighlighted || data?.isFlowEdge || hovered)
  );

  return (
    <g
      className="arch-edge-enter"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Invisible wide hit-area path for easy hover & click selection */}
      <path d={edgePath} fill="none" stroke="transparent" strokeWidth={16} className="cursor-pointer" />

      {/* Soft blue under-glow for active/selected/flow edges */}
      {isHighlighted && (
        <path
          d={edgePath}
          fill="none"
          stroke={selected ? '#F59E0B' : '#3B82F6'}
          strokeWidth={strokeWidth + 4}
          strokeOpacity={0.14}
          strokeLinecap="round"
        />
      )}

      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: strokeColor,
          strokeWidth,
          strokeDasharray: data?.dash,
          strokeOpacity,
          transition: 'stroke 180ms ease, stroke-opacity 180ms ease, stroke-width 180ms ease',
        }}
      />

      {/* Directional glowing pulse particle on active/selected/flow edges */}
      {(selected || data?.isFlowEdge || data?.isHighlighted || hovered) && (
        <g>
          <circle
            r={selected ? 5 : 4.2}
            fill={selected ? '#F59E0B' : '#3B82F6'}
            opacity={0.22}
          >
            <animateMotion
              dur={data?.isFlowEdge ? '1.5s' : '2.1s'}
              repeatCount="indefinite"
              path={edgePath}
            />
          </circle>
          <circle
            r={selected ? 3 : 2.5}
            fill={selected ? '#D97706' : data?.isFlowEdge ? '#0EA5E9' : '#2563EB'}
            opacity={0.95}
          >
            <animateMotion
              dur={data?.isFlowEdge ? '1.5s' : '2.1s'}
              repeatCount="indefinite"
              path={edgePath}
            />
          </circle>
        </g>
      )}

      {showLabel && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            className={`pointer-events-none nodrag nopan px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-medium leading-tight shadow-sm backdrop-blur-sm transition-opacity duration-150 ${
              selected
                ? 'bg-amber-50/95 border-amber-300 text-amber-800'
                : data?.isFlowEdge
                  ? 'bg-sky-50/95 border-sky-300 text-sky-800'
                  : 'bg-white/95 border-blue-200 text-blue-800'
            }`}
          >
            {displayLabel}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
});
