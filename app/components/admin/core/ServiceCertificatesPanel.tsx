"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { CertificatesSection } from "@/components/admin/core/CertificatesSection";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import {
  formatFileSize,
  type AdminCertificate,
  type CertificateDraft,
} from "@/lib/certificates";
import type { PortfolioService } from "@/lib/portfolio";

const friendlyCertificateError = (raw: string): string => {
  if (/must match \/\^KV-/.test(raw)) return "Certificate ID must look like KV-FEL-2026-0001.";
  if (/must be a valid ISO 8601 date/.test(raw)) {
    return "That date does not exist. Check the day and month.";
  }
  if (/must be one of the following values/.test(raw)) {
    return "Choose one of the five certificate types.";
  }
  if (/must be a string|should not be empty/.test(raw)) {
    return "Fill in the required fields before saving.";
  }
  return raw;
};

const emptyDraft = (service: PortfolioService): CertificateDraft => ({
  service,
  id: "",
  type: "fellowship",
  recipientName: "",
  programme: "",
  role: "",
  startDate: "",
  endDate: "",
  issuedOn: new Date().toISOString().slice(0, 10),
  summary: "",
});

export function ServiceCertificatesPanel({ service }: { service: PortfolioService }) {
  const [certificates, setCertificates] = useState<AdminCertificate[]>([]);
  const [certificateDraft, setCertificateDraft] = useState<CertificateDraft | null>(null);
  const [savingCertificate, setSavingCertificate] = useState(false);
  const [certificateError, setCertificateError] = useState("");
  const [certificateQuery, setCertificateQuery] = useState("");
  const [certificateStatusFilter, setCertificateStatusFilter] = useState("all");
  const [certPage, setCertPage] = useState(1);
  const [certPageSize, setCertPageSize] = useState(10);
  const [revokeTarget, setRevokeTarget] = useState<AdminCertificate | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetch(
        `/api/certificates?includeDeleted=true&service=${encodeURIComponent(service)}`,
        { credentials: "include", cache: "no-store" },
      );
      if (!res.ok) throw new Error("Could not load certificates");
      const data = (await res.json().catch(() => null)) as {
        certificates?: AdminCertificate[];
      } | null;
      setCertificates(data?.certificates ?? []);
    } catch {
      setError("Could not load certificates. Try again.");
    }
  }, [service]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const filteredCertificates = useMemo(() => {
    const query = certificateQuery.trim().toLowerCase();
    return certificates.filter((certificate) => {
      const matchesQuery =
        !query ||
        `${certificate.id} ${certificate.recipient} ${certificate.programme ?? ""} ${certificate.title}`
          .toLowerCase()
          .includes(query);
      const matchesStatus =
        certificateStatusFilter === "all"
          ? !certificate.deletedAt
          : certificateStatusFilter === "deleted"
            ? Boolean(certificate.deletedAt)
            : !certificate.deletedAt && certificate.status === certificateStatusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [certificates, certificateQuery, certificateStatusFilter]);

  const deletedCertificateCount = useMemo(
    () => certificates.filter((certificate) => certificate.deletedAt).length,
    [certificates],
  );
  const revokedCertificateCount = useMemo(
    () =>
      certificates.filter(
        (certificate) => !certificate.deletedAt && certificate.status === "revoked",
      ).length,
    [certificates],
  );

  const totalCertPages = Math.max(1, Math.ceil(filteredCertificates.length / certPageSize));
  const paginatedCertificates = useMemo(() => {
    const start = (certPage - 1) * certPageSize;
    return filteredCertificates.slice(start, start + certPageSize);
  }, [filteredCertificates, certPage, certPageSize]);

  const certificateDraftIsRevoked = useMemo(() => {
    if (!certificateDraft) return false;
    const id = certificateDraft.id.trim().toUpperCase();
    return certificates.some(
      (certificate) => certificate.id === id && certificate.status === "revoked",
    );
  }, [certificates, certificateDraft]);

  const certificateDraftIsDeleted = useMemo(() => {
    if (!certificateDraft) return false;
    const id = certificateDraft.id.trim().toUpperCase();
    return certificates.some(
      (certificate) => certificate.id === id && Boolean(certificate.deletedAt),
    );
  }, [certificates, certificateDraft]);

  const saveCertificate = async () => {
    if (!certificateDraft || savingCertificate) return;
    setSavingCertificate(true);
    setCertificateError("");
    setError("");
    setNotice("");

    const normalizedId = certificateDraft.id.trim().toUpperCase();
    const isEdit = certificates.some((certificate) => certificate.id === normalizedId);

    if (!/^KV-(FEL|VOL|INT|MEN|EXP)-\d{4}-\d{4}$/.test(normalizedId)) {
      setCertificateError("Certificate ID must look like KV-FEL-2026-0001.");
      setSavingCertificate(false);
      return;
    }
    if (!certificateDraft.recipientName.trim()) {
      setCertificateError("Recipient name is required.");
      setSavingCertificate(false);
      return;
    }
    if (!certificateDraft.issuedOn) {
      setCertificateError("Issue date is required.");
      setSavingCertificate(false);
      return;
    }

    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          service,
          id: normalizedId,
          type: certificateDraft.type,
          recipientName: certificateDraft.recipientName,
          programme: certificateDraft.programme,
          role: certificateDraft.role,
          startDate: certificateDraft.startDate || undefined,
          endDate: certificateDraft.endDate || undefined,
          issuedOn: certificateDraft.issuedOn,
          summary: certificateDraft.summary,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | { message?: string | string[]; error?: string }
        | null;

      if (!res.ok) {
        const raw = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
        setCertificateError(
          raw ? friendlyCertificateError(raw) : data?.error || "Failed to save certificate",
        );
        return;
      }

      setNotice(isEdit ? "Certificate record updated" : "Certificate issued and now verifiable");
      setCertificateDraft(null);
      await load();
    } catch {
      setCertificateError("Could not reach the server. Try again.");
    } finally {
      setSavingCertificate(false);
    }
  };

  const confirmRevoke = async () => {
    if (!revokeTarget) return;
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/certificates/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id: revokeTarget.id, reason: revokeReason }),
      });
      const data = (await res.json().catch(() => null)) as
        | { message?: string | string[] }
        | null;
      if (!res.ok) {
        const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
        setError(message ? friendlyCertificateError(message) : "Failed to revoke certificate");
        return;
      }
      setRevokeTarget(null);
      setRevokeReason("");
      setNotice(`${revokeTarget.id} revoked — public verification now shows it as invalid`);
      await load();
    } catch {
      setError("Could not reach the server. Try again.");
    }
  };

  const reinstateCertificate = async (certificate: AdminCertificate) => {
    const confirmed = await confirmDialog({
      title: "Reinstate certificate?",
      description: `Reinstate ${certificate.id}? Public verification will show it as valid again.`,
      confirmLabel: "Reinstate",
      tone: "default",
    });
    if (!confirmed) return;
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/certificates/reinstate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id: certificate.id }),
      });
      const data = (await res.json().catch(() => null)) as
        | { message?: string | string[] }
        | null;
      if (!res.ok) {
        const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
        setError(message ? friendlyCertificateError(message) : "Failed to reinstate certificate");
        return;
      }
      setNotice(`${certificate.id} reinstated — public verification is valid again`);
      await load();
    } catch {
      setError("Could not reach the server. Try again.");
    }
  };

  const deleteCertificate = async (certificate: AdminCertificate) => {
    const confirmed = await confirmDialog({
      title: "Delete certificate?",
      description: `Delete ${certificate.id}? It will stop verifying immediately. The record is kept and can be restored from the Deleted filter.`,
      confirmLabel: "Delete certificate",
      tone: "danger",
    });
    if (!confirmed) return;
    setError("");
    setNotice("");

    try {
      const res = await fetch(`/api/certificates?id=${encodeURIComponent(certificate.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json().catch(() => null)) as
        | { message?: string | string[] }
        | null;
      if (!res.ok) {
        const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
        setError(message ? friendlyCertificateError(message) : "Failed to delete certificate");
        return;
      }
      setNotice(`${certificate.id} deleted — restore it from the Deleted filter if needed`);
      await load();
    } catch {
      setError("Could not reach the server. Try again.");
    }
  };

  const restoreCertificate = async (certificate: AdminCertificate) => {
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/certificates/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id: certificate.id }),
      });
      const data = (await res.json().catch(() => null)) as
        | { message?: string | string[]; status?: string }
        | null;
      if (!res.ok) {
        const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
        setError(message ? friendlyCertificateError(message) : "Failed to restore certificate");
        return;
      }
      setNotice(`${certificate.id} restored — it verifies again as ${data?.status ?? "issued"}`);
      await load();
    } catch {
      setError("Could not reach the server. Try again.");
    }
  };

  const uploadCertificatePdf = (certificate: AdminCertificate) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,.pdf";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        setError("Only PDF files can be attached to a certificate.");
        return;
      }

      setError("");
      setNotice("");
      const form = new FormData();
      form.append("file", file);

      try {
        const res = await fetch(`/api/certificates/${encodeURIComponent(certificate.id)}/pdf`, {
          method: "POST",
          body: form,
          credentials: "include",
        });
        const data = (await res.json().catch(() => null)) as
          | { message?: string | string[]; pdfSize?: number }
          | null;
        if (!res.ok) {
          const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
          setError(message || "Failed to upload the certificate PDF");
          return;
        }
        setNotice(
          `PDF attached to ${certificate.id} (${formatFileSize(data?.pdfSize ?? file.size)})`,
        );
        await load();
      } catch {
        setError("Could not reach the server. Try again.");
      }
    };
    input.click();
  };

  const deleteCertificatePdf = async (certificate: AdminCertificate) => {
    const confirmed = await confirmDialog({
      title: "Remove certificate PDF?",
      description: `Remove the PDF attached to ${certificate.id}? The record stays and still verifies, but the document can no longer be downloaded.`,
      confirmLabel: "Remove PDF",
      tone: "danger",
    });
    if (!confirmed) return;
    setError("");
    setNotice("");

    try {
      const res = await fetch(`/api/certificates/${encodeURIComponent(certificate.id)}/pdf`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(data?.message || "Failed to remove the PDF");
        return;
      }
      setNotice(`PDF removed from ${certificate.id}`);
      await load();
    } catch {
      setError("Could not reach the server. Try again.");
    }
  };

  return (
    <div className="space-y-4">
      {notice && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      <div className="flex justify-end">
        <Button
          onClick={() => {
            setCertificateDraft(emptyDraft(service));
            setCertificateError("");
          }}
          className="flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" /> Issue Certificate
        </Button>
      </div>
      <CertificatesSection
        certificates={certificates}
        certificateDraft={certificateDraft}
        setCertificateDraft={setCertificateDraft}
        savingCertificate={savingCertificate}
        certificateError={certificateError}
        setCertificateError={setCertificateError}
        saveCertificate={saveCertificate}
        certificateQuery={certificateQuery}
        setCertificateQuery={(value) => {
          setCertificateQuery(value);
          setCertPage(1);
        }}
        certificateStatusFilter={certificateStatusFilter}
        setCertificateStatusFilter={(value) => {
          setCertificateStatusFilter(value);
          setCertPage(1);
        }}
        certPage={certPage}
        setCertPage={setCertPage}
        certPageSize={certPageSize}
        setCertPageSize={(value) => {
          setCertPageSize(value);
          setCertPage(1);
        }}
        filteredCertificates={filteredCertificates}
        paginatedCertificates={paginatedCertificates}
        totalCertPages={totalCertPages}
        deletedCertificateCount={deletedCertificateCount}
        revokedCertificateCount={revokedCertificateCount}
        certificateDraftIsRevoked={certificateDraftIsRevoked}
        certificateDraftIsDeleted={certificateDraftIsDeleted}
        revokeTarget={revokeTarget}
        setRevokeTarget={setRevokeTarget}
        revokeReason={revokeReason}
        setRevokeReason={setRevokeReason}
        confirmRevoke={confirmRevoke}
        reinstateCertificate={reinstateCertificate}
        deleteCertificate={deleteCertificate}
        restoreCertificate={restoreCertificate}
        uploadCertificatePdf={uploadCertificatePdf}
        deleteCertificatePdf={deleteCertificatePdf}
      />
    </div>
  );
}
