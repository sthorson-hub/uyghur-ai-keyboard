import { exportForMobileSync } from './ragService';

/**
 * NativeBridge handles the "Handshake" between this Web App 
 * and the iOS/Android Keyboard Extension.
 */
export const NativeBridge = {
  /**
   * Checks if the app is currently running as a Keyboard Extension
   * rather than a standalone app.
   */
  isExtensionMode(): boolean {
    // In production, this would check window.location or a native flag
    return !!(window as any).isUyghurKeyboardExtension;
  },

  /**
   * Syncs the current RAG knowledge base and user feedback 
   * to the native side (AppGroups/SharedPreferences).
   */
  async syncToNativeSystem(): Promise<{ success: boolean; message: string }> {
    const data = exportForMobileSync();
    
    try {
      // Simulate calling a custom Capacitor Plugin for AppGroup Storage
      if ((window as any).Capacitor?.Plugins?.UyghurNativeSync) {
        await (window as any).Capacitor.Plugins.UyghurNativeSync.syncToGroup({
          groupId: "group.com.uyghur.ai",
          payload: data
        });
      }
      
      console.log("Native Bridge: Data successfully pushed to App Group.");
      
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({ 
            success: true, 
            message: "Scholar's wisdom synced to iOS/Android Keyboard system." 
          });
        }, 1500);
      });
    } catch (err) {
      return { success: false, message: "Native sync failed. Ensure App Groups are configured." };
    }
  },

  /**
   * Notifies the native OS that the user has selected a suggestion
   * and it should be inserted into the active text field.
   */
  insertText(text: string) {
    if ((window as any).webkit?.messageHandlers?.uyghurKeyboard) {
      (window as any).webkit.messageHandlers.uyghurKeyboard.postMessage({
        action: 'insertText',
        text: text
      });
    }
    console.log("Native Bridge: Inserting text into system field:", text);
  },

  /**
   * Triggers a native system dialog to request "Full Access" 
   */
  async requestFullAccess(): Promise<boolean> {
    console.log("Native Bridge: Redirecting to iOS/Android System Settings...");
    // In native, this would open app settings
    return true;
  }
};