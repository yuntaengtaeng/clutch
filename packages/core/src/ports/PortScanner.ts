export interface PortListener {
  port: number;
  pid: number;
  processName: string;
}

export interface PortScanner {
  scan: () => Promise<PortListener[]>;
}
