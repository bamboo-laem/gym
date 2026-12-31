import {
  Refused, Unreachable, type BackupServer, type RecordChange, type RemoteRecord, type SentCode,
} from '../application/online/ports';

const TIMEOUT_MS = 30_000;

interface Page {
  account: string;
  records: RemoteRecord[];
  /** Where the next page starts. */
  next: { revision: number; key: string } | null;
}

export class HttpBackupServer implements BackupServer {
  constructor(private readonly address: string, private readonly fetcher: typeof fetch = (...request) => fetch(...request)) {}

  sendCode = (email: string) => this.send<SentCode>('POST', '/v1/sign-in/code', { body: { email } });
  signIn = (request: { email: string; challenge: string; code: string; deviceName: string }) =>
    this.send<{ token: string; account: string; isNew: boolean }>('POST', '/v1/sign-in', { body: request });
  devices = async (token: string) => (await this.send<{ devices: { id: string; isThisDevice: boolean }[] }>('GET', '/v1/devices', { token })).devices;
  signOut = (token: string, deviceId = 'this') => this.send<void>('DELETE', `/v1/devices/${encodeURIComponent(deviceId)}`, { token });
  sendDeleteCode = (token: string) => this.send<SentCode>('POST', '/v1/account/delete/code', { token });
  deleteAccount = (token: string, request: { challenge: string; code: string }) => this.send<void>('POST', '/v1/account/delete', { token, body: request });
  push = (token: string, records: RecordChange[]) =>
    this.send<{ account: string; revision: number; records: RemoteRecord[] }>('POST', '/v1/backup', { token, body: { records } });

  async changes(token: string, after: number) {
    const records: RemoteRecord[] = [];
    let query = `after=${after}`;
    for (;;) {
      const page = await this.send<Page>('GET', `/v1/backup?${query}`, { token });
      records.push(...page.records);
      if (!page.next) return { account: page.account, records };
      query = `after=${page.next.revision}&key=${encodeURIComponent(page.next.key)}`;
    }
  }

  private async send<T>(method: string, path: string, { token, body }: { token?: string; body?: unknown }): Promise<T> {
    let response: Response;
    let answer: unknown;
    try {
      response = await this.fetcher(this.address + path, {
        method,
        headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        ...(body !== undefined && { body: JSON.stringify(body) }),
      });
      const text = await response.text();
      // It fails for a page of the network in between, such as a hotel's sign-in page.
      answer = text ? JSON.parse(text) : undefined;
    } catch {
      throw new Unreachable();
    }
    if (response.ok) return answer as T;
    const { error } = (answer ?? {}) as { error?: { code: string; message: string } };
    if (!error) throw new Unreachable();
    const wait = Number(response.headers.get('Retry-After'));
    throw new Refused(error.code, error.message, wait > 0 ? wait : null);
  }
}
