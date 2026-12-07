import { DISC_PROFILES } from '../data/discData';
import type { AssessmentRecord } from '../types/disc';
import { getScoreCategory, getTodayIsoDate } from './discEngine';

export const DEFAULT_DRIVE_FOLDER_ID = '1G6Wk0qCRXxQEi7mcpb458GenATM5dkJO';
export const DEFAULT_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1G6Wk0qCRXxQEi7mcpb458GenATM5dkJO?hl=ID';

export const DRIVE_DB_FILENAME = 'disc_assessment_database.json';

export interface DriveDatabasePayload {
  version: number;
  updatedAt: string;
  folderId: string;
  records: AssessmentRecord[];
}

export interface DriveLoadResult {
  folderId: string;
  folderName: string;
  fileId: string | null;
  records: AssessmentRecord[];
  updatedAt: string | null;
  fileExists: boolean;
}

export interface DriveSaveResult {
  fileId: string;
  fileName: string;
  updatedAt: string;
}

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Sesi akses Google Drive telah berakhir. Silakan masuk kembali.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

async function handleDriveResponse(res: Response): Promise<Response> {
  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }
  if (!res.ok) {
    let details = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        details = errJson.error.message;
      }
    } catch {
      // ignore parse error
    }
    throw new Error(`Permintaan Google Drive gagal: ${details}`);
  }
  return res;
}

export async function fetchDriveFolderMeta(
  accessToken: string,
  folderId: string = DEFAULT_DRIVE_FOLDER_ID
): Promise<{ id: string; name: string; webViewLink?: string }> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    folderId
  )}?fields=id,name,webViewLink&supportsAllDrives=true`;
  const res = await handleDriveResponse(
    await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );
  return res.json();
}

async function findFileInFolder(
  accessToken: string,
  folderId: string,
  fileName: string
): Promise<{ id: string; name: string; modifiedTime?: string } | null> {
  const escapedName = fileName.replace(/'/g, "\\'");
  const q = `name = '${escapedName}' and '${folderId}' in parents and trashed = false`;
  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,modifiedTime)',
    pageSize: '1',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });

  const res = await handleDriveResponse(
    await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );
  const data = await res.json();
  if (Array.isArray(data.files) && data.files.length > 0) {
    return data.files[0];
  }
  return null;
}

export async function loadRecordsFromDrive(
  accessToken: string,
  folderId: string = DEFAULT_DRIVE_FOLDER_ID
): Promise<DriveLoadResult> {
  const folderMeta = await fetchDriveFolderMeta(accessToken, folderId);
  const existingFile = await findFileInFolder(accessToken, folderId, DRIVE_DB_FILENAME);

  if (!existingFile) {
    return {
      folderId,
      folderName: folderMeta.name || 'Folder Database DISC',
      fileId: null,
      records: [],
      updatedAt: null,
      fileExists: false,
    };
  }

  const downloadUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    existingFile.id
  )}?alt=media&supportsAllDrives=true`;

  const fileRes = await handleDriveResponse(
    await fetch(downloadUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );

  const parsed = (await fileRes.json()) as Partial<DriveDatabasePayload> | AssessmentRecord[];

  let records: AssessmentRecord[] = [];
  let updatedAt: string | null = existingFile.modifiedTime || null;

  if (Array.isArray(parsed)) {
    records = parsed;
  } else if (parsed && Array.isArray(parsed.records)) {
    records = parsed.records;
    if (typeof parsed.updatedAt === 'string') {
      updatedAt = parsed.updatedAt;
    }
  }

  return {
    folderId,
    folderName: folderMeta.name || 'Folder Database DISC',
    fileId: existingFile.id,
    records,
    updatedAt,
    fileExists: true,
  };
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  content: string,
  mimeType: string
): { body: string; boundary: string } {
  const boundary = `disc_db_boundary_${Date.now()}`;
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    `Content-Type: ${mimeType}; charset=UTF-8`,
    '',
    content,
    `--${boundary}--`,
  ].join('\r\n');
  return { body, boundary };
}

export async function saveRecordsToDrive(
  accessToken: string,
  records: AssessmentRecord[],
  knownFileId?: string | null,
  folderId: string = DEFAULT_DRIVE_FOLDER_ID
): Promise<DriveSaveResult> {
  const updatedAt = new Date().toISOString();
  const payload: DriveDatabasePayload = {
    version: 1,
    updatedAt,
    folderId,
    records,
  };
  const jsonText = JSON.stringify(payload, null, 2);

  let targetFileId = knownFileId || null;
  if (!targetFileId) {
    const existing = await findFileInFolder(accessToken, folderId, DRIVE_DB_FILENAME);
    targetFileId = existing?.id || null;
  }

  if (targetFileId) {
    // Update existing database file content in place
    const url = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
      targetFileId
    )}?uploadType=media&supportsAllDrives=true&fields=id,name,modifiedTime`;
    const res = await handleDriveResponse(
      await fetch(url, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: jsonText,
      })
    );
    const saved = await res.json();
    return {
      fileId: saved.id,
      fileName: saved.name || DRIVE_DB_FILENAME,
      updatedAt,
    };
  }

  // Create new database file directly inside the target Google Drive folder
  const { body, boundary } = buildMultipartBody(
    {
      name: DRIVE_DB_FILENAME,
      mimeType: 'application/json',
      parents: [folderId],
    },
    jsonText,
    'application/json'
  );

  const res = await handleDriveResponse(
    await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,modifiedTime',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }
    )
  );
  const created = await res.json();
  return {
    fileId: created.id,
    fileName: created.name || DRIVE_DB_FILENAME,
    updatedAt,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvString(records: AssessmentRecord[]): string {
  const questionHeaders = Array.from({ length: 32 }, (_, i) => `Q${i + 1}`);
  const headers = [
    'No',
    'ID',
    'Timestamp',
    'Nama Lengkap',
    'Jabatan/Divisi/Instansi',
    'Tanggal Asesmen',
    'Skor D',
    'Skor I',
    'Skor S',
    'Skor C',
    'Kategori D',
    'Kategori I',
    'Kategori S',
    'Kategori C',
    'Tipe Profil',
    'Arketipe Profil',
    ...questionHeaders,
  ];

  const rows = records.map((rec, index) => {
    const insight = DISC_PROFILES[rec.profileType];
    const qValues = Array.from({ length: 32 }, (_, i) => rec.answers[i + 1] ?? '');
    return [
      index + 1,
      rec.id,
      rec.timestamp,
      rec.participantName,
      rec.roleDepartment || '',
      rec.assessmentDate,
      rec.scores.D,
      rec.scores.I,
      rec.scores.S,
      rec.scores.C,
      getScoreCategory(rec.scores.D),
      getScoreCategory(rec.scores.I),
      getScoreCategory(rec.scores.S),
      getScoreCategory(rec.scores.C),
      rec.profileType,
      insight.archetype,
      ...qValues,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export async function uploadCsvSnapshotToDrive(
  accessToken: string,
  records: AssessmentRecord[],
  folderId: string = DEFAULT_DRIVE_FOLDER_ID
): Promise<DriveSaveResult> {
  const fileName = `Rekap_Asesmen_DISC_${getTodayIsoDate()}.csv`;
  const csvContent = buildCsvString(records);
  const existing = await findFileInFolder(accessToken, folderId, fileName);
  const updatedAt = new Date().toISOString();

  if (existing) {
    const url = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
      existing.id
    )}?uploadType=media&supportsAllDrives=true&fields=id,name,modifiedTime`;
    const res = await handleDriveResponse(
      await fetch(url, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'text/csv; charset=UTF-8',
        },
        body: csvContent,
      })
    );
    const saved = await res.json();
    return { fileId: saved.id, fileName: saved.name || fileName, updatedAt };
  }

  const { body, boundary } = buildMultipartBody(
    {
      name: fileName,
      mimeType: 'text/csv',
      parents: [folderId],
    },
    csvContent,
    'text/csv'
  );

  const res = await handleDriveResponse(
    await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,modifiedTime',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }
    )
  );
  const created = await res.json();
  return { fileId: created.id, fileName: created.name || fileName, updatedAt };
}
