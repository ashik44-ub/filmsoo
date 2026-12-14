"use client";
import { useRouter } from "next/navigation";

export default function DeleteButton({
  url, label = "Delete", confirmText = "Are you sure?",
}: {
  url: string; label?: string; confirmText?: string;
}) {
  const router = useRouter();
  return (
    <button
      className="chip !text-red-400"
      onClick={async () => {
        if (!window.confirm(confirmText)) return;
        await fetch(url, { method: "DELETE" });
        router.refresh();
      }}
    >
      🗑️ {label}
    </button>
  );
}
