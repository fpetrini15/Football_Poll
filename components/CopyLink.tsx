"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <code className="block min-w-0 flex-1 break-all rounded-md bg-paper-dark px-3 py-2 text-sm">
        {url}
      </code>
      <button
        type="button"
        onClick={() => void copy()}
        className="rounded-md bg-forest px-4 py-2 text-base text-white hover:bg-forest-2"
      >
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}
