/** 신호 0은 보내지 않고 존재만 확인, 권한이 없어도(EPERM) 살아 있는 프로세스 */
export const isProcessAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
};
