'use client';

import React, { useState, useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown, LayoutGrid, Table as TableIcon } from 'lucide-react';
import { sanitizeInput } from '@/utils/security';

export interface ColumnDef<T> {
  key: keyof T | 'actions' | string;
  header: React.ReactNode | string;
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchKey?: keyof T;
  actions?: React.ReactNode;
  bulkActions?: React.ReactNode;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  isLoading?: boolean;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchPlaceholder = 'Search...',
  searchKey,
  actions,
  bulkActions,
  pageSize = 10,
  onRowClick,
  emptyStateTitle = 'No entries found',
  emptyStateDescription,
  isLoading = false,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [forceCardView, setForceCardView] = useState(false);

  // Filtering with XSS sanitization
  const filteredData = useMemo(() => {
    const cleanQuery = sanitizeInput(searchQuery);
    if (!cleanQuery || !searchKey) return data;
    return data.filter((item) => {
      const val = item[searchKey as string];
      if (val === undefined || val === null) return false;
      return String(val).toLowerCase().includes(cleanQuery.toLowerCase());
    });
  }, [data, searchQuery, searchKey]);

  // Sorting
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      
      if (aVal === undefined || aVal === null) return 1;
      if (bVal === undefined || bVal === null) return -1;
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      return sortDirection === 'asc'
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
  }, [filteredData, sortKey, sortDirection]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  // Extract non-action columns for card view
  const dataColumns = columns.filter((col) => col.key !== 'actions');
  const actionColumn = columns.find((col) => col.key === 'actions');

  return (
    <div className="space-y-4 select-none">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center w-full sm:w-auto gap-2">
          {searchKey && (
            <div className="relative w-full sm:w-[320px]">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9 bg-card border-border min-h-[44px] text-xs sm:text-sm"
              />
            </div>
          )}
          {bulkActions && <div className="flex items-center gap-2">{bulkActions}</div>}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          {/* Mobile view switcher button */}
          <button
            onClick={() => setForceCardView(!forceCardView)}
            className="hidden md:flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-card hover:bg-slate-100 dark:hover:bg-slate-900 text-muted-foreground hover:text-foreground transition-colors min-h-[40px]"
            title="Toggle Card/Table View"
          >
            {forceCardView ? <TableIcon className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
            <span>{forceCardView ? 'Table View' : 'Card View'}</span>
          </button>

          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      </div>

      {/* ─── 1. Desktop Table View (hidden on mobile unless forced) ────── */}
      <div className={`${forceCardView ? 'hidden' : 'hidden md:block'} rounded-xl border border-border bg-card overflow-hidden shadow-sm`}>
        <Table>
          <TableHeader className="bg-muted/60">
            <TableRow className="border-b border-border">
              {columns.map((col) => (
                <TableHead
                  key={String(col.key)}
                  className={`text-xs font-semibold text-foreground/70 uppercase tracking-wider py-4 ${
                    col.sortable ? 'cursor-pointer select-none hover:text-foreground' : ''
                  }`}
                  onClick={() => col.sortable && handleSort(String(col.key))}
                >
                  <div className="flex items-center gap-1.5">
                    {col.header}
                    {col.sortable && (
                      <span className="text-slate-400">
                        {sortKey === col.key ? (
                          sortDirection === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5 text-primary" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        )}
                      </span>
                    )}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [1, 2, 3, 4, 5].map((i) => (
                <TableRow key={i} className="border-b border-border">
                  {columns.map((col, idx) => (
                    <TableCell key={idx} className="py-4">
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 animate-pulse rounded w-3/4" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : paginatedData.length > 0 ? (
              paginatedData.map((row, idx) => (
                <TableRow
                  key={row.id || idx}
                  className={`border-b border-border hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                  onClick={() => onRowClick && onRowClick(row)}
                >
                  {columns.map((col) => (
                    <TableCell key={String(col.key)} className="py-4 text-xs sm:text-sm">
                      {col.cell ? col.cell(row) : row[col.key as string]}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <span className="font-semibold text-sm text-foreground">{emptyStateTitle}</span>
                    <span className="text-xs">{emptyStateDescription ?? 'Try clearing search filters'}</span>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* ─── 2. Mobile Responsive Card View (default on small screens) ─── */}
      <div className={`${forceCardView ? 'block' : 'md:hidden'} space-y-3`}>
        {paginatedData.length > 0 ? (
          paginatedData.map((row, idx) => {
            const firstCol = dataColumns[0];
            const titleVal = firstCol ? (firstCol.cell ? firstCol.cell(row) : row[firstCol.key as string]) : null;

            return (
              <div
                key={row.id || idx}
                onClick={() => onRowClick && onRowClick(row)}
                className={`bg-card border border-border p-4 rounded-xl shadow-sm space-y-3 transition-all ${
                  onRowClick ? 'cursor-pointer active:scale-[0.99]' : ''
                }`}
              >
                {/* Card Title Header */}
                {firstCol && (
                  <div className="border-b border-border/60 pb-2.5 flex items-center justify-between gap-2">
                    <div className="font-bold text-sm text-foreground truncate">{titleVal}</div>
                  </div>
                )}

                {/* Card Grid Key-Value Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {dataColumns.slice(1).map((col) => (
                    <div key={String(col.key)} className="flex flex-col space-y-0.5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        {col.header}
                      </span>
                      <div className="text-slate-800 dark:text-slate-200 font-medium">
                        {col.cell ? col.cell(row) : row[col.key as string] || '-'}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Card Action Buttons Footer */}
                {actionColumn && (
                  <div className="pt-2 border-t border-border/60 flex items-center justify-end gap-2">
                    {actionColumn.cell ? actionColumn.cell(row) : null}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-card border border-border p-8 text-center rounded-xl space-y-1">
            <span className="font-semibold text-sm text-foreground block">{emptyStateTitle}</span>
            <span className="text-xs text-muted-foreground">{emptyStateDescription ?? 'Try clearing search filters'}</span>
          </div>
        )}
      </div>

      {/* Pagination Control */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-3 px-1 pt-1">
          <span>
            Page <strong className="text-foreground">{currentPage}</strong> of {totalPages} ({sortedData.length} entries)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="h-10 min-w-[44px] sm:h-8 sm:min-w-[32px] p-0 rounded-xl"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="h-10 min-w-[44px] sm:h-8 sm:min-w-[32px] p-0 rounded-xl"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
