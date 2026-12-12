"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

type Props = {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "ghost";
};

export function SubmitButton({ children, pendingText, variant = "primary" }: Props) {
  const { pending } = useFormStatus();
  const styles =
    variant === "primary"
      ? "bg-foreground text-background px-4 py-2 font-medium"
      : "border border-foreground/20 px-2 py-1 text-xs hover:bg-foreground/5";

  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded-lg transition-opacity disabled:opacity-60 ${styles}`}
    >
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
