import React, { useEffect, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { io, Socket } from 'socket.io-client';
import { useProjectStore } from '../../store/useProjectStore';
import { useAppStore } from '../../store/useAppStore';

interface XTermTerminalProps {
  projectId: string;
}

export const XTermTerminal: React.FC<XTermTerminalProps> = ({ projectId }) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermInstance = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const terminalRunTrigger = useProjectStore((s) => s.terminalRunTrigger);
  const setIsExecuting = useProjectStore((s) => s.setIsExecuting);
  const { theme } = useAppStore();
  const isDark = theme === 'dark';
  const lastTriggerTimeRef = useRef<number>(0);

  const getTerminalTheme = (_dark: boolean) => {
    return {
      background: '#0F172A',
      foreground: '#FFFFFF',
      cursor: '#FFFFFF',
      selectionBackground: '#3B82F650',
      black: '#1E293B',
      red: '#FCA5A5',
      green: '#4ADE80',
      yellow: '#FFFFFF',
      blue: '#FFFFFF',
      magenta: '#FFFFFF',
      cyan: '#FFFFFF',
      white: '#FFFFFF',
      brightBlack: '#FFFFFF',
      brightRed: '#FCA5A5',
      brightGreen: '#4ADE80',
      brightYellow: '#FFFFFF',
      brightBlue: '#FFFFFF',
      brightMagenta: '#FFFFFF',
      brightCyan: '#FFFFFF',
      brightWhite: '#FFFFFF',
    };
  };

  useEffect(() => {
    if (!terminalRef.current) return;

    // 1. Initialize xterm.js instance with active theme
    const term = new Terminal({
      cursorBlink: true,
      fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
      fontSize: 12.5,
      theme: getTerminalTheme(isDark),
      convertEol: true
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();

    xtermInstance.current = term;
    fitAddonRef.current = fitAddon;

    // 2. Connect to backend WebSocket
    const socket = io({
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('terminal:init', {
        projectId,
        cols: term.cols,
        rows: term.rows
      });
    });

    socket.on('terminal:data', (data: string) => {
      term.write(data);
    });

    socket.on('terminal:done', () => {
      setIsExecuting(false);
    });

    // 3. User keystroke input sent to backend container shell
    term.onData((data) => {
      socket.emit('terminal:input', { data });
    });

    // Resize handling
    const handleResize = () => {
      try {
        fitAddon.fit();
      } catch {}
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      socket.disconnect();
      term.dispose();
    };
  }, [projectId]);

  // Synchronize terminal theme on dark/light mode toggle
  useEffect(() => {
    if (xtermInstance.current) {
      xtermInstance.current.options.theme = getTerminalTheme(isDark);
    }
  }, [isDark]);

  // Handle external Run Code button clicks
  useEffect(() => {
    if (!terminalRunTrigger || !socketRef.current) return;
    if (terminalRunTrigger.timestamp <= lastTriggerTimeRef.current) return;

    lastTriggerTimeRef.current = terminalRunTrigger.timestamp;

    if (terminalRunTrigger.command === '\x03') {
      // Send Ctrl+C interrupt
      socketRef.current.emit('terminal:input', { data: '\x03' });
    } else if (terminalRunTrigger.command) {
      socketRef.current.emit('terminal:run', {
        command: terminalRunTrigger.command,
        filePath: terminalRunTrigger.filePath,
        isAutoRun: terminalRunTrigger.isAutoRun
      });
    }
  }, [terminalRunTrigger]);

  return (
    <div className="h-full w-full bg-[#0F172A] p-2 overflow-hidden select-text transition-colors">
      <div ref={terminalRef} className="h-full w-full" />
    </div>
  );
};
