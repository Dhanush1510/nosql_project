// Frontend helper: automatically notify backend when browser goes offline/online
// Usage: import and call `startKafkaNetworkSync()` early in app boot (e.g., in index.tsx)

async function notify(path: string) {
  try {
    await fetch(`/api/kafka/${path}`, { method: 'POST', credentials: 'include' });
  } catch (err) {
    // ignore network errors here
    console.warn('Failed to notify server about network change:', err);
  }
}

export function startKafkaNetworkSync() {
  if (typeof window === 'undefined') return;

  window.addEventListener('offline', () => {
    console.log('You are offline - notifying server to prepare kafka buffer');
    notify('offline');
  });

  window.addEventListener('online', () => {
    console.log('You are back online - asking server to flush buffered events');
    notify('online');
  });
}

export default startKafkaNetworkSync;

// Lets the app save user actions like "Add to cart" in local storage as a queue.
// When online, the queue is processed and synced with the backend.

// Types of actions that can be queued
type SyncAction = 'ADD_TO_CART' | 'PLACE_ORDER' | 'UPDATE_USER_PROFILE';

// Structure of a queued item
interface SyncQueueItem {
  id: string;
  action: SyncAction;
  data: Record<string, unknown>;
  timestamp: Date;
  retryCount: number;
}

// API response shape
interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
}

// Queue status response
interface QueueStatus {
  isOnline: boolean;
  queueLength: number;
  pendingActions: Array<{
    action: SyncAction;
    timestamp: Date;
    retryCount: number;
  }>;
}

export class OfflineSync {
  private static instance: OfflineSync;
  private syncQueue: SyncQueueItem[] = [];
  private isOnline: boolean = navigator.onLine;

  private constructor() {
    this.setupEventListeners();
  }

  static getInstance(): OfflineSync {
    if (!OfflineSync.instance) {
      OfflineSync.instance = new OfflineSync();
    }
    return OfflineSync.instance;
  }

  private setupEventListeners() {
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.processSyncQueue();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
    });
  }

  addToSyncQueue(action: SyncAction, data: Record<string, unknown>) {
    const syncItem: SyncQueueItem = {
      id: Date.now().toString(),
      action,
      data,
      timestamp: new Date(),
      retryCount: 0
    };

    this.syncQueue.push(syncItem);
    localStorage.setItem('syncQueue', JSON.stringify(this.syncQueue));

    if (this.isOnline) {
      this.processSyncQueue();
    }
  }

  private async processSyncQueue() {
    if (!this.isOnline || this.syncQueue.length === 0) {
      return;
    }

    console.log('Processing offline sync queue...');

    const queue = [...this.syncQueue];
    this.syncQueue = [];

    for (const item of queue) {
      try {
        await this.syncItem(item);
        console.log(`Synced: ${item.action}`, item.data);
      } catch (error) {
        console.error(`Failed to sync: ${item.action}`, error instanceof Error ? error.message : String(error));
        
        if (item.retryCount < 3) {
          item.retryCount++;
          this.syncQueue.push(item);
        }
      }
    }

    localStorage.setItem('syncQueue', JSON.stringify(this.syncQueue));
  }

  private async syncItem(item: SyncQueueItem): Promise<void> {
    switch (item.action) {
      case 'ADD_TO_CART':
        await this.simulateApiCall('/api/cart/add', item.data);
        break;
      case 'PLACE_ORDER':
        await this.simulateApiCall('/api/orders', item.data);
        break;
      case 'UPDATE_USER_PROFILE':
        await this.simulateApiCall('/api/user/update', item.data);
        break;
      default:
        console.warn(`Unknown sync action: ${item.action}`);
        throw new Error(`Unsupported action type: ${item.action}`);
    }
  }

  private async simulateApiCall(endpoint: string, data: Record<string, unknown>): Promise<ApiResponse> {
    await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
    
    if (Math.random() < 0.1) {
      throw new Error(`API call to ${endpoint} failed`);
    }

    return { success: true, data };
  }

  getQueueStatus(): QueueStatus {
    return {
      isOnline: this.isOnline,
      queueLength: this.syncQueue.length,
      pendingActions: this.syncQueue.map(item => ({
        action: item.action,
        timestamp: item.timestamp,
        retryCount: item.retryCount
      }))
    };
  }
}
