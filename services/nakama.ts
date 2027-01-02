import AsyncStorage from "@react-native-async-storage/async-storage";
import { Client, Session, Socket } from "@heroiclabs/nakama-js";

import { getNakamaConfig } from "../config/nakama";
import { loadStoredUser } from "@/src/auth/sessionStorage";

const SESSION_STORAGE_KEY = "nakama.session";
const DEVICE_ID_STORAGE_KEY = "nakama.deviceId";

type ConnectRetryOptions = {
  attempts?: number;
  retryDelayMs?: number;
  createStatus?: boolean;
};

export type StoredSession = {
  token: string;
  refreshToken: string;
};

type SocketWithAdapter = Socket & {
  adapter?: {
    isOpen?: () => boolean;
  };
};

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const isUnauthorizedError = (error: unknown): boolean => {
  if (!error || typeof error !== "object") {
    return false;
  }

  const candidate = error as {
    code?: unknown;
    message?: unknown;
    status?: unknown;
    statusCode?: unknown;
  };

  if (candidate.status === 401 || candidate.statusCode === 401 || candidate.code === 401) {
    return true;
  }

  return typeof candidate.message === "string" && /unauthorized|expired|token/i.test(candidate.message);
};

export class SocketConnectCancelledError extends Error {
  constructor() {
    super("The connection was cancelled because it is no longer needed.");
    this.name = "SocketConnectCancelledError";
  }
}

export class NakamaService {
  private client: Client | null = null;
  private session: Session | null = null;
  private socket: Socket | null = null;
  private socketConnected = false;
  private pendingConnect: Promise<Socket> | null = null;
  private disconnectCount = 0;
  private sessionRefreshPromise: Promise<Session | null> | null = null;

  getClient(): Client {
    if (!this.client) {
      const config = getNakamaConfig();
      const host = config.host;
      const port = config.port;
      const useSSL = config.useSSL;
      this.client = new Client(
        config.serverKey,
        host,
        port,
        useSSL,
        config.timeoutMs
      );
    }
    return this.client;
  }

  async authenticateEmail(email: string, password: string, create = false, username?: string): Promise<Session> {
    const session = await this.getClient().authenticateEmail(email, password, create, username);
    this.session = session;
    await this.persistSession(session);
    return session;
  }

  async authenticateDevice(deviceId: string, create = true, username?: string): Promise<Session> {
    const session = await this.getClient().authenticateDevice(deviceId, create, username);
    this.session = session;
    await this.persistSession(session);
    return session;
  }

  async authenticateStoredDevice(username?: string): Promise<Session> {
    const deviceId = await this.getOrCreateDeviceId();
    return this.authenticateDevice(deviceId, true, username);
  }

  async authenticateGoogle(token: string, create = true, username?: string): Promise<Session> {
    const session = await this.getClient().authenticateGoogle(token, create, username);
    this.session = session;
    await this.persistSession(session);
    return session;
  }

  async linkGoogle(token: string): Promise<void> {
    const session = await this.loadSession();
    if (!session) {
      throw new Error("No Nakama session available. Authenticate first.");
    }

    await this.getClient().linkGoogle(session, { token });
  }

  async ensureAuthenticatedDevice(username?: string): Promise<Session> {
    const existing = await this.loadSession();
    if (existing) {
      return existing;
    }

    if (!(await this.canFallbackToDeviceAuth())) {
      throw new Error("Your Google multiplayer session expired. Please sign in again.");
    }

    return this.authenticateStoredDevice(username);
  }

  async recoverSessionAfterUnauthorized(
    failedSession: Session | null,
    options?: {
      allowDeviceAuthFallback?: boolean;
      username?: string;
    },
  ): Promise<Session | null> {
    const allowDeviceAuthFallback =
      (options?.allowDeviceAuthFallback ?? true) && (await this.canFallbackToDeviceAuth());

    if (this.session && failedSession && this.session.token !== failedSession.token) {
      if (!this.session.isexpired(Date.now() / 1000)) {
        return this.session;
      }

      const refreshedCurrentSession = await this.refreshSession(this.session);
      if (refreshedCurrentSession) {
        return refreshedCurrentSession;
      }
    }

    if (failedSession?.refresh_token) {
      const refreshedSession = await this.refreshSession(failedSession);
      if (refreshedSession) {
        return refreshedSession;
      }
    }

    if (!allowDeviceAuthFallback) {
      return null;
    }

    return this.authenticateStoredDevice(options?.username);
  }

  async restoreSession(token: string, refreshToken: string): Promise<Session | null> {
    try {
      const restored = Session.restore(token, refreshToken);

      if (restored.isexpired(Date.now() / 1000)) {
        if (!restored.refresh_token) {
          await this.clearSession();
          return null;
        }

        return this.refreshSession(restored);
      }

      this.session = restored;
      await this.persistSession(restored);
      return restored;
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await this.clearSession();
        return null;
      }

      throw error;
    }
  }

  async loadSession(): Promise<Session | null> {
    if (this.session) {
      if (!this.session.isexpired(Date.now() / 1000)) {
        return this.session;
      }

      if (!this.session.refresh_token) {
        await this.clearSession();
        return null;
      }

      return this.refreshSession(this.session);
    }

    const rawSession = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
    if (!rawSession) {
      return null;
    }

    try {
      const stored = JSON.parse(rawSession) as StoredSession;
      if (!stored.token || !stored.refreshToken) {
        return null;
      }

      const restored = Session.restore(stored.token, stored.refreshToken);
      if (restored.isexpired(Date.now() / 1000) && restored.refresh_token) {
        return this.refreshSession(restored);
      }

      if (restored.isexpired(Date.now() / 1000) && !restored.refresh_token) {
        await this.clearSession();
        return null;
      }

      this.session = restored;
      return restored;
    } catch {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
  }

  /**
   * Callers that ask at the same time share one connection. Calling disconnectSocket while it is
   * still opening cancels it, so a screen that has gone away can't replace the next screen's socket.
   */
  async connectSocket(createStatus = true): Promise<Socket> {
    if (this.pendingConnect) {
      return this.pendingConnect;
    }

    const pending = this.openSocket(createStatus);
    this.pendingConnect = pending;
    try {
      return await pending;
    } finally {
      if (this.pendingConnect === pending) {
        this.pendingConnect = null;
      }
    }
  }

  private async openSocket(createStatus: boolean): Promise<Socket> {
    const startedAt = this.disconnectCount;
    const session = await this.loadSession();
    if (!session) {
      throw new Error("No Nakama session available. Authenticate first.");
    }

    if (this.socket && this.socketConnected && this.isSocketOpen(this.socket)) {
      return this.socket;
    }

    if (this.disconnectCount !== startedAt) {
      throw new SocketConnectCancelledError();
    }

    if (this.socket) {
      this.socket.disconnect(false);
      this.socket = null;
      this.socketConnected = false;
    }

    const config = getNakamaConfig();
    const socket = this.getClient().createSocket(config.useSSL, false);
    this.registerSocketLifecycleHandlers(socket);

    try {
      await socket.connect(session, createStatus);
    } catch (error) {
      this.handleSocketDisconnected(socket);
      throw error;
    }

    if (this.disconnectCount !== startedAt) {
      socket.disconnect(false);
      throw new SocketConnectCancelledError();
    }

    this.socket = socket;
    this.socketConnected = true;
    return socket;
  }

  async connectSocketWithRetry(options?: ConnectRetryOptions): Promise<Socket> {
    const attempts = options?.attempts ?? 3;
    const retryDelayMs = options?.retryDelayMs ?? 1_200;
    const createStatus = options?.createStatus ?? true;

    let lastError: unknown = null;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        return await this.connectSocket(createStatus);
      } catch (error) {
        if (error instanceof SocketConnectCancelledError) {
          throw error;
        }
        lastError = error;
        this.disconnectSocket(false);
        if (attempt < attempts) {
          const startedAt = this.disconnectCount;
          await delay(retryDelayMs);
          if (this.disconnectCount !== startedAt) {
            throw new SocketConnectCancelledError();
          }
        }
      }
    }

    if (lastError instanceof Error) {
      throw lastError;
    }

    throw new Error("Unable to connect to Nakama socket.");
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  getSession(): Session | null {
    return this.session;
  }

  async getAccount() {
    const session = await this.loadSession();
    if (!session) {
      throw new Error("No Nakama session available. Authenticate first.");
    }

    return this.getClient().getAccount(session);
  }

  disconnectSocket(fireDisconnectEvent = true): void {
    const socket = this.socket;
    this.disconnectCount += 1;
    this.pendingConnect = null;
    this.socket = null;
    this.socketConnected = false;
    socket?.disconnect(fireDisconnectEvent);
  }

  async clearSession(): Promise<void> {
    this.disconnectSocket(true);
    this.sessionRefreshPromise = null;
    this.session = null;
    this.client = null;
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
  }

  private async refreshSession(session: Session): Promise<Session | null> {
    if (this.sessionRefreshPromise) {
      return this.sessionRefreshPromise;
    }

    this.sessionRefreshPromise = (async () => {
      try {
        const refreshed = await this.getClient().sessionRefresh(session);
        this.session = refreshed;
        await this.persistSession(refreshed);
        return refreshed;
      } catch (error) {
        if (isUnauthorizedError(error)) {
          await this.clearSession();
          return null;
        }

        throw error;
      } finally {
        this.sessionRefreshPromise = null;
      }
    })();

    return this.sessionRefreshPromise;
  }

  private async getOrCreateDeviceId(): Promise<string> {
    const existing = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) {
      return existing;
    }

    const deviceId = `device-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, deviceId);
    return deviceId;
  }

  private async persistSession(session: Session): Promise<void> {
    const stored: StoredSession = {
      token: session.token,
      refreshToken: session.refresh_token,
    };
    await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(stored));
  }

  private async canFallbackToDeviceAuth(): Promise<boolean> {
    const storedUser = await loadStoredUser();
    return storedUser?.provider !== "google";
  }

  private registerSocketLifecycleHandlers(socket: Socket): void {
    const previousOnDisconnect = socket.ondisconnect?.bind(socket);
    const previousOnError = socket.onerror?.bind(socket);
    const previousOnHeartbeatTimeout = socket.onheartbeattimeout?.bind(socket);

    socket.ondisconnect = (event: Event) => {
      this.handleSocketDisconnected(socket);
      previousOnDisconnect?.(event);
    };

    socket.onerror = (event: Event) => {
      if (!this.isSocketOpen(socket)) {
        this.handleSocketDisconnected(socket);
      }
      previousOnError?.(event);
    };

    socket.onheartbeattimeout = () => {
      this.handleSocketDisconnected(socket);
      previousOnHeartbeatTimeout?.();
    };
  }

  private handleSocketDisconnected(socket: Socket): void {
    if (this.socket === socket) {
      this.socket = null;
    }
    this.socketConnected = false;
  }

  private isSocketOpen(socket: Socket): boolean {
    const socketWithAdapter = socket as SocketWithAdapter;
    if (socketWithAdapter.adapter && typeof socketWithAdapter.adapter.isOpen === "function") {
      try {
        return socketWithAdapter.adapter.isOpen();
      } catch {
        return this.socketConnected;
      }
    }

    return this.socketConnected;
  }
}

export const nakamaService = new NakamaService();
