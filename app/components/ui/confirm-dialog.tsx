"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, HelpCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type ConfirmTone = "default" | "danger";

export type ConfirmDialogOptions = {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
};

export type PromptDialogOptions = ConfirmDialogOptions & {
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  multiline?: boolean;
  requiredValue?: string;
  requiredHint?: string;
};

type DialogRequest =
  | {
      kind: "confirm";
      options: ConfirmDialogOptions;
      resolve: (confirmed: boolean) => void;
    }
  | {
      kind: "prompt";
      options: PromptDialogOptions;
      resolve: (value: string | null) => void;
    };

let openDialog: ((request: DialogRequest) => void) | null = null;

function fallbackMessage(options: ConfirmDialogOptions) {
  const description =
    typeof options.description === "string" ? options.description.trim() : "";
  return description ? `${options.title}\n\n${description}` : options.title;
}

/**
 * Opens the app confirmation modal. Safe to call from anywhere on the client.
 * Falls back to the native browser dialog only if the provider is not mounted.
 */
export function confirmDialog(options: ConfirmDialogOptions): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (!openDialog) return Promise.resolve(window.confirm(fallbackMessage(options)));
  return new Promise<boolean>((resolve) => {
    openDialog?.({ kind: "confirm", options, resolve });
  });
}

/**
 * Opens the app prompt modal. Returns the entered string, or null when cancelled.
 */
export function promptDialog(options: PromptDialogOptions): Promise<string | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!openDialog) {
    return Promise.resolve(
      window.prompt(fallbackMessage(options), options.defaultValue ?? ""),
    );
  }
  return new Promise<string | null>((resolve) => {
    openDialog?.({ kind: "prompt", options, resolve });
  });
}

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<DialogRequest | null>(null);
  const [inputValue, setInputValue] = useState("");
  const activeRequest = useRef<DialogRequest | null>(null);

  const settle = useCallback(
    (requestToSettle: DialogRequest, confirmed: boolean) => {
      if (requestToSettle.kind === "confirm") {
        requestToSettle.resolve(confirmed);
      } else {
        requestToSettle.resolve(confirmed ? inputValue.trim() : null);
      }
    },
    [inputValue],
  );

  const close = useCallback(
    (confirmed: boolean) => {
      const current = activeRequest.current;
      if (!current) return;
      activeRequest.current = null;
      setRequest(null);
      settle(current, confirmed);
    },
    [settle],
  );

  const handleRequest = useCallback((next: DialogRequest) => {
    const previous = activeRequest.current;
    if (previous) {
      if (previous.kind === "confirm") previous.resolve(false);
      else previous.resolve(null);
    }
    activeRequest.current = next;
    setInputValue(next.kind === "prompt" ? (next.options.defaultValue ?? "") : "");
    setRequest(next);
  }, []);

  useEffect(() => {
    openDialog = handleRequest;
    return () => {
      if (openDialog === handleRequest) openDialog = null;
    };
  }, [handleRequest]);

  useEffect(() => {
    if (!request) return;
    return () => {
      const current = activeRequest.current;
      if (current !== request) return;
      activeRequest.current = null;
      if (current.kind === "confirm") current.resolve(false);
      else current.resolve(null);
    };
  }, [request]);

  const options = request?.options;
  const tone = options?.tone ?? "danger";
  const isPrompt = request?.kind === "prompt";
  const promptOptions = isPrompt ? (request.options as PromptDialogOptions) : null;
  const requiredValue = promptOptions?.requiredValue;
  const inputInvalid =
    Boolean(requiredValue) && inputValue.trim() !== requiredValue;
  const inputEmpty = isPrompt && inputValue.trim().length === 0;

  const handleOpenChange = (open: boolean) => {
    if (!open) close(false);
  };

  const handleConfirm = () => {
    if (isPrompt && (inputEmpty || inputInvalid)) return;
    close(true);
  };

  return (
    <>
      {children}
      <Dialog open={Boolean(request)} onOpenChange={handleOpenChange}>
        <DialogContent
          showClose={false}
          className="w-[calc(100%-2rem)] max-w-md gap-0 overflow-hidden border-border bg-card p-0 text-card-foreground shadow-2xl"
          onEscapeKeyDown={(event) => {
            event.preventDefault();
            close(false);
          }}
        >
          <div className="flex gap-4 p-6">
            <div
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                tone === "danger"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-primary/10 text-primary",
              )}
            >
              {tone === "danger" ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <HelpCircle className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <DialogHeader>
                <DialogTitle className="text-left text-base leading-6">
                  {options?.title}
                </DialogTitle>
              </DialogHeader>
              {options?.description ? (
                <DialogDescription className="mt-2 text-left text-sm leading-relaxed">
                  {options.description}
                </DialogDescription>
              ) : (
                <DialogDescription className="sr-only">
                  {options?.title}
                </DialogDescription>
              )}

              {isPrompt && promptOptions && (
                <div className="mt-4 space-y-2">
                  {promptOptions.label && (
                    <label
                      htmlFor="confirm-dialog-input"
                      className="block text-xs font-medium text-foreground"
                    >
                      {promptOptions.label}
                    </label>
                  )}
                  {promptOptions.multiline ? (
                    <Textarea
                      id="confirm-dialog-input"
                      value={inputValue}
                      onChange={(event) => setInputValue(event.target.value)}
                      placeholder={promptOptions.placeholder}
                      autoFocus
                      rows={3}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                          event.preventDefault();
                          handleConfirm();
                        }
                      }}
                    />
                  ) : (
                    <Input
                      id="confirm-dialog-input"
                      value={inputValue}
                      onChange={(event) => setInputValue(event.target.value)}
                      placeholder={promptOptions.placeholder}
                      autoFocus
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          handleConfirm();
                        }
                      }}
                    />
                  )}
                  {requiredValue && (
                    <p className="text-[11px] text-muted-foreground">
                      {promptOptions.requiredHint ?? `Type “${requiredValue}” to confirm.`}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2 border-t border-border bg-muted/30 px-6 py-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => close(false)}
              autoFocus={!isPrompt && tone === "danger"}
            >
              {options?.cancelLabel ?? "Cancel"}
            </Button>
            <Button
              type="button"
              variant={tone === "danger" ? "destructive" : "default"}
              onClick={handleConfirm}
              disabled={isPrompt && (inputEmpty || inputInvalid)}
              autoFocus={!isPrompt && tone !== "danger"}
            >
              {options?.confirmLabel ?? (tone === "danger" ? "Delete" : "Confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
