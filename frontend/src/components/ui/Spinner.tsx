import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={clsx('flex items-center justify-center p-8', className)}>
      <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
    </div>
  );
}
