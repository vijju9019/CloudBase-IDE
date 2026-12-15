import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { PanelGroup, Panel, PanelResizeHandle } from 'react-resizable-panels';
import {
  Play,
  Square,
  RefreshCw,
  FolderGit2,
  Terminal as TerminalIcon,
  Bot,
  ExternalLink,
  ShieldCheck,
  FileCode,
  Layers,
  ArrowLeft,
  Layout,
  Maximize2,
  Files,
  Search,
  GitBranch,
  PlayCircle,
  Settings,
  X,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Copy,
  ChevronRight,
  HardDrive
} from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { FileTree } from '../components/explorer/FileTree';
import { EditorTabs } from '../components/editor/EditorTabs';
import { MonacoEditor } from '../components/editor/MonacoEditor';
import { XTermTerminal } from '../components/terminal/XTermTerminal';
import { AiPanel } from '../components/ai/AiPanel';
import { DiffViewerModal } from '../components/editor/DiffViewerModal';
import { IdeMenuBar } from '../components/ide/IdeMenuBar';
import { StatusBadge, LanguageBadge } from '../components/common/Badge';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { api } from '../services/api';
import { FileNode } from '../types';

function collectQuickOpenFiles(nodes: FileNode[]): Array<{ name: string; path: string }> {
  const result: Array<{ name: string; path: string }> = [];
  for (const node of nodes) {
    if (node.type === 'file') {
      result.push({ name: node.name, path: node.path });
    } else if (node.children) {
      result.push(...collectQuickOpenFiles(node.children));
    }
  }
  return result;
}

export const IdePage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const {
    currentProject,
    loadProject,
    fileTree,
    openTabs,
    activeTabPath,
    runCode,
    stopCode,
    autoRun,
    toggleAutoRun,
    isExecuting,
    executionOutput,
    bottomTab,
    setBottomTab,
    showAiPanel,
    toggleAiPanel,
    showBottomPanel,
    toggleBottomPanel,
    activeProposal,
    setActiveProposal
  } = useProjectStore();

  const [activeActivity, setActiveActivity] = useState<'explorer' | 'search' | 'git' | 'run' | 'ai' | 'storage'>('explorer');
  const [showExplorer, setShowExplorer] = useState(true);
  const [isTogglingEnv, setIsTogglingEnv] = useState(false);
  const [containerLogs, setContainerLogs] = useState<string>('');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showQuickOpen, setShowQuickOpen] = useState(false);
  const [quickOpenQuery, setQuickOpenQuery] = useState('');
  const openFile = useProjectStore((s) => s.openFile);

  useEffect(() => {
    if (projectId) {
      loadProject(projectId);
    }
  }, [projectId]);

  const isRunning = currentProject?.status === 'running';

  const handleToggleEnvironment = async () => {
    if (!currentProject) return;
    setIsTogglingEnv(true);
    try {
      if (isRunning) {
        await api.stopEnvironment(currentProject.id);
      } else {
        await api.startEnvironment(currentProject.id);
      }
      await loadProject(currentProject.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsTogglingEnv(false);
    }
  };

  const loadLogs = async () => {
    if (!currentProject) return;
    try {
      const logs = await api.getContainerLogs(currentProject.id);
      setContainerLogs(logs);
      const audit = await api.getAuditLogs(currentProject.id);
      setAuditLogs(audit);
    } catch {}
  };

  useEffect(() => {
    if (bottomTab === 'logs' || bottomTab === 'audit') {
      loadLogs();
    }
  }, [bottomTab]);

  const activeTab = openTabs.find((t) => t.path === activeTabPath);

  if (!currentProject) {
    return (
      <div className="h-full w-full bg-[#FFFFFF] dark:bg-[#0B0F19] flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 select-none transition-colors">
        <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin mb-3" />
        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Loading CloudBase IDE Workspace...</p>
      </div>
    );
  }

  const handleActivityClick = (activity: 'explorer' | 'search' | 'git' | 'run' | 'ai' | 'storage') => {
    if (activity === 'ai') {
      toggleAiPanel();
      return;
    }
    if (activeActivity === activity) {
      setShowExplorer(!showExplorer);
    } else {
      setActiveActivity(activity);
      setShowExplorer(true);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#FFFFFF] dark:bg-[#0B0F19] overflow-hidden select-none text-[#1E293B] dark:text-[#F8FAFC] transition-colors">
      {/* Top VS Code Menu Bar (File Edit Selection View Go Run Terminal Help) */}
      <IdeMenuBar
        onSelectActivity={(act) => {
          setActiveActivity(act);
          setShowExplorer(true);
        }}
        onOpenQuickOpen={() => {
          setQuickOpenQuery('');
          setShowQuickOpen(true);
        }}
      />

      {/* Top VS Code-Inspired Title Bar */}
      <div className="h-10 bg-[#FFFFFF] dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#1E293B] px-3 flex items-center justify-between z-20 shadow-2xs transition-colors">
        {/* Left: Project title & Back to Dashboard */}
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            title="Back to Dashboard"
            className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-700 shadow-2xs transition-all hover:shadow-xs shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <span className="font-bold text-xs text-[#1E293B] dark:text-white tracking-tight">{currentProject.name}</span>
            <LanguageBadge language={currentProject.language} />
          </div>

          <div className="h-3.5 w-[1px] bg-slate-300 dark:bg-slate-700 hidden sm:block mx-1" />

          {/* Container Environment Status Pill & Button */}
          <div className="flex items-center gap-1.5">
            <StatusBadge status={currentProject.status} />
            <button
              onClick={handleToggleEnvironment}
              disabled={isTogglingEnv}
              title={isRunning ? 'Stop Container Environment' : 'Start Dedicated Docker Container'}
              className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors shadow-2xs ${
                isRunning
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
              }`}
            >
              {isTogglingEnv ? '...' : isRunning ? 'Stop Env' : 'Start Env'}
            </button>
          </div>
        </div>

        {/* Center: VS Code Command / Search Bar */}
        <div className="hidden md:flex items-center justify-center flex-1 max-w-md mx-4">
          <div
            onClick={() => {
              setQuickOpenQuery('');
              setShowQuickOpen(true);
            }}
            className="w-full flex items-center gap-2 bg-[#F1F5F9] hover:bg-[#E2E8F0] dark:bg-[#1E293B] dark:hover:bg-[#334155]/80 text-slate-600 dark:text-slate-300 px-3 py-1 rounded-md border border-[#E2E8F0] dark:border-[#334155] text-xs transition-colors cursor-pointer group shadow-2xs"
          >
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300" />
            <span className="truncate text-slate-500 dark:text-slate-400 font-mono text-[11px]">
              {currentProject.name} : Search files or commands (Ctrl+P)
            </span>
          </div>
        </div>

        {/* Right: Primary Run Controls, Theme Toggle & Layout Toggles */}
        <div className="flex items-center gap-2">
          {/* Auto Run Toggle Button (Green Text) */}
          <button
            onClick={toggleAutoRun}
            title="Automatically run code after each edit"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold border transition-colors shadow-2xs ${
              autoRun
                ? 'bg-emerald-950/80 border-emerald-500 text-emerald-400 hover:bg-emerald-900/80'
                : 'bg-slate-900/90 border-emerald-700/60 text-emerald-400 hover:bg-slate-800 hover:border-emerald-500'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${autoRun ? 'animate-spin' : ''}`} />
            <span className="text-emerald-400">{autoRun ? 'Auto Run: ON' : 'Auto Run'}</span>
          </button>

          {/* Run / Stop Button */}
          {isExecuting ? (
            <button
              onClick={stopCode}
              className="flex items-center gap-1.5 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold shadow-xs transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              onClick={() => runCode(false)}
              title="Execute project (Ctrl+Enter)"
              className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold shadow-xs transition-all hover:scale-[1.01]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run Code</span>
            </button>
          )}

          <div className="h-3.5 w-[1px] bg-slate-300 dark:bg-slate-700 hidden sm:block mx-1" />

          {/* IDE THEME TOGGLE BUTTON (Direct light & dark toggle inside IDE) */}
          <ThemeToggle variant="icon" />

          {/* Toggle Bottom Panel */}
          <button
            onClick={toggleBottomPanel}
            title="Toggle Terminal Panel"
            className={`p-1.5 rounded text-xs transition-colors ${
              showBottomPanel
                ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <TerminalIcon className="w-4 h-4" />
          </button>

          {/* Toggle AI Panel */}
          <button
            onClick={toggleAiPanel}
            title="Toggle CloudBase AI Assistant"
            className={`p-1.5 rounded text-xs transition-colors ${
              showAiPanel
                ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bot className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Workspace Body with Left Activity Bar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Activity Bar */}
        <div className="w-12 bg-[#F1F5F9] dark:bg-[#0F172A] border-r border-[#E2E8F0] dark:border-[#1E293B] flex flex-col justify-between items-center py-2 z-10 select-none transition-colors">
          {/* Top Activity Icons */}
          <div className="flex flex-col items-center gap-1 w-full">
            <button
              onClick={() => handleActivityClick('explorer')}
              title="Explorer (Files)"
              className={`w-full py-2.5 flex items-center justify-center transition-colors relative ${
                activeActivity === 'explorer' && showExplorer
                  ? 'text-[#2563EB] dark:text-blue-400 bg-[#FFFFFF] dark:bg-[#1E293B] border-l-2 border-[#2563EB] dark:border-blue-400'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <Files className="w-5 h-5" />
            </button>

            <button
              onClick={() => handleActivityClick('search')}
              title="Search in Project"
              className={`w-full py-2.5 flex items-center justify-center transition-colors relative ${
                activeActivity === 'search' && showExplorer
                  ? 'text-[#2563EB] dark:text-blue-400 bg-[#FFFFFF] dark:bg-[#1E293B] border-l-2 border-[#2563EB] dark:border-blue-400'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              onClick={() => handleActivityClick('git')}
              title="Source Control (Git)"
              className={`w-full py-2.5 flex items-center justify-center transition-colors relative ${
                activeActivity === 'git' && showExplorer
                  ? 'text-[#2563EB] dark:text-blue-400 bg-[#FFFFFF] dark:bg-[#1E293B] border-l-2 border-[#2563EB] dark:border-blue-400'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <GitBranch className="w-5 h-5" />
            </button>

            <button
              onClick={() => handleActivityClick('run')}
              title="Run & Debug"
              className={`w-full py-2.5 flex items-center justify-center transition-colors relative ${
                activeActivity === 'run' && showExplorer
                  ? 'text-[#2563EB] dark:text-blue-400 bg-[#FFFFFF] dark:bg-[#1E293B] border-l-2 border-[#2563EB] dark:border-blue-400'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <PlayCircle className="w-5 h-5" />
            </button>

            <button
              onClick={() => handleActivityClick('ai')}
              title="CloudBase AI Assistant"
              className={`w-full py-2.5 flex items-center justify-center transition-colors relative ${
                showAiPanel
                  ? 'text-[#2563EB] dark:text-blue-400 bg-[#FFFFFF] dark:bg-[#1E293B] border-l-2 border-[#2563EB] dark:border-blue-400'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <Bot className="w-5 h-5" />
            </button>

            <Link
              to="/guardian"
              title="Storage Guardian"
              className="w-full py-2.5 flex items-center justify-center text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
            >
              <ShieldCheck className="w-5 h-5" />
            </Link>
          </div>

          {/* Bottom Activity Icons */}
          <div className="flex flex-col items-center gap-1 w-full">
            <Link
              to="/settings"
              title="IDE Settings"
              className="w-full py-2 flex items-center justify-center text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
            >
              <Settings className="w-5 h-5" />
            </Link>
          </div>
        </div>

        {/* Resizable Workspaces Panel Group */}
        <div className="flex-1 overflow-hidden">
          <PanelGroup direction="horizontal">
            {/* Panel 1: Sidebar (Explorer / Search / Git) */}
            {showExplorer && (
              <>
                <Panel defaultSize={20} minSize={14} maxSize={35}>
                  {activeActivity === 'explorer' && <FileTree nodes={fileTree} />}

                  {activeActivity === 'search' && (
                    <div className="h-full flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] border-r border-[#E2E8F0] dark:border-[#1E293B] p-3 text-[#1E293B] dark:text-[#F8FAFC] transition-colors">
                      <div className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider mb-2 font-mono">
                        SEARCH IN WORKSPACE
                      </div>
                      <input
                        type="text"
                        placeholder="Search across files..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] rounded px-2.5 py-1.5 text-xs text-[#1E293B] dark:text-white outline-none focus:border-blue-500 shadow-2xs"
                      />
                      <div className="mt-4 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                        Type keywords above to filter workspace files or locate declarations.
                      </div>
                    </div>
                  )}

                  {activeActivity === 'git' && (
                    <div className="h-full flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] border-r border-[#E2E8F0] dark:border-[#1E293B] p-3 text-[#1E293B] dark:text-[#F8FAFC] transition-colors">
                      <div className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider mb-2 font-mono">
                        SOURCE CONTROL
                      </div>
                      <div className="p-3 bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-lg text-xs shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[#1E293B] dark:text-white font-semibold mb-1">
                          <GitBranch className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Branch: main</span>
                        </div>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400">Workspace is tracked inside Storage Guardian repository.</p>
                      </div>
                    </div>
                  )}

                  {activeActivity === 'run' && (
                    <div className="h-full flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] border-r border-[#E2E8F0] dark:border-[#1E293B] p-3 text-[#1E293B] dark:text-[#F8FAFC] transition-colors">
                      <div className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider mb-2 font-mono">
                        RUN & DEBUG
                      </div>
                      <button
                        onClick={() => runCode(false)}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Run Project (Auto-detect)</span>
                      </button>
                    </div>
                  )}
                </Panel>

                <PanelResizeHandle className="w-1 bg-[#E2E8F0] dark:bg-[#1E293B] hover:bg-[#2563EB] dark:hover:bg-blue-500 transition-colors cursor-col-resize" />
              </>
            )}

            {/* Panel 2: Editor Workspace + Bottom Panel */}
            <Panel defaultSize={showAiPanel ? 55 : 80} minSize={30}>
              <PanelGroup direction="vertical">
                {/* Editor Workspace */}
                <Panel defaultSize={showBottomPanel ? 65 : 100} minSize={20}>
                  <div className="h-full flex flex-col bg-[#FFFFFF] dark:bg-[#0B0F19] transition-colors">
                    <EditorTabs />
                    <div className="flex-1 relative overflow-hidden">
                      <MonacoEditor />
                    </div>
                  </div>
                </Panel>

                {/* Bottom Resizable Panel (VS Code Style) */}
                {showBottomPanel && (
                  <>
                    <PanelResizeHandle className="h-1 bg-[#E2E8F0] dark:bg-[#1E293B] hover:bg-[#2563EB] dark:hover:bg-blue-500 transition-colors cursor-row-resize" />
                    <Panel defaultSize={35} minSize={15} maxSize={70}>
                      <div className="h-full flex flex-col bg-[#FFFFFF] dark:bg-[#0F172A] border-t border-[#E2E8F0] dark:border-[#1E293B] transition-colors">
                        {/* Bottom Panel Tabs Strip */}
                        <div className="h-8 bg-[#F8FAFC] dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between px-2 select-none overflow-x-auto transition-colors">
                          <div className="flex items-center gap-0.5 text-xs">
                            <button
                              onClick={() => setBottomTab('terminal')}
                              className={`px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                                bottomTab === 'terminal'
                                  ? 'text-[#2563EB] dark:text-blue-400 border-b-2 border-[#2563EB] dark:border-blue-400 font-bold'
                                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                              }`}
                            >
                              TERMINAL
                            </button>
                            <button
                              onClick={() => setBottomTab('problems')}
                              className={`px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                                bottomTab === 'problems'
                                  ? 'text-[#2563EB] dark:text-blue-400 border-b-2 border-[#2563EB] dark:border-blue-400 font-bold'
                                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                              }`}
                            >
                              PROBLEMS
                            </button>
                            <button
                              onClick={() => setBottomTab('output')}
                              className={`px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                                bottomTab === 'output'
                                  ? 'text-[#2563EB] dark:text-blue-400 border-b-2 border-[#2563EB] dark:border-blue-400 font-bold'
                                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                              }`}
                            >
                              OUTPUT
                            </button>
                            <button
                              onClick={() => setBottomTab('debug')}
                              className={`px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                                bottomTab === 'debug'
                                  ? 'text-[#2563EB] dark:text-blue-400 border-b-2 border-[#2563EB] dark:border-blue-400 font-bold'
                                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                              }`}
                            >
                              DEBUG CONSOLE
                            </button>
                            <button
                              onClick={() => setBottomTab('ports')}
                              className={`px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                                bottomTab === 'ports'
                                  ? 'text-[#2563EB] dark:text-blue-400 border-b-2 border-[#2563EB] dark:border-blue-400 font-bold'
                                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                              }`}
                            >
                              PORTS
                            </button>
                            <button
                              onClick={() => setBottomTab('preview')}
                              className={`px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                                bottomTab === 'preview'
                                  ? 'text-[#2563EB] dark:text-blue-400 border-b-2 border-[#2563EB] dark:border-blue-400 font-bold'
                                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                              }`}
                            >
                              PREVIEW
                            </button>
                            <button
                              onClick={() => setBottomTab('logs')}
                              className={`px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                                bottomTab === 'logs'
                                  ? 'text-[#2563EB] dark:text-blue-400 border-b-2 border-[#2563EB] dark:border-blue-400 font-bold'
                                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                              }`}
                            >
                              CONTAINER LOGS
                            </button>
                            <button
                              onClick={() => setBottomTab('audit')}
                              className={`px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                                bottomTab === 'audit'
                                  ? 'text-[#2563EB] dark:text-blue-400 border-b-2 border-[#2563EB] dark:border-blue-400 font-bold'
                                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                              }`}
                            >
                              AUDIT TRAIL
                            </button>
                          </div>

                          {/* Right Controls */}
                          <div className="flex items-center gap-1 text-slate-400 dark:text-slate-500">
                            <button
                              onClick={toggleBottomPanel}
                              title="Close Panel"
                              className="p-1 hover:text-slate-700 dark:hover:text-slate-200 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Bottom Panel Views */}
                        <div className="flex-1 overflow-hidden relative">
                          {bottomTab === 'terminal' && (
                            <XTermTerminal projectId={currentProject.id} />
                          )}

                          {bottomTab === 'problems' && (
                            <div className="h-full p-4 overflow-y-auto bg-white dark:bg-[#0B0F19] font-mono text-xs text-[#1E293B] dark:text-white transition-colors">
                              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold mb-2">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>No problems have been detected in the workspace.</span>
                              </div>
                              <p className="text-[#64748B] dark:text-slate-400 text-[11px]">
                                Code diagnostics, lint errors, and compiler warnings will appear here in real time.
                              </p>
                            </div>
                          )}

                          {bottomTab === 'output' && (
                            <div className="h-full p-3 overflow-y-auto font-mono text-xs text-white bg-[#0F172A] select-text whitespace-pre-wrap leading-relaxed transition-colors">
                              {executionOutput || 'No active execution output. Click "Run Code" above.'}
                            </div>
                          )}

                          {bottomTab === 'debug' && (
                            <div className="h-full p-4 overflow-y-auto bg-[#0F172A] font-mono text-xs text-white transition-colors">
                              <div className="text-white mb-1">
                                [CloudBase Debug Console] Ready. Run code in the terminal or click "Run Code" in header.
                              </div>
                            </div>
                          )}

                          {bottomTab === 'ports' && (
                            <div className="h-full p-4 overflow-y-auto bg-white dark:bg-[#0B0F19] text-xs select-text transition-colors">
                              <table className="w-full text-left font-mono text-xs">
                                <thead>
                                  <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-slate-400">
                                    <th className="py-1.5">Port</th>
                                    <th className="py-1.5">Service</th>
                                    <th className="py-1.5">Status</th>
                                    <th className="py-1.5">Address</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr className="border-b border-[#F1F5F9] dark:border-[#1E293B]/60">
                                    <td className="py-1.5 font-bold text-blue-600 dark:text-blue-400">3000</td>
                                    <td className="py-1.5 text-slate-700 dark:text-slate-300">CloudBase IDE Backend</td>
                                    <td className="py-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">Online</td>
                                    <td className="py-1.5 text-slate-500 dark:text-slate-400">127.0.0.1:3000</td>
                                  </tr>
                                  <tr className="border-b border-[#F1F5F9] dark:border-[#1E293B]/60">
                                    <td className="py-1.5 font-bold text-blue-600 dark:text-blue-400">5173</td>
                                    <td className="py-1.5 text-slate-700 dark:text-slate-300">Vite Dev Server (Frontend)</td>
                                    <td className="py-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">Running</td>
                                    <td className="py-1.5 text-slate-500 dark:text-slate-400">localhost:5173</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          )}

                          {bottomTab === 'preview' && (
                            <div className="h-full w-full flex flex-col bg-white dark:bg-[#0B0F19] transition-colors">
                              <div className="h-8 bg-[#F8FAFC] dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#1E293B] px-3 flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400 font-mono gap-3 transition-colors">
                                <div className="flex items-center gap-2 flex-1 max-w-md">
                                  <button
                                    onClick={() => {
                                      const iframe = document.getElementById('preview-iframe') as HTMLIFrameElement;
                                      if (iframe) iframe.src = iframe.src;
                                    }}
                                    title="Reload preview"
                                    className="p-1 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                  <div className="flex-1 bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] rounded px-2.5 py-0.5 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5 truncate shadow-2xs">
                                    <span className="text-emerald-600 dark:text-emerald-400">http://</span>
                                    <span>localhost:3000/api/preview/{currentProject.id}/index.html</span>
                                  </div>
                                </div>
                                <a
                                  href={`/api/preview/${currentProject.id}/index.html`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold hover:underline"
                                >
                                  <span>Open in Tab</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                              <iframe
                                id="preview-iframe"
                                src={`/api/preview/${currentProject.id}/index.html`}
                                title="Project Live Preview"
                                className="w-full flex-1 border-none bg-white"
                              />
                            </div>
                          )}

                          {bottomTab === 'logs' && (
                            <div className="h-full p-3 overflow-y-auto font-mono text-xs text-[#1E293B] dark:text-slate-200 bg-[#FFFFFF] dark:bg-[#0B0F19] select-text whitespace-pre-wrap leading-relaxed transition-colors">
                              {containerLogs || 'No container logs available.'}
                            </div>
                          )}

                          {bottomTab === 'audit' && (
                            <div className="h-full p-3 overflow-y-auto bg-[#FFFFFF] dark:bg-[#0B0F19] transition-colors">
                              <table className="w-full text-xs text-left">
                                <thead>
                                  <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-slate-400 font-mono">
                                    <th className="py-1">Timestamp</th>
                                    <th className="py-1">Operation</th>
                                    <th className="py-1">Status</th>
                                    <th className="py-1">Details</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {auditLogs.map((log) => (
                                    <tr key={log.id} className="border-b border-[#E2E8F0]/70 dark:border-[#1E293B]/70 text-[#1E293B] dark:text-slate-200">
                                      <td className="py-1 text-[#64748B] dark:text-slate-400 font-mono">{new Date(log.timestamp).toLocaleTimeString()}</td>
                                      <td className="py-1 font-semibold text-blue-600 dark:text-blue-400">{log.operation}</td>
                                      <td className="py-1 text-emerald-600 dark:text-emerald-400">{log.status}</td>
                                      <td className="py-1 text-[#64748B] dark:text-slate-400 truncate max-w-xs">{log.details || '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      </div>
                    </Panel>
                  </>
                )}
              </PanelGroup>
            </Panel>

            {/* Panel 3: Right AI Panel */}
            {showAiPanel && (
              <>
                <PanelResizeHandle className="w-1 bg-[#E2E8F0] dark:bg-[#1E293B] hover:bg-[#2563EB] dark:hover:bg-blue-500 transition-colors cursor-col-resize" />
                <Panel defaultSize={26} minSize={20} maxSize={45}>
                  <AiPanel />
                </Panel>
              </>
            )}
          </PanelGroup>
        </div>
      </div>

      {/* VS Code Classic Blue Bottom Status Bar */}
      <footer className="h-6 bg-[#2563EB] dark:bg-[#1E40AF] text-white px-3 flex items-center justify-between text-[11px] font-mono select-none z-20 transition-colors">
        {/* Left items */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-blue-700 dark:bg-blue-900 px-2 py-0.5 rounded text-[10px] font-bold">
            <span>&gt;&lt;</span>
            <span>{currentProject.status === 'running' ? 'Docker: Active' : 'Docker: Standby'}</span>
          </div>

          <div className="flex items-center gap-1 text-blue-100 hover:text-white cursor-pointer">
            <GitBranch className="w-3 h-3" />
            <span>main</span>
          </div>

          <div className="flex items-center gap-1 text-blue-100 text-[10px] font-mono">
            <span>0 errors, 0 warnings</span>
          </div>
        </div>

        {/* Right items */}
        <div className="flex items-center gap-3 text-blue-100">
          <span className="hidden sm:inline">Ln 1, Col 1</span>
          <span className="hidden sm:inline">Spaces: 4</span>
          <span>UTF-8</span>
          <span className="hidden sm:inline">CRLF</span>
          <span className="font-semibold text-white capitalize">{activeTab?.language || currentProject.language}</span>
          <div className="flex items-center gap-1 text-white">
            <ShieldCheck className="w-3 h-3" />
            <span className="hidden md:inline">Storage Guardian</span>
          </div>
          <div className="flex items-center gap-1 text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>AI: Ready</span>
          </div>
        </div>
      </footer>

      {/* Quick Open File Modal (Ctrl+P / Go > Go to File...) */}
      {showQuickOpen && (
        <div
          onClick={() => setShowQuickOpen(false)}
          className="fixed inset-0 bg-black/50 flex items-start justify-center pt-16 z-50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="p-2.5 border-b border-[#E2E8F0] dark:border-[#334155] flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Type file name to open..."
                value={quickOpenQuery}
                onChange={(e) => setQuickOpenQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowQuickOpen(false);
                }}
                className="w-full bg-transparent text-xs text-[#1E293B] dark:text-white outline-none font-mono"
              />
            </div>
            <div className="max-h-72 overflow-y-auto py-1">
              {collectQuickOpenFiles(fileTree)
                .filter((f) => f.path.toLowerCase().includes(quickOpenQuery.toLowerCase()))
                .map((f) => (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => {
                      openFile(f.path, f.name);
                      setShowQuickOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-mono text-[#1E293B] dark:text-slate-200 hover:bg-blue-600 hover:text-white flex items-center justify-between transition-colors"
                  >
                    <span className="font-semibold">{f.name}</span>
                    <span className="text-[11px] opacity-70">{f.path}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Diff Viewer Modal */}
      {activeProposal && (
        <DiffViewerModal
          proposal={activeProposal}
          onClose={() => setActiveProposal(null)}
        />
      )}
    </div>
  );
};
