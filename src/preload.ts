// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts

import { contextBridge } from "electron";
import { ipcRenderer } from "electron/renderer";
import { FileInfo } from "./ui/data/Types";

contextBridge.exposeInMainWorld('electronAPI', {
    cleanup: (callback: () => void) => ipcRenderer.once('cleanup', callback),
    sendCleanupDone: () => ipcRenderer.send('cleanup-done'),
    readDirectory: (targetPath: string): Promise<FileInfo[]> =>
        ipcRenderer.invoke('read-directory', targetPath),
    getHomePath: (): Promise<string> =>
        ipcRenderer.invoke('get-home-path'),
    deleteItem: (targetPath: string) => ipcRenderer.invoke('delete-item', targetPath),
    moveItem: (srcPath: string, destPath: string) => ipcRenderer.invoke('move-item', srcPath, destPath),
    copyItem: (srcPath: string, destPath: string) => ipcRenderer.invoke('copy-item', srcPath, destPath),
    openExternalFile: (filePath: string) => ipcRenderer.invoke('open-external-file', filePath),
});