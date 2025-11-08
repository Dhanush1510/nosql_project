// Lets the app save user actions like "Add to cart" in local storage as a queue.
// When online, the queue is processed and synced with the backend.

// Define allowed action types
type SyncActionType = 'ADD_TO_CART' | 'PLACE_ORDER' | 'UPDATE_USER_PROFILE';

// Define the structure of a sync item
interface SyncItem {
  id: string;
  action: SyncActionType;
  data: Record<string, unknown>;
  timestamp: Date;
  retryCount: number;
}

// Define API response type
interface ApiResponse {
  
  success: boolean;
  data: Record<string, unknown>;
}

export class OfflineSync {
  private static instance: OfflineSync;
  private syncQueue: SyncItem[] = [];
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

  addToSyncQueue(action: SyncActionType, data: Record<string, unknown>) {
    const syncItem: SyncItem = {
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

  private async syncItem(item: SyncItem): Promise<void> {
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
    }
  }

  private async simulateApiCall(endpoint: string, data: Record<string, unknown>): Promise<ApiResponse> {
    await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
    
    if (Math.random() < 0.1) {
      throw new Error(`API call to ${endpoint} failed`);
    }

    return { success: true, data };
  }

  getQueueStatus() {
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

const offlineSync = OfflineSync.getInstance();

// Adding to cart offline
offlineSync.addToSyncQueue('ADD_TO_CART', {
  productId: '123',
  quantity: 2,
  userId: 'user_456'
});

// Check queue status
const status = offlineSync.getQueueStatus();
console.log('Pending actions:', status.pendingActions.length);

const sync = OfflineSync.getInstance();

// Add to cart (type-safe)
sync.addToSyncQueue('ADD_TO_CART', {
    productId: '123',
    quantity: 2
});

// Invalid action would now cause TypeScript error
// sync.addToSyncQueue('INVALID_ACTION', {}); // This won't compile