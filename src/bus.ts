type Handler = (data?: any) => void;

const handlers = new Map<string, Handler[]>();

export const bus = {
  on(event: string, fn: Handler): void {
    const arr = handlers.get(event) || [];
    arr.push(fn);
    handlers.set(event, arr);
  },
  off(event: string, fn: Handler): void {
    const arr = handlers.get(event);
    if (!arr) return;
    const i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
  },
  emit(event: string, data?: any): void {
    const arr = handlers.get(event);
    if (!arr) return;
    for (const fn of arr.slice()) fn(data);
  },
};
