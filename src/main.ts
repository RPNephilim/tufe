import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { ipcMain, shell } from 'electron';
import * as fs from 'fs';
import { FileInfo } from './ui/data/Types';
import * as fsExtra from 'fs-extra'; 



// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

if (process.env.TEST_INSTANCE === 'true') {
  const defaultPath = app.getPath('userData');
  // Appends a suffix to isolate the second instance's localStorage
  app.setPath('userData', `${defaultPath}-instance2`);
}

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // and load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Open the DevTools.
  // mainWindow.webContents.openDevTools();

  mainWindow.on('close', (event) => {
    // Perform any necessary cleanup here, such as closing database connections,
    // stopping background processes, or saving user data.
    event.preventDefault(); // Prevent the default close behavior
    mainWindow.webContents.send('cleanup');
  });

  ipcMain.on('cleanup-done', () => {
    console.log('Received cleanup done signal from renderer process');
    mainWindow.destroy(); // Destroy the window after cleanup is done
    app.quit();// run the shutdown sequence
  });
};





// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', createWindow);

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.

ipcMain.handle('read-directory', async (event, targetPath: string): Promise<FileInfo[]> => {
  try {
    // Read names of files and folders in the target directory
    const filenames = await fs.promises.readdir(targetPath);
    
    const filesInfoPromises = filenames.map(async (filename) => {
      const fullPath = path.join(targetPath, filename);
      const stats = await fs.promises.stat(fullPath); // Fetch file stats

      return {
        name: filename,
        path: fullPath,
        isDirectory: stats.isDirectory(),
        size: stats.size,
        extension: path.extname(filename),
      };
    });

    const filesInfo = await Promise.all(filesInfoPromises);
    
    // Sort: Directories first, then files alphabetically
    return filesInfo.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });

  } catch (error) {
    console.error('Failed to read directory:', error);
    throw error;
  }
});

// Helper to provide a default starting path (like user's home directory)
ipcMain.handle('get-home-path', () => {
  return app.getPath('home');
});

// 1. DELETE FILE OR FOLDER
ipcMain.handle('delete-item', async (event, targetPath: string): Promise<void> => {
  try {
    // Native Node.js (v14.14.0+) handles both files and folders recursively
    await fs.promises.rm(targetPath, { recursive: true, force: true });
  } catch (error) {
    console.error('Delete failed:', error);
    throw error;
  }
});

// 2. MOVE (RENAME) FILE OR FOLDER
ipcMain.handle('move-item', async (event, srcPath: string, destPath: string): Promise<void> => {
  try {
    // Native fs.rename moves a file or empty folder. 
    // Note: It fails if moving across different hard drive partitions.
    await fs.promises.rename(srcPath, destPath);
    
    // BETTER ALTERNATIVE (using fs-extra, works across partitions safely):
    // await fsExtra.move(srcPath, destPath, { overwrite: true });
  } catch (error) {
    console.error('Move failed:', error);
    throw error;
  }
});

// 3. COPY FILE OR FOLDER
ipcMain.handle('copy-item', async (event, srcPath: string, destPath: string): Promise<void> => {
  try {
    const stats = await fs.promises.stat(srcPath);

    if (stats.isDirectory()) {
      // Native fs doesn't have an easy recursive directory copy. 
      // Using fs-extra makes this a single, painless line:
      await fsExtra.copy(srcPath, destPath);
    } else {
      // Native fs copies individual files perfectly
      await fs.promises.copyFile(srcPath, destPath);
    }
  } catch (error) {
    console.error('Copy failed:', error);
    throw error;
  }
});

ipcMain.handle('open-external-file', async (event, filePath: string): Promise<void> => {
  try {
    // shell.openPath opens the file with the system's default handler
    const errorMessage = await shell.openPath(filePath);
    
    if (errorMessage) {
      throw new Error(errorMessage); // Returns a string if it fails, or empty string if success
    }
  } catch (error) {
    console.error('Failed to open file:', error);
    throw error;
  }
});