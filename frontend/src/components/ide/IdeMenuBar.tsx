import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileNode } from '../../types';
import { useProjectStore } from '../../store/useProjectStore';
import { useAppStore } from '../../store/useAppStore';
import { api } from '../../services/api';
import { prepareFolderImport } from '../../utils/folderImport';

interface IdeMenuBarProps {
  onSelectActivity: (activity: 'explorer' | 'search' | 'git' | 'run') => void;
  onOpenQuickOpen: () => void;
}

interface MenuItem {
  label?: string;
  shortcut?: string;
  divider?: boolean;
  checked?: boolean;
  onClick?: () => void;
}

function flattenFiles(nodes: FileNode[]): Array<{ name: string; path: string }> {
  const out: Array<{ name: string; path: string }> = [];
  for (const n of nodes) {
    if (n.type === 'file') {
      out.push({ name: n.name, path: n.path });
    } else if (n.children) {
      out.push(...flattenFiles(n.children));
    }
  }
  return out;
}

export const IdeMenuBar: React.FC<IdeMenuBarProps> = ({ onSelectActivity, onOpenQuickOpen }) => {
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const {
    currentProject,
    fileTree,
    openTabs,
    activeTabPath,
    openFile,
    closeTab,
    setActiveTab,
    saveActiveFile,
    refreshFileTree,
    runCode,
    stopCode,
    autoRun,
    toggleAutoRun,
    showBottomPanel,
    toggleBottomPanel,
    showAiPanel,
    toggleAiPanel,
    setBottomTab
  } = useProjectStore();
  const { theme, toggleTheme } = useAppStore();

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setShowShortcutsModal(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        onOpenQuickOpen();
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onOpenQuickOpen]);

  const dispatchEditor = (type: string) => {
    window.dispatchEvent(new CustomEvent('cloudbase:editor-action', { detail: { type } }));
  };

  const runTerminalCmd = (command: string) => {
    if (!showBottomPanel) toggleBottomPanel();
    setBottomTab('terminal');
    useProjectStore.setState({
      terminalRunTrigger: { command, isAutoRun: false, timestamp: Date.now() }
    });
  };

  const handleCreateFilePrompt = async () => {
    if (!currentProject) return;
    const fileName = window.prompt('Enter new file path (e.g. app.py or src/utils.js):');
    if (!fileName || !fileName.trim()) return;
    try {
      await api.createFileOrFolder(currentProject.id, fileName.trim(), 'file');
      await refreshFileTree();
      await openFile(fileName.trim(), fileName.trim().split('/').pop() || fileName.trim());
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateFolderPrompt = async () => {
    if (!currentProject) return;
    const folderName = window.prompt('Enter new folder name:');
    if (!folderName || !folderName.trim()) return;
    try {
      await api.createFileOrFolder(currentProject.id, folderName.trim(), 'directory');
      await refreshFileTree();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleImportFolder = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!currentProject || !fileList || fileList.length === 0) return;
    try {
      const { files } = await prepareFolderImport(fileList, false);
      if (files.length === 0) {
        alert('No supported source files found.');
        return;
      }
      await api.importFilesIntoProject(currentProject.id, files);
      await refreshFileTree();
    } catch (err: any) {
      alert(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const switchTab = (dir: 1 | -1) => {
    if (openTabs.length < 2 || !activeTabPath) return;
    const idx = openTabs.findIndex((t) => t.path === activeTabPath);
    const nextIdx = (idx + dir + openTabs.length) % openTabs.length;
    setActiveTab(openTabs[nextIdx].path);
  };

  const menus: Record<string, MenuItem[]> = {
    File: [
      { label: 'New Text File...', shortcut: 'Ctrl+N', onClick: handleCreateFilePrompt },
      { label: 'New Folder...', onClick: handleCreateFolderPrompt },
      { label: 'Import Folder from System...', onClick: () => folderInputRef.current?.click() },
      { divider: true },
      { label: 'Save', shortcut: 'Ctrl+S', onClick: () => saveActiveFile() },
      { label: 'Auto Run on Edit', checked: autoRun, onClick: toggleAutoRun },
      { divider: true },
      {
        label: 'Close Editor Tab',
        onClick: () => {
          if (activeTabPath) closeTab(activeTabPath);
        }
      },
      { label: 'Close Workspace (Dashboard)', onClick: () => navigate('/') }
    ],
    Edit: [
      { label: 'Undo', shortcut: 'Ctrl+Z', onClick: () => dispatchEditor('undo') },
      { label: 'Redo', shortcut: 'Ctrl+Y', onClick: () => dispatchEditor('redo') },
      { divider: true },
      { label: 'Cut', shortcut: 'Ctrl+X', onClick: () => document.execCommand('cut') },
      { label: 'Copy', shortcut: 'Ctrl+C', onClick: () => document.execCommand('copy') },
      { divider: true },
      { label: 'Find', shortcut: 'Ctrl+F', onClick: () => dispatchEditor('find') },
      { label: 'Replace', shortcut: 'Ctrl+H', onClick: () => dispatchEditor('replace') },
      { label: 'Format Document', shortcut: 'Shift+Alt+F', onClick: () => dispatchEditor('format') }
    ],
    Selection: [
      { label: 'Select All', shortcut: 'Ctrl+A', onClick: () => dispatchEditor('selectAll') },
      { label: 'Expand Selection', onClick: () => dispatchEditor('expandSelection') },
      { divider: true },
      { label: 'Copy Line Down', onClick: () => dispatchEditor('copyLineDown') },
      { label: 'Move Line Up', shortcut: 'Alt+Up', onClick: () => dispatchEditor('moveLineUp') },
      { label: 'Move Line Down', shortcut: 'Alt+Down', onClick: () => dispatchEditor('moveLineDown') }
    ],
    View: [
      { label: 'Explorer', onClick: () => onSelectActivity('explorer') },
      { label: 'Search', onClick: () => onSelectActivity('search') },
      { label: 'Source Control (Git)', onClick: () => onSelectActivity('git') },
      { label: 'Run & Debug', onClick: () => onSelectActivity('run') },
      { divider: true },
      { label: 'Terminal Panel', checked: showBottomPanel, onClick: toggleBottomPanel },
      { label: 'AI Assistant Panel', checked: showAiPanel, onClick: toggleAiPanel },
      { divider: true },
      { label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`, onClick: toggleTheme }
    ],
    Go: [
      { label: 'Go to File...', shortcut: 'Ctrl+P', onClick: onOpenQuickOpen },
      { label: 'Go to Line/Column...', shortcut: 'Ctrl+G', onClick: () => dispatchEditor('gotoLine') },
      { divider: true },
      { label: 'Next Open File', onClick: () => switchTab(1) },
      { label: 'Previous Open File', onClick: () => switchTab(-1) },
      {
        label: 'Open Entry File',
        onClick: () => {
          const all = flattenFiles(fileTree);
          if (all[0]) openFile(all[0].path, all[0].name);
        }
      }
    ],
    Run: [
      { label: 'Run Active File', shortcut: 'Ctrl+Enter', onClick: () => runCode(false) },
      { label: 'Toggle Auto Run', checked: autoRun, onClick: toggleAutoRun },
      { label: 'Stop Execution', onClick: () => stopCode() }
    ],
    Terminal: [
      {
        label: 'Focus Terminal',
        onClick: () => {
          if (!showBottomPanel) toggleBottomPanel();
          setBottomTab('terminal');
        }
      },
      { label: 'Check Package Versions (versions)', onClick: () => runTerminalCmd('versions') },
      { label: 'List Workspace Files (ls)', onClick: () => runTerminalCmd('ls') },
      { label: 'Clear Terminal (clear)', onClick: () => runTerminalCmd('clear') },
      { divider: true },
      { label: 'Send Interrupt (^C)', onClick: () => stopCode() }
    ],
    Help: [
      { label: 'Terminal Command Help (help)', onClick: () => runTerminalCmd('help') },
      { label: 'Keyboard Shortcuts', onClick: () => setShowShortcutsModal(true) },
      { divider: true },
      { label: 'Storage Guardian Security', onClick: () => navigate('/guardian') },
      { label: 'IDE Settings', onClick: () => navigate('/settings') }
    ]
  };

  const menuNames = Object.keys(menus);

  return (
    <>
      <div
        ref={barRef}
        className="h-7 bg-[#E2E8F0]/70 dark:bg-[#090D16] border-b border-[#CBD5E1] dark:border-[#1E293B] px-2 flex items-center justify-between text-[12px] select-none z-40 transition-colors"
      >
        <input
          ref={folderInputRef}
          type="file"
          multiple
          onChange={handleImportFolder}
          className="hidden"
          {...({ webkitdirectory: '', directory: '' } as any)}
        />

        <div className="flex items-center gap-0.5">
          {menuNames.map((name) => {
            const isOpen = openMenu === name;
            return (
              <div key={name} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(isOpen ? null : name)}
                  onMouseEnter={() => {
                    if (openMenu && openMenu !== name) setOpenMenu(name);
                  }}
                  className={`px-2 py-0.5 rounded text-[12px] font-medium transition-colors ${
                    isOpen
                      ? 'bg-slate-300/80 dark:bg-slate-700 text-[#0F172A] dark:text-white'
                      : 'text-[#334155] dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {name}
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full mt-0.5 w-64 bg-[#FFFFFF] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] rounded-md shadow-xl py-1 z-50">
                    {menus[name].map((item, idx) =>
                      item.divider ? (
                        <div key={idx} className="my-1 border-t border-[#E2E8F0] dark:border-[#334155]" />
                      ) : (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            item.onClick?.();
                          }}
                          className="w-full px-3 py-1.5 text-left text-[12px] text-[#1E293B] dark:text-slate-200 hover:bg-blue-600 hover:text-white flex items-center justify-between transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-3 text-center text-[11px]">
                              {item.checked ? '✓' : ''}
                            </span>
                            <span>{item.label}</span>
                          </span>
                          {item.shortcut && (
                            <span className="text-[10px] opacity-70 font-mono">{item.shortcut}</span>
                          )}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <span className="hidden sm:block text-[11px] font-mono text-[#64748B] dark:text-slate-400">
          CloudBase IDE — {currentProject?.name || 'Workspace'}
        </span>
      </div>

      {showShortcutsModal && (
        <div
          onClick={() => setShowShortcutsModal(false)}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-5 shadow-2xl text-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1E293B] dark:text-white">CloudBase IDE Shortcuts</h3>
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5 font-mono text-[11px] text-[#334155] dark:text-slate-300">
              <div className="flex justify-between"><span>Save Active File</span><span>Ctrl+S</span></div>
              <div className="flex justify-between"><span>Run Active File</span><span>Ctrl+Enter</span></div>
              <div className="flex justify-between"><span>Go to File (Quick Open)</span><span>Ctrl+P</span></div>
              <div className="flex justify-between"><span>Find / Replace</span><span>Ctrl+F / Ctrl+H</span></div>
              <div className="flex justify-between"><span>Terminal Package Versions</span><span>versions</span></div>
              <div className="flex justify-between"><span>Clear Terminal</span><span>clear</span></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
