import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ExternalLink, Workflow } from 'lucide-react';
import type { DataFlowChain } from '../../../../shared/types.ts';
import { NODE_KIND_META } from './graphConstants.ts';

interface DataFlowPanelProps {
  flows: DataFlowChain[];
  activeFlowId: string | null;
  onSelectFlow: (flow: DataFlowChain | null) => void;
  onOpenFile: (path: string, startLine?: number) => void;
  onFocusNode: (nodeId: string) => void;
}

const CATEGORY_LABELS: Record<DataFlowChain['category'], string> = {
  express_api: 'Express / API Route',
  frontend_api: 'Frontend → Backend',
  angular_http: 'Angular HTTP',
  database_rw: 'Database R/W',
  websocket: 'WebSocket Event',
  worker_job: 'Background Worker',
  event: 'Event Flow',
};

export function DataFlowPanel({
  flows,
  activeFlowId,
  onSelectFlow,
  onOpenFile,
  onFocusNode,
}: DataFlowPanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | DataFlowChain['category']>('all');

  const availableCategories = useMemo(
    () => Array.from(new Set(flows.map((f) => f.category))),
    [flows]
  );

  const filteredFlows = useMemo(
    () =>
      categoryFilter === 'all' ? flows : flows.filter((f) => f.category === categoryFilter),
    [flows, categoryFilter]
  );

  const activeFlow =
    filteredFlows.find((f) => f.id === activeFlowId) || filteredFlows[0] || null;

  if (flows.length === 0) {
    return (
      <div className="rounded-xl border border-sky-200/90 bg-white p-8 text-center shadow-sm">
        <div className="w-11 h-11 rounded-xl border border-sky-200 bg-sky-50 flex items-center justify-center mx-auto mb-3">
          <Workflow className="w-5 h-5 text-blue-600" />
        </div>
        <p className="text-[14px] font-semibold text-slate-900">
          No static request or event flows detected
        </p>
        <p className="mt-1 text-[12px] text-slate-600 max-w-md mx-auto">
          Execution chains are traced automatically from Express/NestJS routes, HTTP clients,
          WebSocket events, and background worker hooks.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl border border-sky-200/90 bg-white p-4 space-y-4 shadow-[0_8px_28px_-10px_rgba(37,99,235,0.12)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-bold text-slate-900">End-to-End Data Flow Tracer</h3>
          <p className="text-[12px] text-slate-600">
            Select a traced execution chain to highlight its complete path on the File canvas.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-0.5 p-1 rounded-xl bg-sky-50 border border-sky-200/80">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-2.5 h-7 text-[11px] font-medium rounded-lg transition-colors ${
              categoryFilter === 'all'
                ? 'bg-white text-blue-700 border border-blue-200 shadow-xs'
                : 'text-slate-600 hover:text-blue-700'
            }`}
          >
            All ({flows.length})
          </button>
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 h-7 text-[11px] font-medium rounded-lg transition-colors ${
                categoryFilter === cat
                  ? 'bg-white text-blue-700 border border-blue-200 shadow-xs'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              {CATEGORY_LABELS[cat] || cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Flow Selector List */}
        <div className="lg:col-span-4 max-h-60 overflow-y-auto space-y-1.5 pr-1">
          {filteredFlows.map((flow) => {
            const isSelected = activeFlow?.id === flow.id;
            return (
              <button
                key={flow.id}
                type="button"
                onClick={() => onSelectFlow(isSelected ? null : flow)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-sky-50 text-slate-900 shadow-sm'
                    : 'border-sky-100 bg-sky-50/40 text-slate-600 hover:border-blue-300 hover:bg-sky-50/80 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-semibold truncate text-slate-900">
                    {flow.title}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-white border border-sky-200 text-[10px] font-mono text-blue-700 shrink-0 tabular-nums">
                    {flow.steps.length} steps
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-slate-500 truncate">
                  {CATEGORY_LABELS[flow.category]} · {flow.entryPoint}
                </div>
              </button>
            );
          })}
        </div>

        {/* Visual Step Pipeline */}
        <div className="lg:col-span-8 rounded-xl border border-sky-200/80 bg-gradient-to-br from-[#F8FBFF] to-[#EFF6FF] p-4 flex flex-col justify-between">
          {activeFlow ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/80 pb-2.5">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-blue-600">
                    {CATEGORY_LABELS[activeFlow.category]}
                  </span>
                  <h4 className="text-[13.5px] font-bold text-slate-900 font-mono truncate">
                    {activeFlow.title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectFlow(activeFlow)}
                  className="h-8 px-3.5 rounded-lg bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-[12px] font-semibold text-white shadow-sm shadow-blue-500/20 transition-all shrink-0"
                >
                  Highlight Path on Graph
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 py-1.5">
                {activeFlow.steps.map((step, idx) => {
                  const meta = NODE_KIND_META[step.kind] || NODE_KIND_META.file;
                  const Icon = meta.icon;
                  return (
                    <div key={`${step.nodeId}-${idx}`} className="flex items-center gap-2">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.16, delay: idx * 0.03 }}
                        className="rounded-xl border border-sky-200 bg-white hover:border-blue-400 hover:shadow-md px-3 py-2.5 min-w-[168px] max-w-[232px] shadow-xs transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className={`inline-flex items-center gap-1 text-[10px] font-mono font-semibold ${meta.accentText}`}>
                            <Icon className="w-3 h-3 shrink-0" />
                            <span>{meta.label}</span>
                          </div>
                          <span className="w-4 h-4 rounded-full bg-blue-50 border border-blue-200 text-[9px] font-mono font-bold text-blue-700 flex items-center justify-center">
                            {idx + 1}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onFocusNode(step.nodeId)}
                          className="mt-1 block w-full text-left text-[12px] font-semibold text-slate-900 hover:text-blue-600 truncate transition-colors"
                        >
                          {step.name}
                        </button>
                        {step.filePath && (
                          <button
                            type="button"
                            onClick={() => onOpenFile(step.filePath!, step.line)}
                            className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-mono text-slate-500 hover:text-blue-600 truncate max-w-full transition-colors"
                          >
                            <span className="truncate">
                              {step.filePath}
                              {step.line ? `:${step.line}` : ''}
                            </span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </button>
                        )}
                      </motion.div>
                      {idx < activeFlow.steps.length - 1 && (
                        <div className="flex flex-col items-center px-0.5">
                          <span className="text-[9px] font-mono font-medium text-blue-700">
                            {step.relationToNext || 'NEXT'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-[12px] text-slate-500 py-8 text-center">
              Select a flow from the left list to inspect each step.
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
