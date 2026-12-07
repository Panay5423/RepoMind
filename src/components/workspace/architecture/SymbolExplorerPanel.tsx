import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Box, Braces, Crosshair, ExternalLink, Search, Sliders, Variable } from 'lucide-react';
import type { ArchitectureIntelligenceDTO } from '../../../../shared/types.ts';

interface SymbolExplorerPanelProps {
  intelligence: ArchitectureIntelligenceDTO;
  initialSearch?: string;
  onOpenFile: (path: string, startLine?: number, endLine?: number) => void;
  onLocateSymbolInGraph: (symbolId: string, filePath: string) => void;
}

type SymbolCategory = 'functions' | 'classes' | 'objects' | 'variables';

export function SymbolExplorerPanel({
  intelligence,
  initialSearch = '',
  onOpenFile,
  onLocateSymbolInGraph,
}: SymbolExplorerPanelProps) {
  const [category, setCategory] = useState<SymbolCategory>('functions');
  const [query, setQuery] = useState(initialSearch);
  const [exportedOnly, setExportedOnly] = useState(false);

  const q = query.trim().toLowerCase();

  const filteredFunctions = useMemo(
    () =>
      intelligence.symbols.functions.filter((f) => {
        if (exportedOnly && !f.exported) return false;
        if (!q) return true;
        return f.name.toLowerCase().includes(q) || f.filePath.toLowerCase().includes(q);
      }),
    [intelligence.symbols.functions, exportedOnly, q]
  );

  const filteredClasses = useMemo(
    () =>
      intelligence.symbols.classes.filter((c) => {
        if (exportedOnly && !c.exported) return false;
        if (!q) return true;
        return c.name.toLowerCase().includes(q) || c.filePath.toLowerCase().includes(q);
      }),
    [intelligence.symbols.classes, exportedOnly, q]
  );

  const filteredObjects = useMemo(
    () =>
      intelligence.symbols.objects.filter((o) => {
        if (exportedOnly && !o.exported) return false;
        if (!q) return true;
        return o.name.toLowerCase().includes(q) || o.filePath.toLowerCase().includes(q);
      }),
    [intelligence.symbols.objects, exportedOnly, q]
  );

  const filteredVariables = useMemo(
    () =>
      intelligence.symbols.variables.filter((v) => {
        if (exportedOnly && !v.exported) return false;
        if (!q) return true;
        return v.name.toLowerCase().includes(q) || v.filePath.toLowerCase().includes(q);
      }),
    [intelligence.symbols.variables, exportedOnly, q]
  );

  const tabs: Array<{ id: SymbolCategory; label: string; count: number; icon: typeof Braces }> = [
    { id: 'functions', label: 'Functions & Hooks', count: filteredFunctions.length, icon: Braces },
    { id: 'classes', label: 'Classes', count: filteredClasses.length, icon: Box },
    { id: 'objects', label: 'Objects', count: filteredObjects.length, icon: Sliders },
    { id: 'variables', label: 'Variables & Types', count: filteredVariables.length, icon: Variable },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl border border-sky-200/90 bg-white overflow-hidden shadow-[0_8px_28px_-10px_rgba(37,99,235,0.12)]"
    >
      {/* Controls Header */}
      <div className="px-4 py-3 border-b border-sky-100 flex flex-wrap items-center justify-between gap-3 bg-sky-50/70">
        <div className="inline-flex flex-wrap items-center gap-0.5 p-1 rounded-xl bg-white border border-sky-200/80">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = category === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setCategory(t.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 h-7 text-[12px] font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-700 hover:bg-sky-50/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-blue-500'}`} />
                <span>{t.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-[12px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={exportedOnly}
              onChange={(e) => setExportedOnly(e.target.checked)}
              className="rounded border-sky-300 bg-white text-blue-600 focus:ring-blue-500"
            />
            <span>Exported only</span>
          </label>
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-blue-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter symbol or file path..."
              className="w-full h-8 rounded-lg border border-sky-200 bg-white pl-8 pr-3 text-[12px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Results List */}
      <div className="p-4 max-h-[640px] overflow-y-auto space-y-2.5 bg-[#F8FBFF]/60">
        {category === 'functions' &&
          (filteredFunctions.length === 0 ? (
            <p className="text-[12px] text-slate-500 py-10 text-center">
              No matching functions detected.
            </p>
          ) : (
            filteredFunctions.slice(0, 80).map((fn) => (
              <div
                key={fn.id}
                className="rounded-xl border border-sky-200/80 bg-white hover:border-blue-300 hover:shadow-sm p-3.5 space-y-2.5 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[13px] font-semibold text-slate-900 break-all">
                      {fn.isAsync ? <span className="text-indigo-600">async </span> : null}
                      {fn.name}(
                      <span className="text-slate-500 font-normal">
                        {fn.parameters
                          .map((p) => `${p.name}${p.type ? `: ${p.type}` : ''}`)
                          .join(', ')}
                      </span>
                      ){fn.returnType ? <span className="text-sky-600">: {fn.returnType}</span> : ''}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono">
                      <span>{fn.kind}</span>
                      <span>·</span>
                      <span className={fn.exported ? 'text-emerald-600 font-medium' : ''}>
                        {fn.exported ? 'exported' : 'internal'}
                      </span>
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => onOpenFile(fn.filePath, fn.line, fn.endLine)}
                        className="text-blue-600 hover:underline"
                      >
                        {fn.filePath}:{fn.line}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLocateSymbolInGraph(fn.id, fn.filePath)}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-sky-200 bg-sky-50/70 hover:bg-blue-600 hover:text-white hover:border-blue-600 text-[11px] font-medium text-blue-700 transition-colors"
                    >
                      <Crosshair className="w-3 h-3" />
                      <span>Locate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenFile(fn.filePath, fn.line, fn.endLine)}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-sky-200 bg-white hover:bg-sky-50 text-[11px] font-medium text-slate-700 transition-colors"
                    >
                      <ExternalLink className="w-3 h-3 text-slate-500" />
                      <span>Source</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-sky-100 text-[11px]">
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">Calls ({fn.calls.length})</div>
                    <div className="font-mono text-slate-700 break-words">
                      {fn.calls.length > 0 ? fn.calls.slice(0, 8).join(', ') : 'None'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">
                      Called By ({fn.calledBy.length})
                    </div>
                    <div className="font-mono text-slate-700 break-words">
                      {fn.calledBy.length > 0 ? fn.calledBy.slice(0, 8).join(', ') : 'No static callers'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">
                      Variables &amp; Deps ({fn.variablesUsed.length})
                    </div>
                    <div className="font-mono text-slate-600 break-words">
                      {fn.variablesUsed.length > 0
                        ? fn.variablesUsed.slice(0, 10).join(', ')
                        : 'None'}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ))}

        {category === 'classes' &&
          (filteredClasses.length === 0 ? (
            <p className="text-[12px] text-slate-500 py-10 text-center">
              No classes detected in repository.
            </p>
          ) : (
            filteredClasses.slice(0, 80).map((cls) => (
              <div
                key={cls.id}
                className="rounded-xl border border-sky-200/80 bg-white hover:border-blue-300 hover:shadow-sm p-3.5 space-y-2.5 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[13px] font-semibold text-amber-700">
                      class {cls.name}
                      {cls.extendsClass ? ` extends ${cls.extendsClass}` : ''}
                      {cls.implementsInterfaces.length > 0
                        ? ` implements ${cls.implementsInterfaces.join(', ')}`
                        : ''}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono">
                      <span>{cls.exported ? 'exported' : 'internal'}</span>
                      {cls.decorators.length > 0 && (
                        <>
                          <span>·</span>
                          <span className="text-indigo-600">@{cls.decorators.join(' @')}</span>
                        </>
                      )}
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => onOpenFile(cls.filePath, cls.line, cls.endLine)}
                        className="text-blue-600 hover:underline"
                      >
                        {cls.filePath}:{cls.line}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLocateSymbolInGraph(cls.id, cls.filePath)}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-sky-200 bg-sky-50/70 hover:bg-blue-600 hover:text-white hover:border-blue-600 text-[11px] font-medium text-blue-700 transition-colors"
                  >
                    <Crosshair className="w-3 h-3" />
                    <span>Locate</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-sky-100 text-[11px]">
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">
                      Properties ({cls.properties.length})
                    </div>
                    <div className="font-mono text-slate-700">
                      {cls.properties.length > 0
                        ? cls.properties
                            .map((p) => `${p.name}${p.type ? `: ${p.type}` : ''}`)
                            .join(', ')
                        : 'None'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">
                      Constructor ({cls.constructorParams.length})
                    </div>
                    <div className="font-mono text-slate-700">
                      {cls.constructorParams.length > 0
                        ? cls.constructorParams
                            .map((p) => `${p.name}${p.type ? `: ${p.type}` : ''}`)
                            .join(', ')
                        : 'Default'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">
                      Methods ({cls.methods.length})
                    </div>
                    <div className="font-mono text-slate-700">
                      {cls.methods.length > 0 ? cls.methods.join(', ') : 'None'}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ))}

        {category === 'objects' &&
          (filteredObjects.length === 0 ? (
            <p className="text-[12px] text-slate-500 py-10 text-center">
              No object literals detected.
            </p>
          ) : (
            filteredObjects.slice(0, 80).map((obj) => (
              <div
                key={obj.id}
                className="rounded-xl border border-sky-200/80 bg-white hover:border-blue-300 hover:shadow-sm p-3.5 space-y-2.5 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-[13px] font-semibold text-sky-700">
                      {obj.name}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono">
                      <span>{obj.exported ? 'exported' : 'module-local'}</span>
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => onOpenFile(obj.createdAt.filePath, obj.createdAt.line)}
                        className="text-blue-600 hover:underline"
                      >
                        Created at {obj.createdAt.filePath}:{obj.createdAt.line}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLocateSymbolInGraph(obj.id, obj.filePath)}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-sky-200 bg-sky-50/70 hover:bg-blue-600 hover:text-white hover:border-blue-600 text-[11px] font-medium text-blue-700 transition-colors"
                  >
                    <Crosshair className="w-3 h-3" />
                    <span>Locate</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-sky-100 text-[11px]">
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">
                      Properties ({obj.properties.length})
                    </div>
                    <div className="font-mono text-slate-700">
                      {obj.properties.join(', ') || 'None'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">
                      Methods ({obj.methods.length})
                    </div>
                    <div className="font-mono text-slate-700">
                      {obj.methods.join(', ') || 'None'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-1 font-mono">
                      References ({obj.references.length})
                    </div>
                    <div className="font-mono text-slate-600 space-y-0.5">
                      {obj.references.slice(0, 4).map((r, i) => (
                        <button
                          key={`${r.filePath}-${r.line}-${i}`}
                          type="button"
                          onClick={() => onOpenFile(r.filePath, r.line)}
                          className="block text-left text-blue-600 hover:underline truncate w-full"
                        >
                          {r.filePath}:{r.line} ({r.context})
                        </button>
                      ))}
                      {obj.references.length === 0 && <span>Only declared locally</span>}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ))}

        {category === 'variables' &&
          (filteredVariables.length === 0 ? (
            <p className="text-[12px] text-slate-500 py-10 text-center">
              No variables, constants, interfaces, or types detected.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-sky-200/80 bg-white">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-sky-100 bg-sky-50/70 text-slate-600">
                    <th className="py-2.5 pl-3.5 pr-3 font-semibold">Name</th>
                    <th className="py-2.5 px-3 font-semibold">Kind</th>
                    <th className="py-2.5 px-3 font-semibold">Type</th>
                    <th className="py-2.5 px-3 font-semibold">Scope</th>
                    <th className="py-2.5 px-3 font-semibold">Declaration</th>
                    <th className="py-2.5 pl-3 pr-3.5 font-semibold text-right">Refs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100 font-mono">
                  {filteredVariables.slice(0, 120).map((v) => (
                    <tr key={v.id} className="hover:bg-sky-50/50 transition-colors">
                      <td className="py-2 pl-3.5 pr-3 text-slate-900 font-semibold">{v.name}</td>
                      <td className="py-2 px-3 text-slate-600">{v.kind}</td>
                      <td className="py-2 px-3 text-sky-700 max-w-[180px] truncate">
                        {v.dataType || 'inferred'}
                      </td>
                      <td className="py-2 px-3 text-slate-500">
                        {v.scope} · {v.exported ? 'exported' : 'local'}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onOpenFile(v.filePath, v.line)}
                          className="text-blue-600 hover:underline"
                        >
                          {v.filePath}:{v.line}
                        </button>
                      </td>
                      <td className="py-2 pl-3 pr-3.5 text-right text-slate-900 font-semibold tabular-nums">
                        {v.references.length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
      </div>
    </motion.div>
  );
}
