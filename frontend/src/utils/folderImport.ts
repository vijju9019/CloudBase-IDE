export interface EncodedImportFile {
  path: string;
  contentBase64: string;
}

const IGNORED_DIRS = new Set(['node_modules', '.git', '__pycache__', '.venv', 'dist', '.next']);

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Reads a FileList from an HTML folder picker (<input webkitdirectory>) and prepares
 * normalized paths + base64 payloads, excluding heavy generated directories.
 */
export async function prepareFolderImport(
  fileList: FileList,
  stripRootFolder: boolean
): Promise<{ folderName: string; files: EncodedImportFile[] }> {
  const rawFiles = Array.from(fileList);
  let folderName = 'imported-project';
  const files: EncodedImportFile[] = [];

  for (const file of rawFiles) {
    const relRaw = (file.webkitRelativePath || file.name).replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = relRaw.split('/').filter(Boolean);
    if (parts.length === 0) continue;

    if (parts.length > 1 && folderName === 'imported-project') {
      folderName = parts[0];
    }

    if (parts.some((seg) => IGNORED_DIRS.has(seg))) {
      continue;
    }

    // Cap single file size at 5MB to keep local workspace responsive
    if (file.size > 5 * 1024 * 1024) {
      continue;
    }

    const targetParts = stripRootFolder && parts.length > 1 ? parts.slice(1) : parts;
    const relPath = targetParts.join('/');
    if (!relPath) continue;

    const buffer = await file.arrayBuffer();
    files.push({
      path: relPath,
      contentBase64: arrayBufferToBase64(buffer)
    });
  }

  return { folderName, files };
}
