import puppeteer from 'puppeteer-core';
import path from 'node:path';
import fs from 'node:fs';

const outDir = path.resolve('./snapshots');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function captureAll() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const tempProfile = path.resolve('./snapshots/.edge_profile_' + Date.now());

  console.log('Launching Edge for high-resolution snapshots...');
  const browser = await puppeteer.launch({
    executablePath: edgePath,
    headless: true,
    userDataDir: tempProfile,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check'
    ],
    defaultViewport: {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 2 // High-DPI 2x retina
    }
  });

  const page = await browser.newPage();

  // Helper for taking shots
  const takeShot = async (filename, description) => {
    const fullPath = path.join(outDir, filename);
    await page.screenshot({ path: fullPath });
    console.log(`[Captured] ${description} -> ${filename}`);
  };

  try {
    // 1. Dashboard Page
    console.log('Navigating to Dashboard...');
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    await takeShot('01_CloudBase_IDE_Dashboard.png', 'Dashboard & Project Hub');

    // 2. Project Creation Wizard
    console.log('Navigating to Project Creation Wizard...');
    await page.goto('http://127.0.0.1:5173/new', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    await takeShot('02_CloudBase_Project_Wizard.png', 'Containerized Template Wizard');

    // 3. Storage Guardian Shield Page
    console.log('Navigating to Storage Guardian...');
    await page.goto('http://127.0.0.1:5173/guardian', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    await takeShot('03_CloudBase_Storage_Guardian_Security.png', 'Storage Guardian Security Shield');

    // 4. Core IDE Workspace (Dark Mode)
    const projectId = 'neural-vision-engine-mvz8if9p';
    console.log(`Navigating to IDE Workspace for ${projectId}...`);
    await page.goto(`http://127.0.0.1:5173/ide/${projectId}`, { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(3500); // Give Monaco editor time to load and tokenize

    // Ensure dark mode for IDE for maximum aesthetic contrast
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('cloudbase_theme', 'dark');
    });
    await sleep(1000);

    // Open multiple files in tabs by clicking them in the FileTree
    await page.evaluate(() => {
      // Find model.py or config.json in file tree and click them
      const items = Array.from(document.querySelectorAll('.font-mono'));
      for (const item of items) {
        if (item.textContent && (item.textContent.includes('model.py') || item.textContent.includes('config.json'))) {
          item.click();
        }
      }
    });
    await sleep(1500);

    // Switch back to main.py
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('button, div'));
      for (const t of tabs) {
        if (t.textContent && t.textContent.trim() === 'main.py') {
          t.click();
          break;
        }
      }
    });
    await sleep(1500);

    // Click "Run Code" button to populate terminal / execution output
    console.log('Triggering Run Code in IDE...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const runBtn = buttons.find(b => b.textContent && b.textContent.includes('Run Code'));
      if (runBtn) runBtn.click();
    });
    await sleep(3000); // Wait for execution to finish and output to appear

    await takeShot('04_CloudBase_IDE_Full_Workspace.png', 'Monaco Code Editor & Integrated Runtime');

    // 5. IDE with AI Coding Assistant Panel Focused
    console.log('Capturing AI Coding Assistant Panel...');
    // Ensure AI panel is visible
    await page.evaluate(() => {
      // If AI panel is closed, toggle it open
      const aiBtn = document.querySelector('button[title*="AI"]');
      // Verify if AI panel is visible
      const aiHeader = Array.from(document.querySelectorAll('h3, span, div')).find(e => e.textContent && e.textContent.includes('Qwen2.5-Coder'));
      if (!aiHeader && aiBtn) {
        aiBtn.click();
      }
    });
    await sleep(2000);
    await takeShot('05_CloudBase_Offline_AI_Assistant.png', 'Offline Neural AI Assistant');

    // 6. Settings Page
    console.log('Navigating to Settings...');
    await page.goto('http://127.0.0.1:5173/settings', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    await takeShot('06_CloudBase_Settings_Diagnostics.png', 'Settings & System Diagnostics');

    console.log('\nAll 6 snapshots successfully generated and saved to ./snapshots !');
  } finally {
    await browser.close();
    try {
      fs.rmSync(tempProfile, { recursive: true, force: true });
    } catch {}
  }
}

captureAll().catch(err => {
  console.error('Snapshot capture failed:', err);
  process.exit(1);
});
