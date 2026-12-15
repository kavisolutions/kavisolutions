"use client";

import {
  ExternalLink,
  Globe,
  Save,
} from "lucide-react";

import { AdminToolbar } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { parseSurveyLeads } from "@/lib/admin";
import { PUBLIC_PAGES, type PageVisibility } from "@/lib/public-pages";
import { cn } from "@/lib/utils";

type SettingsSectionProps = {
  tagline: string;
  setTagline: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  supportEmail: string;
  setSupportEmail: (value: string) => void;
  surveyOpportunities: string;
  setSurveyOpportunities: (value: string) => void;
  saveSettings: () => void | Promise<void>;
  pageVisibility: PageVisibility | null;
  savingPages: boolean;
  togglePage: (page: keyof PageVisibility, next: boolean) => void | Promise<void>;
  settingsPageQuery: string;
  setSettingsPageQuery: (value: string) => void;
  settingsPageStatusFilter: "all" | "published" | "hidden";
  setSettingsPageStatusFilter: (value: "all" | "published" | "hidden") => void;
  filteredPageSwitches: (typeof PUBLIC_PAGES)[number][];
};

export function SettingsSection({
  tagline,
  setTagline,
  description,
  setDescription,
  supportEmail,
  setSupportEmail,
  surveyOpportunities,
  setSurveyOpportunities,
  saveSettings,
  pageVisibility,
  savingPages,
  togglePage,
  settingsPageQuery,
  setSettingsPageQuery,
  settingsPageStatusFilter,
  setSettingsPageStatusFilter,
  filteredPageSwitches,
}: SettingsSectionProps) {
  return (
            <div className="space-y-6">
              {/* Toolbar for Live Pages */}
              <AdminToolbar
                searchQuery={settingsPageQuery}
                onSearchChange={setSettingsPageQuery}
                searchPlaceholder="Filter public pages by name, route, or description..."
                filters={
                  <Select
                    value={settingsPageStatusFilter}
                    onValueChange={(v) => setSettingsPageStatusFilter(v as "all" | "published" | "hidden")}
                  >
                    <SelectTrigger className="h-10 w-[150px] sm:w-[170px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                      <SelectValue placeholder="All pages" />
                    </SelectTrigger>
                    <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                      <SelectItem value="all">All pages</SelectItem>
                      <SelectItem value="published">Published only</SelectItem>
                      <SelectItem value="hidden">Hidden only</SelectItem>
                    </SelectContent>
                  </Select>
                }
              />

              {/* Live Pages Visibility Table */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60 border-b border-slate-200 dark:border-slate-800/80">
                    <TableRow className="border-slate-200 dark:border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[45%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Public Page
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Route
                      </TableHead>
                      <TableHead className="w-32 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Status
                      </TableHead>
                      <TableHead className="w-36 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Visibility
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPageSwitches.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={4} className="h-32 text-center text-sm text-slate-500 dark:text-slate-400">
                          No pages match your filter.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPageSwitches.map((item) => {
                        const enabled = pageVisibility?.[item.key] ?? false;

                        return (
                          <TableRow
                            key={item.key}
                            className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div
                                  className={cn(
                                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 shadow-xs dark:shadow-sm",
                                    enabled
                                      ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-emerald-200 dark:ring-emerald-500/25"
                                      : "bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 ring-slate-200 dark:ring-slate-700/60",
                                  )}
                                >
                                  <Globe className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-slate-900 dark:text-white text-sm">{item.label}</p>
                                  <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.blurb}</p>
                                </div>
                              </div>
                            </TableCell>

                            <TableCell className="py-4">
                              <span className="inline-flex items-center rounded-full border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 px-3 py-1 font-mono text-xs font-medium text-blue-700 dark:text-blue-400">
                                {item.href}
                              </span>
                            </TableCell>

                            <TableCell className="py-4">
                              {enabled ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                  Published
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  <span className="h-2 w-2 rounded-full bg-indigo-400/60" />
                                  Hidden
                                </span>
                              )}
                            </TableCell>

                            <TableCell className="pr-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-3">
                                {enabled && (
                                  <a
                                    href={item.href}
                                    target="_blank"
                                    rel="noreferrer"
                                    title={`Open ${item.label}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  >
                                    <ExternalLink className="h-4 w-4" />
                                  </a>
                                )}
                                <Switch
                                  checked={enabled}
                                  disabled={savingPages || pageVisibility === null}
                                  onCheckedChange={(next) => void togglePage(item.key, next)}
                                  aria-label={`${enabled ? "Unpublish" : "Publish"} the ${item.label} page`}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#0C121E]/40 px-6 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Showing <strong className="text-slate-900 dark:text-slate-200">{filteredPageSwitches.length}</strong> of{" "}
                    <strong className="text-slate-900 dark:text-slate-200">{PUBLIC_PAGES.length}</strong> pages
                  </span>
                  <span>Changes apply immediately — hidden routes return 404.</span>
                </div>
              </div>

              {/* Workspace & Directory Configuration Split Grid */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Left Card: Directory Metadata & Contact */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                  <div className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0C121E]/60 px-6 py-4">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Directory Metadata &amp; Support</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Public team page copy and destination address for all enquiry forms.
                    </p>
                  </div>
                  <div className="p-6 space-y-5">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Team Page Tagline
                      </label>
                      <Input
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        placeholder="e.g. The people behind the magic"
                        className="border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                      />
                      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Displayed right under the team hero section title.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Team Page Description
                      </label>
                      <textarea
                        className="flex min-h-[100px] w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="A small, senior team obsessed with craft. We sweat the details so you don't have to."
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Support Email
                      </label>
                      <Input
                        type="email"
                        value={supportEmail}
                        onChange={(e) => setSupportEmail(e.target.value)}
                        placeholder="support@kavisolutions.in"
                        className="border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                      />
                      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Shown on public pages and used as the recipient for every enquiry form.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Card: Survey Opportunities Pipeline */}
                <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                  <div className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0C121E]/60 px-6 py-4">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Survey Opportunities Pipeline</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Internal exploratory discussions tracked alongside survey operations.
                    </p>
                  </div>
                  <div className="flex-1 p-6 space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Opportunities List (<span className="font-mono text-indigo-600 dark:text-indigo-400">Name | short note</span>)
                      </label>
                      <textarea
                        className="flex min-h-[160px] w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        rows={6}
                        value={surveyOpportunities}
                        onChange={(e) => setSurveyOpportunities(e.target.value)}
                        placeholder={"IFMR | Research institution · exploratory\nGHMC | Greater Hyderabad Municipal Corporation"}
                      />
                      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        One entry per line. Shown as exploratory opportunities, never as confirmed clients.
                      </p>
                    </div>

                    {parseSurveyLeads(surveyOpportunities).length > 0 && (
                      <div className="space-y-2 border-t border-slate-200 dark:border-slate-800/80 pt-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Parsed Preview ({parseSurveyLeads(surveyOpportunities).length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {parseSurveyLeads(surveyOpportunities).slice(0, 6).map((item) => (
                            <span
                              key={`${item.name}-${item.note}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-700 dark:text-purple-300"
                            >
                              {item.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#0C121E]/40 px-6 py-4">
                    <Button
                      onClick={saveSettings}
                      className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25"
                    >
                      <Save className="h-4 w-4" /> Save Changes
                    </Button>
                  </div>
                </div>
              </div>
            </div>
  );
}
