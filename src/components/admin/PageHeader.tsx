"use client";

import Link from "next/link";

interface Props {
  title: string;
  action?: { label: string; href: string };
}

export default function PageHeader({ title, action }: Props) {
  return (
    <div className="mb-6 flex items-center justify-between">
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      {action && (
        <Link
          href={action.href}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
