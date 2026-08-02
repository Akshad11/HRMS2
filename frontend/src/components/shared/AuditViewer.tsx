'use client';

import React, { useState } from 'react';
import { AuditLog } from '@/services/AuditService';
import { Badge } from '@/components/ui/badge';
import { Shield, ChevronDown, ChevronUp, Terminal, Monitor, Globe, User } from 'lucide-react';
import { format } from 'date-fns';

interface AuditViewerProps {
  logs: AuditLog[];
}

export function AuditViewer({ logs }: AuditViewerProps) {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedLogId(expandedLogId === id ? null : id);
  };

  const getActionColor = (action: string) => {
    if (action.includes('CREATED') || action.includes('GENERATED') || action.includes('SUCCESS')) {
      return 'success';
    }
    if (action.includes('SUSPENDED') || action.includes('REVOKED') || action.includes('FAILURE') || action.includes('FAILED')) {
      return 'destructive';
    }
    if (action.includes('UPDATED') || action.includes('ROTATED')) {
      return 'warning';
    }
    return 'default';
  };

  const renderDiff = (oldStr?: string, newStr?: string) => {
    if (!oldStr && !newStr) return null;
    try {
      const oldObj = oldStr ? JSON.parse(oldStr) : {};
      const newObj = newStr ? JSON.parse(newStr) : {};

      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono p-4 rounded-lg bg-slate-900 text-slate-100 mt-2 select-text border border-slate-800">
          <div>
            <p className="text-slate-400 font-bold border-b border-slate-800 pb-1.5 mb-2 uppercase tracking-wide">
              Before
            </p>
            {Object.keys(oldObj).length > 0 ? (
              <pre className="overflow-x-auto">{JSON.stringify(oldObj, null, 2)}</pre>
            ) : (
              <p className="text-slate-500 italic">No previous values</p>
            )}
          </div>
          <div className="border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-4">
            <p className="text-slate-400 font-bold border-b border-slate-800 pb-1.5 mb-2 uppercase tracking-wide">
              Changes applied
            </p>
            {Object.keys(newObj).length > 0 ? (
              <pre className="overflow-x-auto text-emerald-400">{JSON.stringify(newObj, null, 2)}</pre>
            ) : (
              <p className="text-slate-500 italic">Created / No modifications</p>
            )}
          </div>
        </div>
      );
    } catch {
      return (
        <div className="mt-2 text-xs font-mono p-3 rounded bg-slate-900 text-slate-300">
          <p className="font-semibold text-slate-400">Changed Values Detail:</p>
          <div className="mt-1 flex flex-col gap-1">
            {oldStr && <p className="text-red-400">- {oldStr}</p>}
            {newStr && <p className="text-emerald-400">+ {newStr}</p>}
          </div>
        </div>
      );
    }
  };

  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {logs.map((log, idx) => {
          const isExpanded = expandedLogId === log.id;
          const hasDiff = !!(log.oldValues || log.newValues);

          return (
            <li key={log.id}>
              <div className="relative pb-8">
                {idx !== logs.length - 1 && (
                  <span
                    className="absolute top-5 left-5 -ml-px h-full w-0.5 bg-slate-200 dark:bg-slate-800"
                    aria-hidden="true"
                  />
                )}
                <div className="relative flex items-start space-x-3">
                  {/* Icon Node */}
                  <div className="relative shrink-0">
                    <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-border flex items-center justify-center text-slate-600 dark:text-slate-400">
                      <Shield className="h-5 w-5" />
                    </div>
                  </div>

                  {/* Log Content info */}
                  <div className="min-w-0 flex-1">
                    <div className="bg-card border border-border p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant={getActionColor(log.action)}>{log.action}</Badge>
                          <span className="text-xs text-muted-foreground">•</span>
                          <span className="text-xs font-bold text-foreground flex items-center gap-1">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            {log.user}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground font-medium">
                          {format(new Date(log.date ?? log.createdAt), 'MMM d, yyyy HH:mm:ss')}
                        </span>
                      </div>

                      <p className="text-sm text-foreground font-semibold mt-2">
                        Target Resource: <span className="text-primary font-mono text-xs">{log.target}</span>
                      </p>

                      {/* Metadata Row */}
                      <div className="mt-3 flex items-center gap-4 text-xs text-slate-400 dark:text-slate-500 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Globe className="h-3.5 w-3.5" />
                          {log.ip}
                        </span>
                        <span className="flex items-center gap-1">
                          <Monitor className="h-3.5 w-3.5" />
                          {log.device}
                        </span>
                        <span className="flex items-center gap-1">
                          <Terminal className="h-3.5 w-3.5" />
                          {log.browser}
                        </span>
                      </div>

                      {/* Expandable change diff */}
                      {hasDiff && (
                        <div className="mt-4">
                          <button
                            onClick={() => toggleExpand(log.id)}
                            className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 transition-colors cursor-pointer select-none"
                          >
                            {isExpanded ? (
                              <>
                                Hide Configuration Changes
                                <ChevronUp className="h-4 w-4" />
                              </>
                            ) : (
                              <>
                                View Configuration Changes
                                <ChevronDown className="h-4 w-4" />
                              </>
                            )}
                          </button>
                          {isExpanded && renderDiff(log.oldValues, log.newValues)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
