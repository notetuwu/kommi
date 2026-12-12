import type { CommissionDetail, Showcase } from '../../shared/types'
import { ApiError } from './http'

export const questionImageUrl = (key: string) => `/api/public/question-image/${key}`
export const linkIconUrl = (key: string) => `/api/public/link-icon/${key}`
export const workUrl = (id: number, size: 'thumb' | 'full' = 'full') => `/api/public/works/${id}/image?size=${size}`
export const attachmentUrl = (id: number, size: 'thumb' | 'full' = 'full') =>
  `/api/admin/attachments/${id}?size=${size}`
export const attachmentDownloadUrl = (id: number) => `/api/admin/attachments/${id}?download=1`
export const adminUpdateImageUrl = (id: number, size: 'thumb' | 'full') => `/api/admin/update-images/${id}?size=${size}`
export const adminUpdateImageDownloadUrl = (id: number) => `/api/admin/update-images/${id}?download=1`
export const clientUpdateImageUrl = (code: string, id: number, size: 'thumb' | 'full') =>
  `/api/public/track/${encodeURIComponent(code)}/update-images/${id}?size=${size}`
export const adminFileUrl = (id: number) => `/api/admin/files/${id}`
export const adminUpdateMediaUrl = (id: number) => `/api/admin/update-media/${id}`
export const showcaseMediaUrl = (id: number) => `/api/public/showcase-media/${id}`
export const clientUpdateMediaUrl = (code: string, id: number) =>
  `/api/public/track/${encodeURIComponent(code)}/media/${id}`
export const clientFileUrl = (code: string, id: number) => `/api/public/track/${encodeURIComponent(code)}/files/${id}`

export const streamPreviewUrl = (token: string, id: number) => `/api/public/stream/${token}/preview/${id}`
export const incomeExportUrl = (year: number) => `/api/admin/income/export?year=${year}`
export const BADGE_PATH = '/api/public/badge.svg'

export const MAX_FILE_BYTES = import.meta.env.DEV ? Number.POSITIVE_INFINITY : 500 * 1024 * 1024

/** Sends one file as the raw request body, reporting progress from 0 to 1. fetch cannot report upload progress. */
function sendRaw<Answer = CommissionDetail>(
  address: string,
  file: File,
  onProgress: (fraction: number) => void,
): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.open('POST', address)
    xhr.setRequestHeader('Content-Type', 'application/octet-stream')
    xhr.responseType = 'json'
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total)
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as Answer)
      else reject(new ApiError(xhr.status, xhr.response?.error ?? 'The upload failed.'))
    }

    xhr.onerror = () => reject(new ApiError(0, 'The upload was interrupted. Check your connection and try again.'))
    xhr.send(file)
  })
}

/** Adds a sound or video piece to the gallery; with `tab`, into that tab. */
export const uploadShowcaseMedia = (
  file: File,
  { title, tab }: { title: string; tab: number | null },
  onProgress: (fraction: number) => void,
) => {
  const query = new URLSearchParams({ title, tab: tab === null ? '' : String(tab) })

  return sendRaw<Showcase>(`/api/admin/showcase-media?${query}`, file, onProgress)
}

/** Uploads one finished file. */
export const uploadFinishedFile = (id: number, file: File, onProgress: (fraction: number) => void) =>
  sendRaw(`/api/admin/commissions/${id}/files?name=${encodeURIComponent(file.name)}`, file, onProgress)

/** Posts an update with a sound or video file, and its message. */
export function uploadUpdateMedia(
  id: number,
  file: File,
  { message, approval }: { message: string; approval: boolean },
  onProgress: (fraction: number) => void,
) {
  const query = new URLSearchParams({ name: file.name, message, approval: approval ? '1' : '' })
  return sendRaw(`/api/admin/commissions/${id}/media?${query}`, file, onProgress)
}
