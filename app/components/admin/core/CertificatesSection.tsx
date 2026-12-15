"use client";

import {
  AlertCircle,
  Award,
  Ban,
  ExternalLink,
  FileText,
  FileX,
  Loader2,
  Pencil,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import {
  AdminPagination,
  AdminToolbar,
} from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CERTIFICATE_TYPE_LABELS,
  CERTIFICATE_TYPE_PREFIXES,
  certificateTypeFromId,
  formatCertificateDate,
  formatCertificatePeriod,
  formatFileSize,
  retypeCertificateId,
  type AdminCertificate,
  type CertificateDraft,
  type CertificateType,
} from "@/lib/certificates";
import { cn } from "@/lib/utils";

type CertificatesSectionProps = {
  certificates: AdminCertificate[];
  certificateDraft: CertificateDraft | null;
  setCertificateDraft: (value: CertificateDraft | null) => void;
  savingCertificate: boolean;
  certificateError: string;
  setCertificateError: (value: string) => void;
  saveCertificate: () => void | Promise<void>;
  certificateQuery: string;
  setCertificateQuery: (value: string) => void;
  certificateStatusFilter: string;
  setCertificateStatusFilter: (value: string) => void;
  certPage: number;
  setCertPage: (value: number) => void;
  certPageSize: number;
  setCertPageSize: (value: number) => void;
  filteredCertificates: AdminCertificate[];
  paginatedCertificates: AdminCertificate[];
  totalCertPages: number;
  deletedCertificateCount: number;
  revokedCertificateCount: number;
  certificateDraftIsRevoked: boolean;
  certificateDraftIsDeleted: boolean;
  revokeTarget: AdminCertificate | null;
  setRevokeTarget: (value: AdminCertificate | null) => void;
  revokeReason: string;
  setRevokeReason: (value: string) => void;
  confirmRevoke: () => void | Promise<void>;
  reinstateCertificate: (certificate: AdminCertificate) => void | Promise<void>;
  deleteCertificate: (certificate: AdminCertificate) => void | Promise<void>;
  restoreCertificate: (certificate: AdminCertificate) => void | Promise<void>;
  uploadCertificatePdf: (certificate: AdminCertificate) => void;
  deleteCertificatePdf: (certificate: AdminCertificate) => void | Promise<void>;
};

export function CertificatesSection(props: CertificatesSectionProps) {
  const {
    certificates,
    certificateDraft,
    setCertificateDraft,
    savingCertificate,
    certificateError,
    setCertificateError,
    saveCertificate,
    certificateQuery,
    setCertificateQuery,
    certificateStatusFilter,
    setCertificateStatusFilter,
    certPage,
    setCertPage,
    certPageSize,
    setCertPageSize,
    filteredCertificates,
    paginatedCertificates,
    totalCertPages,
    deletedCertificateCount,
    revokedCertificateCount,
    certificateDraftIsRevoked,
    certificateDraftIsDeleted,
    revokeTarget,
    setRevokeTarget,
    revokeReason,
    setRevokeReason,
    confirmRevoke,
    reinstateCertificate,
    deleteCertificate,
    restoreCertificate,
    uploadCertificatePdf,
    deleteCertificatePdf,
  } = props;

  return (
            <div className="space-y-4">
              {/* Issue / Edit Certificate Modal */}
              {certificateDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">
                          {certificates.some(
                            (certificate) =>
                              certificate.id === certificateDraft.id.trim().toUpperCase(),
                          )
                            ? "Edit Certificate Record"
                            : "Issue New Certificate"}
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Recording a certificate makes it verifiable at /verify/&lt;id&gt;. The printed
                          PDF is still generated separately.
                        </p>
                        {certificateDraftIsDeleted && (
                          <p className="mt-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            This record is deleted and does not verify. Saving will restore it.
                          </p>
                        )}
                        {!certificateDraftIsDeleted && certificateDraftIsRevoked && (
                          <p className="mt-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            This record is revoked. Saving edits will not make it valid again — use
                            Reinstate for that.
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => setCertificateDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Certificate ID *
                          </label>
                          <Input
                            placeholder="KV-FEL-2026-0001"
                            value={certificateDraft.id}
                            spellCheck={false}
                            className="font-mono uppercase"
                            onChange={(event) => {
                              const id = event.target.value;
                              const derived = certificateTypeFromId(id);
                              setCertificateDraft({
                                ...certificateDraft,
                                id,
                                ...(derived ? { type: derived } : {}),
                              });
                            }}
                          />
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Must use the prefix for its type:{" "}
                            <span className="font-mono">
                              KV-{CERTIFICATE_TYPE_PREFIXES[certificateDraft.type]}-YYYY-NNNN
                            </span>
                          </p>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Certificate Type *
                          </label>
                          <Select
                            value={certificateDraft.type}
                            onValueChange={(value) => {
                              const type = value as CertificateType;
                              setCertificateDraft({
                                ...certificateDraft,
                                type,
                                id: retypeCertificateId(
                                  certificateDraft.id,
                                  CERTIFICATE_TYPE_PREFIXES[type],
                                ),
                              });
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              {(Object.keys(CERTIFICATE_TYPE_LABELS) as CertificateType[]).map((type) => (
                                <SelectItem key={type} value={type}>
                                  {CERTIFICATE_TYPE_LABELS[type]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">
                          Recipient Name *
                        </label>
                        <Input
                          placeholder="As printed on the certificate"
                          value={certificateDraft.recipientName}
                          onChange={(event) =>
                            setCertificateDraft({
                              ...certificateDraft,
                              recipientName: event.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Programme
                          </label>
                          <Input
                            placeholder="e.g. Kavi Fellows · Cohort 04"
                            value={certificateDraft.programme}
                            onChange={(event) =>
                              setCertificateDraft({
                                ...certificateDraft,
                                programme: event.target.value,
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Role
                          </label>
                          <Input
                            placeholder="e.g. Software Engineering Intern"
                            value={certificateDraft.role}
                            onChange={(event) =>
                              setCertificateDraft({ ...certificateDraft, role: event.target.value })
                            }
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Start Date
                          </label>
                          <Input
                            type="date"
                            value={certificateDraft.startDate}
                            onChange={(event) =>
                              setCertificateDraft({
                                ...certificateDraft,
                                startDate: event.target.value,
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            End Date
                          </label>
                          <Input
                            type="date"
                            value={certificateDraft.endDate}
                            onChange={(event) =>
                              setCertificateDraft({
                                ...certificateDraft,
                                endDate: event.target.value,
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Issued On *
                          </label>
                          <Input
                            type="date"
                            value={certificateDraft.issuedOn}
                            onChange={(event) =>
                              setCertificateDraft({
                                ...certificateDraft,
                                issuedOn: event.target.value,
                              })
                            }
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">
                          Summary
                        </label>
                        <textarea
                          className="flex min-h-[70px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder="Optional note shown on the verification page."
                          rows={3}
                          value={certificateDraft.summary}
                          onChange={(event) =>
                            setCertificateDraft({
                              ...certificateDraft,
                              summary: event.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    {certificateError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{certificateError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                      <Button variant="outline" onClick={() => setCertificateDraft(null)}>
                        Cancel
                      </Button>
                      <Button
                        onClick={saveCertificate}
                        disabled={savingCertificate}
                        className="font-semibold"
                      >
                        {savingCertificate ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Save Certificate
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Revoke Confirmation Modal */}
              {revokeTarget && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                  <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
                    <div className="mb-4 flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                        <Ban className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-foreground">Revoke certificate</h2>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          <span className="font-mono font-semibold text-foreground">{revokeTarget.id}</span>{" "}
                          will show as invalid on the public verification page, and the recipient
                          name will be hidden.
                        </p>
                      </div>
                    </div>

                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      Reason (recorded internally)
                    </label>
                    <Input
                      placeholder="e.g. Issued in error"
                      value={revokeReason}
                      onChange={(event) => setRevokeReason(event.target.value)}
                    />

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setRevokeTarget(null);
                          setRevokeReason("");
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={confirmRevoke}
                        className="bg-destructive font-semibold text-destructive-foreground hover:bg-destructive/90"
                      >
                        <Ban className="mr-2 h-4 w-4" /> Revoke
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Search & Filter Toolbar */}
              <AdminToolbar
                searchQuery={certificateQuery}
                onSearchChange={setCertificateQuery}
                searchPlaceholder="Search by ID, recipient, or programme..."
                filters={
                  <>
                    <Select value={certificateStatusFilter} onValueChange={setCertificateStatusFilter}>
                      <SelectTrigger className="h-10 w-[150px] sm:w-[175px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="issued">Issued only</SelectItem>
                        <SelectItem value="revoked">
                          Revoked only{revokedCertificateCount ? ` (${revokedCertificateCount})` : ""}
                        </SelectItem>
                        <SelectItem value="deleted">
                          Deleted only{deletedCertificateCount ? ` (${deletedCertificateCount})` : ""}
                        </SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={String(certPageSize)}
                      onValueChange={(v) => {
                        setCertPageSize(Number(v));
                        setCertPage(1);
                      }}
                    >
                      <SelectTrigger className="h-10 w-[80px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                        <SelectValue placeholder="10" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                  </>
                }
              />

              {/* Certificates Table Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60 border-b border-slate-200 dark:border-slate-800/80">
                    <TableRow className="border-slate-200 dark:border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[32%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Certificate</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Recipient</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Issued</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">PDF</TableHead>
                      <TableHead className="whitespace-nowrap pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedCertificates.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-500 dark:text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Award className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                            <p className="font-medium text-slate-900 dark:text-white">
                              {certificates.length === 0
                                ? "No certificates recorded yet"
                                : "No certificates match your criteria"}
                            </p>
                            <p className="text-xs text-slate-500">
                              {certificates.length === 0
                                ? "Click Issue Certificate in the top right to create one."
                                : "Try clearing your search query or filters."}
                            </p>
                            {(certificateQuery || certificateStatusFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
                                onClick={() => {
                                  setCertificateQuery("");
                                  setCertificateStatusFilter("all");
                                }}
                              >
                                Clear all filters
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedCertificates.map((certificate) => (
                        <TableRow key={certificate.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                          <TableCell className="pl-6 py-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className={cn(
                                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 shadow-sm",
                                  certificate.status === "revoked"
                                    ? "bg-rose-500/10 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 ring-rose-500/20 dark:ring-rose-500/25"
                                    : "bg-indigo-500/10 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20 dark:ring-indigo-500/25",
                                )}
                              >
                                <Award className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-white">
                                  {certificate.id}
                                </p>
                                <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {certificate.title}
                                  {certificate.programme ? ` · ${certificate.programme}` : ""}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{certificate.recipient}</p>
                            {certificate.role && (
                              <p className="text-xs text-slate-500 dark:text-slate-400">{certificate.role}</p>
                            )}
                          </TableCell>
                          <TableCell className="py-4 whitespace-nowrap">
                            <span className="text-xs text-slate-700 dark:text-slate-200">
                              {formatCertificateDate(certificate.issuedOn)}
                            </span>
                            {(certificate.startDate || certificate.endDate) && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {formatCertificatePeriod(certificate.startDate, certificate.endDate)}
                              </p>
                            )}
                          </TableCell>
                          <TableCell className="py-4">
                            {certificate.deletedAt ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500" />
                                  Deleted
                                </span>
                                <p className="text-[11px] text-slate-500">
                                  {formatCertificateDate(certificate.deletedAt.slice(0, 10))}
                                </p>
                              </div>
                            ) : certificate.status === "revoked" ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                                  <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400 shadow-sm shadow-rose-500/40 dark:shadow-rose-400/50" />
                                  Revoked
                                </span>
                                {certificate.revokedOn && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {formatCertificateDate(certificate.revokedOn)}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-500/40 dark:shadow-emerald-400/50" />
                                Issued
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="py-4">
                            {certificate.hasPdf ? (
                              <div className="space-y-0.5">
                                <a
                                  href={`/api/certificates/${encodeURIComponent(certificate.id)}/pdf`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline"
                                  title="Download the stored PDF"
                                >
                                  <FileText className="h-3.5 w-3.5" /> {formatFileSize(certificate.pdfSize)}
                                </a>
                                {certificate.pdfUploadedAt && (
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                    {formatCertificateDate(certificate.pdfUploadedAt.slice(0, 10))}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/30 px-2.5 py-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                None
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="pr-6 py-4 text-right">
                            <div className="flex justify-end gap-1 whitespace-nowrap">
                              {!certificate.deletedAt && (
                                <button
                                  type="button"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="Open the public verification page"
                                  aria-label={`Open the verification page for ${certificate.id}`}
                                  onClick={() =>
                                    window.open(
                                      `/verify/${encodeURIComponent(certificate.id)}`,
                                      "_blank",
                                      "noopener",
                                    )
                                  }
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Edit this record"
                                aria-label={`Edit ${certificate.id}`}
                                onClick={() => {
                                  setCertificateError("");
                                  setCertificateDraft({
                                    id: certificate.id,
                                    service: certificate.service,
                                    type: certificate.type,
                                    recipientName: certificate.recipient,
                                    programme: certificate.programme ?? "",
                                    role: certificate.role ?? "",
                                    startDate: certificate.startDate ?? "",
                                    endDate: certificate.endDate ?? "",
                                    issuedOn: certificate.issuedOn,
                                    summary: certificate.summary ?? "",
                                  });
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title={certificate.hasPdf ? "Replace the stored PDF" : "Attach the generated PDF"}
                                aria-label={`${certificate.hasPdf ? "Replace" : "Attach"} PDF for ${certificate.id}`}
                                onClick={() => uploadCertificatePdf(certificate)}
                              >
                                <Upload className="h-4 w-4" />
                              </button>
                              {certificate.hasPdf && (
                                <button
                                  type="button"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="Remove the stored PDF"
                                  aria-label={`Remove PDF for ${certificate.id}`}
                                  onClick={() => deleteCertificatePdf(certificate)}
                                >
                                  <FileX className="h-4 w-4" />
                                </button>
                              )}
                              {certificate.deletedAt ? (
                                <button
                                  type="button"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                                  title="Restore this certificate"
                                  aria-label={`Restore ${certificate.id}`}
                                  onClick={() => restoreCertificate(certificate)}
                                >
                                  <RotateCcw className="h-4 w-4" />
                                </button>
                              ) : (
                                <>
                                  {certificate.status === "revoked" ? (
                                    <button
                                      type="button"
                                      className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                                      title="Make this certificate valid again"
                                      onClick={() => reinstateCertificate(certificate)}
                                    >
                                      <RotateCcw className="h-3.5 w-3.5" /> Reinstate
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                      title="Revoke this certificate"
                                      aria-label={`Revoke ${certificate.id}`}
                                      onClick={() => {
                                        setRevokeReason("");
                                        setRevokeTarget(certificate);
                                      }}
                                    >
                                      <Ban className="h-4 w-4" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                    title="Delete this record (recoverable)"
                                    aria-label={`Delete ${certificate.id}`}
                                    onClick={() => deleteCertificate(certificate)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                {/* Pagination Footer */}
                <AdminPagination
                  currentPage={certPage}
                  totalPages={totalCertPages}
                  totalItems={filteredCertificates.length}
                  pageSize={certPageSize}
                  onPageChange={setCertPage}
                  entityName="certificates"
                />
              </div>

              {revokedCertificateCount > 0 && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Revoked certificates still resolve on the verification page, but they show as
                  invalid and hide the recipient name. Reinstate one to make it valid again.
                </p>
              )}

              {deletedCertificateCount > 0 && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {deletedCertificateCount} deleted{" "}
                  {deletedCertificateCount === 1 ? "record is" : "records are"} hidden from this
                  view and no longer verify. Choose “Deleted only” to restore one.
                </p>
              )}
            </div>
  );
}
