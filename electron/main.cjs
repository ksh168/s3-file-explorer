// We use CommonJS modules for Electron main process
const { app, BrowserWindow, dialog, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

// Keep a global reference of the window object to avoid it being garbage collected
let mainWindow;
let serverProcess;

function isDev() {
  return process.env.NODE_ENV === 'development' || process.env.NODE_ENV === undefined;
}

// Check if we're in electron:dev mode where server is started separately
function isDevServerAlreadyRunning() {
  return process.env.ELECTRON_DEV === 'true';
}

async function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    show: false, // Don't show the window until it's ready
    icon: path.join(process.cwd(), 'generated-icon.png')
  });

  // Show a loading screen or splash screen here if desired
  
  // When the window is closed, also terminate the server process
  mainWindow.on('closed', () => {
    mainWindow = null;
    if (serverProcess) {
      // On Windows, we need to kill the process group
      if (process.platform === 'win32') {
        try {
          spawn('taskkill', ['/pid', serverProcess.pid, '/f', '/t']);
        } catch (err) {
          console.error('Failed to kill server process:', err);
        }
      } else {
        serverProcess.kill('SIGTERM');
      }
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Open external links in the default browser instead of a new Electron window
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Start the server if it's not already running
  if (!isDevServerAlreadyRunning()) {
    await startServer();
  } else {
    console.log('Development server already running, skipping server start');
  }

  // Load the app
  const appUrl = 'http://localhost:5000';  // URL is the same for both dev and prod
  await mainWindow.loadURL(appUrl);
}

async function startServer() {
  return new Promise((resolve, reject) => {
    const serverDir = isDev() ? '.' : path.join(process.resourcesPath, 'app');
    
    // In development, use npm run dev
    if (isDev()) {
      console.log('Starting development server...');
      serverProcess = spawn('npm', ['run', 'dev'], { 
        cwd: process.cwd(),
        shell: true,
        env: { ...process.env }
      });
    } else {
      // In production, run the bundled server
      console.log('Starting production server...');
      const nodeExe = process.platform === 'win32' ? 'node.exe' : 'node';
      serverProcess = spawn(nodeExe, ['dist/index.js'], {
        cwd: serverDir,
        shell: true,
        env: { 
          ...process.env,
          NODE_ENV: 'production'
        }
      });
    }

    serverProcess.stdout.on('data', (data) => {
      console.log(`Server: ${data}`);
      // When we see this message, the server is ready
      if (data.toString().includes('serving on port')) {
        console.log('Server started successfully');
        resolve();
      }
    });

    serverProcess.stderr.on('data', (data) => {
      console.error(`Server error: ${data}`);
    });

    serverProcess.on('error', (err) => {
      console.error('Failed to start server:', err);
      dialog.showErrorBox('Server Error', 'Failed to start the application server.');
      reject(err);
    });

    // Set a timeout in case the server doesn't start
    setTimeout(() => {
      resolve(); // Resolve anyway after 5 seconds
    }, 5000);
  });
}

// Handle IPC from renderer
const { ipcMain } = require('electron');

// Example: Get app version
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

// Example: Open file dialog
ipcMain.handle('dialog:openFile', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openFile']
  });
  if (!canceled) {
    return filePaths[0];
  }
  return null;
});

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.whenReady().then(createWindow);

// Quit when all windows are closed, except on macOS.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On macOS, re-create a window when the dock icon is clicked and no other windows are open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Handle any uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  dialog.showErrorBox('Error', `An unexpected error occurred: ${err.message}`);
}); 