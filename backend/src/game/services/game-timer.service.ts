import {
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';

@Injectable()
export class GameTimerService implements OnModuleDestroy {
  private readonly timers = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();

  schedule(
    roomId: string,
    deadline: number,
    callback: () => void | Promise<void>,
  ): void {
    this.cancel(roomId);

    const delay = Math.max(
      0,
      deadline - Date.now(),
    );

    const timer = setTimeout(() => {
      if (this.timers.get(roomId) !== timer) {
        return;
      }

      this.timers.delete(roomId);

      Promise.resolve()
        .then(callback)
        .catch(error => {
          console.error(
            'GAME TIMER ERROR:',
            roomId,
            error,
          );
        });
    }, delay);

    this.timers.set(roomId, timer);
  }

  cancel(roomId: string): void {
    const timer = this.timers.get(roomId);

    if (timer) {
      clearTimeout(timer);
      this.timers.delete(roomId);
    }
  }

  hasTimer(roomId: string): boolean {
    return this.timers.has(roomId);
  }

  cancelAll(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }

    this.timers.clear();
  }

  onModuleDestroy(): void {
    this.cancelAll();
  }
}
