import { AlertTriangle } from 'lucide-react';
import { getApiErrorMessage } from '@/lib/api-client';

export function ErrorMessage({ error }: { error: unknown }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <span>{getApiErrorMessage(error)}</span>
    </div>
  );
}
