import React, { useRef, useState } from 'react';
import {
  Folder,
  FolderOpen,
  FolderUp,
  FileCode,
  FilePlus,
  FolderPlus,
  RefreshCw,
  Trash2,
  Edit2,
  ChevronRight,
  ChevronDown,
  Search,
  ChevronsDownUp
} from 'lucide-react';
import { FileNode } from '../../types';
import { useProjectStore } from '../../store/useProjectStore';
import { api } from '../../services/api';
import { prepareFolderImport } from '../../utils/folderImport';

interface FileTreeProps {
  nodes: FileNode[];
}

function collectFolderPaths(list: FileNode[]): string[] {
  const result: string[] = [];
  for (const item of list) {
    if (item.type === 'directory') {
      result.push(item.path);
      if (item.children) {
        result.push(...collectFolderPaths(item.children));
      }
    }
  }
  return result;
}

export const FileTree: React.FC<FileTreeProps> = ({ nodes }) => {
  const { currentProject, openTabs, openFile, refreshFileTree, activeTabPath } = useProjectStore();
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [isRootCollapsed, setIsRootCollapsed] = useState(false);
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [isImportingFolder, setIsImportingFolder] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const folderInputRef = useRef<HTMLInputElement>(null);

  const collapseAllFolders = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allPaths = collectFolderPaths(nodes);
    const next: Record<string, boolean> = {};
    for (const p of allPaths) {
      next[p] = true;
    }
    setCollapsedFolders(next);
  };

  const handleImportFolderToWorkspace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!currentProject || !fileList || fileList.length === 0) return;
    setIsImportingFolder(true);
    try {
      const { files } = await prepareFolderImport(fileList, false);
      if (files.length === 0) {
        alert('No supported files found in selected folder.');
        return;
      }
      await api.importFilesIntoProject(currentProject.id, files);
      await refreshFileTree();
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    } finally {
      setIsImportingFolder(false);
      e.target.value = '';
    }
  };

  const toggleFolder = (path: string) => {
    setCollapsedFolders((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const handleCreateItem = async (type: 'file' | 'directory') => {
    if (!currentProject || !newItemName.trim()) {
      setIsCreatingFile(false);
      setIsCreatingFolder(false);
      return;
    }

    try {
      await api.createFileOrFolder(currentProject.id, newItemName.trim(), type);
      setNewItemName('');
      setIsCreatingFile(false);
      setIsCreatingFolder(false);
      await refreshFileTree();
      if (type === 'file') {
        openFile(newItemName.trim(), newItemName.trim());
      }
    } catch (err: any) {
      alert(`Error creating ${type}: ${err.message}`);
    }
  };

  const handleDelete = async (e: React.MouseEvent, path: string) => {
    e.stopPropagation();
    if (!currentProject) return;
    if (confirm(`Are you sure you want to delete "${path}"?`)) {
      try {
        await api.deleteFileOrFolder(currentProject.id, path);
        await refreshFileTree();
      } catch (err: any) {
        alert(`Delete failed: ${err.message}`);
      }
    }
  };

  const handleRename = async (e: React.FormEvent, oldPath: string) => {
    e.preventDefault();
    if (!currentProject || !renameValue.trim() || renameValue === oldPath) {
      setRenamingPath(null);
      return;
    }

    try {
      const parts = oldPath.split('/');
      parts.pop();
      const parentDir = parts.join('/');
      const newPath = parentDir ? `${parentDir}/${renameValue.trim()}` : renameValue.trim();

      await api.renameFileOrFolder(currentProject.id, oldPath, newPath);
      setRenamingPath(null);
      await refreshFileTree();
    } catch (err: any) {
      alert(`Rename failed: ${err.message}`);
    }
  };

  const getFileIconColor = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.endsWith('.py')) return 'text-blue-500 dark:text-blue-400';
    if (lower.endsWith('.js') || lower.endsWith('.jsx')) return 'text-amber-500 dark:text-amber-400';
    if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'text-blue-500 dark:text-sky-400';
    if (lower.endsWith('.json')) return 'text-emerald-500 dark:text-emerald-400';
    if (lower.endsWith('.html')) return 'text-orange-500 dark:text-orange-400';
    if (lower.endsWith('.css')) return 'text-sky-500 dark:text-cyan-400';
    if (lower.endsWith('.md')) return 'text-slate-400 dark:text-slate-400';
    return 'text-slate-400 dark:text-slate-500';
  };

  const getFileBadge = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.endsWith('.js') || lower.endsWith('.jsx')) return { label: 'JS', cls: 'text-amber-400 font-bold text-[10px]' };
    if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return { label: 'TS', cls: 'text-sky-400 font-bold text-[10px]' };
    if (lower.endsWith('.json')) return { label: '{}', cls: 'text-amber-300 font-bold text-[10px]' };
    if (lower.endsWith('.py')) return { label: 'PY', cls: 'text-blue-400 font-bold text-[10px]' };
    if (lower.endsWith('.java')) return { label: 'JV', cls: 'text-orange-400 font-bold text-[10px]' };
    if (lower.endsWith('.c') || lower.endsWith('.cpp')) return { label: 'C+', cls: 'text-indigo-400 font-bold text-[10px]' };
    if (lower.endsWith('.go')) return { label: 'GO', cls: 'text-cyan-400 font-bold text-[10px]' };
    return null;
  };

  const renderNode = (node: FileNode, depth = 0) => {
    const isFolder = node.type === 'directory';
    const isCollapsed = collapsedFolders[node.path];
    const isActive = node.path === activeTabPath;
    const isDirty = !isFolder && openTabs.some((t) => t.path === node.path && t.isDirty);
    const fileBadge = !isFolder ? getFileBadge(node.name) : null;

    // Filter check
    if (filterQuery) {
      const matches = node.name.toLowerCase().includes(filterQuery.toLowerCase());
      if (!isFolder && !matches) return null;
    }

    return (
      <div key={node.path} className="select-none">
        <div
          onClick={() => {
            if (isFolder) {
              toggleFolder(node.path);
            } else {
              openFile(node.path, node.name);
            }
          }}
          style={{ paddingLeft: `${depth * 14 + 10}px` }}
          className={`group flex items-center justify-between py-1 pr-2 text-[13px] font-sans cursor-pointer transition-colors relative ${
            isActive
              ? 'bg-[#DBEAFE] dark:bg-blue-950/70 text-[#1E293B] dark:text-white font-medium border-l-2 border-[#2563EB] dark:border-blue-400'
              : 'text-[#334155] dark:text-slate-300 hover:bg-[#EFF6FF] dark:hover:bg-slate-800/80 hover:text-[#1E293B] dark:hover:text-white'
          }`}
        >
          <div className="flex items-center gap-1.5 truncate">
            {isFolder ? (
              <>
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 dark:text-slate-400 shrink-0" />
                )}
                {isCollapsed ? (
                  <Folder className="w-4 h-4 text-amber-500 fill-amber-500/20 shrink-0" />
                ) : (
                  <FolderOpen className="w-4 h-4 text-amber-500 fill-amber-500/20 shrink-0" />
                )}
              </>
            ) : (
              <>
                <span className="w-3" />
                {fileBadge ? (
                  <span className={`w-4 text-center shrink-0 font-mono ${fileBadge.cls}`}>{fileBadge.label}</span>
                ) : (
                  <FileCode className={`w-4 h-4 shrink-0 ${getFileIconColor(node.name)}`} />
                )}
              </>
            )}

            {renamingPath === node.path ? (
              <form onSubmit={(e) => handleRename(e, node.path)} onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={renameValue}
                  autoFocus
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={() => setRenamingPath(null)}
                  className="bg-white dark:bg-[#0B0F19] text-[#1E293B] dark:text-white px-1 py-0.5 rounded text-xs border border-blue-500 outline-none w-32 shadow-xs"
                />
              </form>
            ) : (
              <span className="truncate">{node.name}</span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {isDirty && (
              <span title="Modified" className="text-[11px] font-mono font-bold text-amber-500 dark:text-amber-400 pr-1">
                M
              </span>
            )}
            {/* Quick actions on hover */}
            <div className="hidden group-hover:flex items-center gap-0.5">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setRenamingPath(node.path);
                  setRenameValue(node.name);
                }}
                title="Rename"
                className="p-1 text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white rounded hover:bg-slate-200/60 dark:hover:bg-slate-700"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={(e) => handleDelete(e, node.path)}
                title="Delete"
                className="p-1 text-slate-400 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Children if folder */}
        {isFolder && !isCollapsed && node.children && (
          <div className="border-l border-slate-200 dark:border-slate-700/50 ml-3">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] border-r border-[#E2E8F0] dark:border-[#1E293B] select-none text-[#1E293B] dark:text-[#F8FAFC] transition-colors">
      {/* Explorer Title Bar */}
      <div className="h-8 px-3 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] flex items-center justify-between text-[11px] font-semibold text-[#64748B] dark:text-slate-400 tracking-wider uppercase">
        <span>Explorer</span>
        <button
          onClick={() => setShowFilter((prev) => !prev)}
          title="Filter files"
          className={`p-1 rounded transition-colors ${
            showFilter
              ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50'
              : 'hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* VS Code-style Collapsible Project Section Header with Action Icons */}
      <div
        onClick={() => setIsRootCollapsed((prev) => !prev)}
        className="h-9 px-2 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/70 focus-within:ring-1 focus-within:ring-blue-500 transition-colors"
      >
        <div className="flex items-center gap-1 min-w-0">
          {isRootCollapsed ? (
            <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
          )}
          <span className="truncate text-xs font-bold text-[#1E293B] dark:text-white tracking-tight">
            {currentProject?.name || 'Workspace'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => { setIsRootCollapsed(false); setIsCreatingFile(true); setIsCreatingFolder(false); }}
            title="New File..."
            className="p-1 text-slate-600 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded transition-colors"
          >
            <FilePlus className="w-[17px] h-[17px]" />
          </button>
          <button
            onClick={() => { setIsRootCollapsed(false); setIsCreatingFolder(true); setIsCreatingFile(false); }}
            title="New Folder..."
            className="p-1 text-slate-600 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded transition-colors"
          >
            <FolderPlus className="w-[17px] h-[17px]" />
          </button>
          <input
            ref={folderInputRef}
            type="file"
            multiple
            onChange={handleImportFolderToWorkspace}
            className="hidden"
            {...({ webkitdirectory: '', directory: '' } as any)}
          />
          <button
            onClick={() => folderInputRef.current?.click()}
            disabled={isImportingFolder}
            title="Import Folder from System"
            className="p-1 text-emerald-500 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 rounded transition-colors"
          >
            <FolderUp className="w-[18px] h-[18px]" />
          </button>
          <button
            onClick={() => refreshFileTree()}
            title="Refresh Explorer"
            className="p-1 text-slate-600 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded transition-colors"
          >
            <RefreshCw className="w-[16px] h-[16px]" />
          </button>
          <button
            onClick={collapseAllFolders}
            title="Collapse Folders in Explorer"
            className="p-1 text-slate-600 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded transition-colors"
          >
            <ChevronsDownUp className="w-[17px] h-[17px]" />
          </button>
        </div>
      </div>

      {/* Optional Filter Input */}
      {showFilter && (
        <div className="p-2 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0B0F19]">
          <input
            type="text"
            autoFocus
            placeholder="Filter files by name..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="w-full bg-[#F8FAFC] dark:bg-[#1E293B] text-[#1E293B] dark:text-white text-xs px-2.5 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] focus:border-blue-500 outline-none font-mono"
          />
        </div>
      )}

      {/* Inline Creation Input */}
      {(isCreatingFile || isCreatingFolder) && (
        <div className="p-2 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#1E293B]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateItem(isCreatingFolder ? 'directory' : 'file');
            }}
          >
            <input
              type="text"
              autoFocus
              placeholder={isCreatingFolder ? 'folder-name' : 'filename.ext'}
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onBlur={() => {
                if (!newItemName) {
                  setIsCreatingFile(false);
                  setIsCreatingFolder(false);
                }
              }}
              className="w-full bg-[#FFFFFF] dark:bg-[#0B0F19] text-[#1E293B] dark:text-white text-xs px-2 py-1 rounded border border-blue-500 outline-none font-mono shadow-xs"
            />
          </form>
        </div>
      )}

      {/* File Tree List */}
      {!isRootCollapsed && (
        <div className="flex-1 overflow-y-auto py-1">
          {nodes.length === 0 ? (
            <div className="p-5 text-xs text-[#64748B] dark:text-slate-400 text-center space-y-3">
              <p>Workspace is empty.</p>
              <button
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold transition-colors"
              >
                <FolderUp className="w-4 h-4" />
                <span>Import Folder</span>
              </button>
            </div>
          ) : (
            nodes.map((node) => renderNode(node, 0))
          )}
        </div>
      )}
    </div>
  );
};
