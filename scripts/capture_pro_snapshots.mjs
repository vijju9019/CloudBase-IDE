import puppeteer from 'puppeteer-core';
import path from 'node:path';
import fs from 'node:fs';

const outDir = path.resolve('./snapshots');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const tempProfile = path.resolve('./snapshots/.edge_pro_profile_' + Date.now());

  console.log('Launching Edge for crisp professional snapshots...');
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
      deviceScaleFactor: 2
    }
  });

  const page = await browser.newPage();

  const takeShot = async (filename, label) => {
    const fullPath = path.join(outDir, filename);
    await page.screenshot({ path: fullPath });
    console.log(`[Captured] ${label} -> ${filename}`);
  };

  try {
    // 1. Dashboard
    console.log('Navigating to Dashboard...');
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    await takeShot('01_Dashboard.png', 'Dashboard & Project Hub');

    // 2. Project Wizard
    console.log('Navigating to Project Wizard...');
    await page.goto('http://127.0.0.1:5173/wizard', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(1500);
    // Fill in project name inside wizard card and advance to language templates
    await page.type('input[placeholder*="Algorithm"]', 'neural-vision-workbench');
    await sleep(500);
    await page.evaluate(() => {
      const continueBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Continue'));
      if (continueBtn) continueBtn.click();
    });
    await sleep(1500);
    await takeShot('02_Container_Wizard.png', 'Language Template & Sandbox Wizard');

    // 3. Storage Guardian Security
    console.log('Navigating to Storage Guardian...');
    await page.goto('http://127.0.0.1:5173/guardian', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    await takeShot('03_Storage_Guardian_Security.png', 'Storage Guardian File Boundary Shield');

    // 4. Custom Domain & Settings
    console.log('Navigating to Settings...');
    await page.goto('http://127.0.0.1:5173/settings', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);
    await takeShot('04_Custom_Domain_and_Settings.png', 'Custom Domain & Diagnostics');

    // 5. Privacy Policy
    console.log('Navigating to Privacy Policy...');
    await page.goto('http://127.0.0.1:5173/privacy', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(1500);
    await takeShot('05_Privacy_Policy.png', 'Local-First Privacy Architecture');

    // 6. IDE Workspace
    const projectId = 'neural-vision-engine-mvz8if9p';
    console.log(`Navigating to IDE Workspace for ${projectId}...`);
    await page.goto(`http://127.0.0.1:5173/ide/${projectId}`, { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(3000);

    // Set dark theme
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('cloudbase_theme', 'dark');
    });
    await sleep(1000);

    // Click Run Code to run main.py and populate terminal
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const runBtn = buttons.find(b => b.textContent && b.textContent.includes('Run Code'));
      if (runBtn) runBtn.click();
    });
    await sleep(3500);

    await takeShot('06_IDE_Workspace_Monaco.png', 'Monaco Code Editor & Sandbox Terminal');

    // 7. Local AI Assistant Panel
    console.log('Capturing Local AI Assistant view...');
    // Seed AI suggestion click
    await page.evaluate(() => {
      const suggestionButtons = Array.from(document.querySelectorAll('button'));
      const optimizeBtn = suggestionButtons.find(b => b.textContent && b.textContent.includes('Optimize runtime performance'));
      if (optimizeBtn) optimizeBtn.click();
    });
    await sleep(3000);

    await takeShot('07_Local_AI_Assistant.png', 'Local Neural Coding Assistant');

    console.log('\nAll professional snapshots captured successfully!');
  } finally {
    await browser.close();
    try {
      fs.rmSync(tempProfile, { recursive: true, force: true });
    } catch {}
  }
}

run().catch(err => {
  console.error('Error during capture:', err);
  process.exit(1);
});
