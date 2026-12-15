"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Building2, Lock } from "lucide-react";

import { AdminDrawer, AdminDrawerSection, AdminPagination, AdminToolbar } from "@/components/admin/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type InternalLead = { name: string; note: string };

export function InternalLeadsList({ items }: { items: InternalLead[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<InternalLead | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) => `${item.name} ${item.note}`.toLowerCase().includes(needle));
  }, [items, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#0A101B]/60 dark:text-slate-400">
        No internal leads yet. Add one per line above to build the private list.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AdminToolbar
        searchQuery={query}
        onSearchChange={(value) => {
          setQuery(value);
          setPage(1);
        }}
        searchPlaceholder="Search internal leads by organisation or note..."
        filters={
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              setPageSize(Number(value));
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 w-[80px] rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200 dark:hover:border-slate-700">
              <SelectValue placeholder="10" />
            </SelectTrigger>
            <SelectContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800/80 dark:bg-[#111726]/90">
        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            No internal leads match this search.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800/80 dark:bg-[#0C121E]/60 dark:text-slate-400">
                  <th className="py-4 pl-6 pr-4">Organisation</th>
                  <th className="px-4 py-4">Note</th>
                  <th className="py-4 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {paginated.map((lead, index) => (
                  <tr
                    key={`${lead.name}-${index}`}
                    tabIndex={0}
                    onClick={() => setSelected(lead)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelected(lead);
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80 focus:bg-slate-50/80 focus:outline-none dark:hover:bg-slate-800/30 dark:focus:bg-slate-800/30"
                  >
                    <td className="py-4 pl-6 pr-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-600 ring-1 ring-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
                          <Building2 className="h-4 w-4" />
                        </span>
                        <p className="font-semibold text-slate-900 dark:text-white">{lead.name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="max-w-[420px] truncate text-xs text-slate-500 dark:text-slate-400">
                        {lead.note || "—"}
                      </p>
                    </td>
                    <td className="py-4 pl-4 pr-6 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
                        View
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          entityName="internal leads"
        />
      </div>

      <AdminDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Internal lead"}
        subtitle="Admin-only opportunity"
        icon={<Lock className="h-5 w-5" />}
      >
        {selected && (
          <>
            <AdminDrawerSection label="Organisation">{selected.name}</AdminDrawerSection>
            <AdminDrawerSection label="Note">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{selected.note || "—"}</p>
            </AdminDrawerSection>
            <p className="text-[11px] text-muted-foreground">
              Private to administrators. Edit or remove it from the list above and save to publish the
              change.
            </p>
          </>
        )}
      </AdminDrawer>
    </div>
  );
}
