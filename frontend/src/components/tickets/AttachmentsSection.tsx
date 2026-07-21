import { useRef } from 'react';
import { Paperclip, Trash2, Download } from 'lucide-react';
import {
  useAttachments,
  useDeleteAttachment,
  useUploadAttachment,
} from '@/hooks/useAttachments';
import { attachmentsApi } from '@/api/attachments';
import { useToast } from '@/context/ToastContext';
import { getApiErrorMessage } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

export function AttachmentsSection({ ticketId }: { ticketId: number }) {
  const { data: attachments, isLoading } = useAttachments(ticketId);
  const uploadAttachment = useUploadAttachment(ticketId);
  const deleteAttachment = useDeleteAttachment(ticketId);
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadAttachment
      .mutateAsync(file)
      .then(() => showToast('File uploaded'))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => {
        if (fileInputRef.current) fileInputRef.current.value = '';
      });
  };

  const handleDownload = (attachmentId: number, filename: string) => {
    attachmentsApi
      .download(ticketId, attachmentId)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  const handleDelete = (attachmentId: number) => {
    deleteAttachment
      .mutateAsync(attachmentId)
      .then(() => showToast('Attachment deleted'))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  };

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Paperclip className="h-4 w-4" /> Attachments
        </h2>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => fileInputRef.current?.click()}
          isLoading={uploadAttachment.isPending}
        >
          Upload
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleUpload}
          accept="image/png,image/jpeg,application/pdf,text/plain"
        />
      </div>

      {isLoading ? (
        <Spinner />
      ) : attachments && attachments.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {attachments.map((attachment) => (
            <li
              key={attachment.id}
              className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm"
            >
              <span className="truncate text-slate-700">{attachment.filename}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(attachment.id, attachment.filename)}
                  className="text-slate-400 hover:text-brand-600"
                  aria-label="Download"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(attachment.id)}
                  className="text-slate-400 hover:text-red-600"
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">
          No attachments yet. Allowed: PNG, JPEG, PDF, TXT (max 10 MB).
        </p>
      )}
    </Card>
  );
}
