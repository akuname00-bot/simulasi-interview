// File: src/app/admin/page.js
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AdminIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/dashboard');
  }, [router]);

  return (
    <div className="py-20 flex justify-center">
      <Loader2 className="w-7 h-7 animate-spin text-neutral-400" />
    </div>
  );
}