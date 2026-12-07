import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import { ArrowDownRight, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import type { GraphNodeDTO } from '../../../../shared/types.ts';
import { useTheme } from '../../../context/ThemeContext.tsx';
import { NODE_KIND_META } from './graphConstants.ts';

export interface ArchNodeRenderData extends GraphNodeDTO {
  isFocused?: boolean;
  isConnectedToSelection?: boolean;
  isDimmed?: boolean;
  isFlowHighlighted?: boolean;
  isMultiSelected?: boolean;
  isSearchMatch?: boolean;
  onDrillDown?: (node: GraphNodeDTO) => void;
}

export interface GroupContainerRenderData {
  label: string;
  count: number;
  collapsed: boolean;
  onToggle: (groupKey: string) => void;
  groupKey: string;
}

export const ArchSymbolNode = memo(function ArchSymbolNode({
  data,
  selected,
}: NodeProps<ArchNodeRenderData>) {
  const { theme } = useTheme();
  const meta = NODE_KIND_META[data.kind] || NODE_KIND_META.file;
  const Icon = meta.icon;

  const isSelectedOrFocused =
    selected || data.isFocused || data.isFlowHighlighted || data.isMultiSelected;
  const shapeClass = ['database', 'collection', 'model'].includes(data.kind)
    ? 'rounded-2xl border-l-4'
    : ['api_endpoint', 'route', 'controller'].includes(data.kind)
      ? 'rounded-lg border-l-4'
      : 'rounded-xl';

  const borderAndGlowClass = isSelectedOrFocused
    ? 'border-blue-500 bg-gradient-to-br from-white via-blue-50/40 to-sky-50/90 shadow-[0_0_0_2px_rgba(59,130,246,0.28),0_12px_28px_-6px_rgba(37,99,235,0.26)]'
    : data.isSearchMatch
      ? 'border-amber-400 bg-gradient-to-br from-white to-amber-50/50 shadow-[0_0_0_2px_rgba(245,158,11,0.25),0_10px_24px_-6px_rgba(245,158,11,0.22)]'
      : data.isConnectedToSelection
        ? 'border-sky-400/85 bg-gradient-to-br from-white to-sky-50/60 shadow-[0_6px_20px_-6px_rgba(14,165,233,0.2)]'
        : `${meta.borderClass} ${meta.bgClass} shadow-[0_4px_14px_-4px_rgba(37,99,235,0.09)] hover:shadow-[0_10px_24px_-6px_rgba(37,99,235,0.18)]`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 4 }}
      animate={{
        opacity: data.isDimmed ? (theme === 'dark' ? 0.62 : 0.4) : 1,
        scale: 1,
        y: 0,
      }}
      whileHover={data.isDimmed ? undefined : { y: -2 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={`group relative w-[252px] ${shapeClass} border px-3.5 py-2.5 transition-[border-color,background-color,box-shadow] duration-200 ${isSelectedOrFocused ? 'arch-node-active' : ''} ${borderAndGlowClass}`}
      style={{
        borderColor: isSelectedOrFocused ? '#2998E8' : `color-mix(in srgb, ${meta.hexColor} 36%, #DCEAF7)`,
        backgroundColor: `color-mix(in srgb, ${meta.hexColor} 5%, white)`,
      }}
    >
      {/* Top subtle color accent bar */}
      <div
        className="absolute inset-x-0 top-0 h-1 rounded-t-[inherit] opacity-90"
        style={{ backgroundColor: isSelectedOrFocused ? '#2563EB' : meta.hexColor }}
      />

      <Handle
        type="target"
        position={Position.Left}
        className="!bg-blue-500 !w-2.5 !h-2.5 !border-2 !border-white !-left-[5px] shadow-sm opacity-85 group-hover:opacity-100 group-hover:scale-110 transition-all"
      />

      {/* Top Metadata Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <span
            className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
            style={{ backgroundColor: `color-mix(in srgb, ${meta.hexColor} 13%, white)`, borderColor: `color-mix(in srgb, ${meta.hexColor} 22%, white)` }}
          >
            <Icon className={`w-3 h-3 ${meta.accentText}`} />
          </span>
          <span className={`text-[11px] font-semibold truncate ${meta.accentText}`}>
            {meta.label}
          </span>
          {isSelectedOrFocused && (
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-600" />
            </span>
          )}
        </div>

        {data.drillDownLevel && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              data.onDrillDown?.(data);
            }}
            title={`Drill down to ${data.drillDownLevel} architecture`}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-medium text-blue-600 bg-blue-50 border border-blue-200/80 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors shrink-0"
          >
            <ArrowDownRight className="w-3 h-3" />
            <span>{data.drillDownLevel}</span>
          </button>
        )}
      </div>

      {/* Node Title */}
      <div
        className="mt-1.5 text-[13px] leading-snug font-semibold text-slate-900 truncate tracking-[-0.01em]"
        title={data.name}
      >
        {data.name}
      </div>

      {/* File Path or Description */}
      <div
        className="mt-0.5 text-[11px] font-mono text-slate-500 truncate"
        title={data.filePath || data.description}
      >
        {data.filePath
          ? `${data.filePath}${data.line ? `:${data.line}` : ''}`
          : data.description}
      </div>

      {/* Footer Hairline */}
      <div className="mt-2.5 pt-2 border-t border-sky-100 flex items-center justify-between text-[10.5px] font-mono text-slate-500 tabular-nums">
        <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-100 truncate max-w-[110px]">
          {data.layer}
        </span>
        <span className="shrink-0 text-slate-600">
          <span className="text-blue-600 font-medium">{data.incomingCount}</span> in ·{' '}
          <span className="text-sky-600 font-medium">{data.outgoingCount}</span> out
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!bg-sky-500 !w-2.5 !h-2.5 !border-2 !border-white !-right-[5px] shadow-sm opacity-85 group-hover:opacity-100 group-hover:scale-110 transition-all"
      />
    </motion.div>
  );
});

export const GroupContainerNode = memo(function GroupContainerNode({
  data,
}: NodeProps<GroupContainerRenderData>) {
  return (
    <div className="w-full h-full rounded-2xl border border-sky-300/80 bg-white/75 backdrop-blur-sm shadow-[0_8px_24px_-10px_rgba(37,99,235,0.12)] px-3.5 py-2.5">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          data.onToggle(data.groupKey);
        }}
        title={data.collapsed ? 'Expand module group' : 'Collapse module group'}
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 hover:text-blue-600 transition-colors"
      >
        <ChevronDown
          className={`w-3.5 h-3.5 text-blue-500 transition-transform duration-200 ${
            data.collapsed ? '-rotate-90' : 'rotate-0'
          }`}
        />
        <span>{data.label}</span>
        <span className="px-1.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 font-mono text-[10.5px] text-blue-700 tabular-nums">
          {data.count}
        </span>
      </button>
    </div>
  );
});
