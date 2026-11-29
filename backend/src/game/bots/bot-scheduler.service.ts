import {
  Injectable,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';

export interface ScheduledBotAction {
  roomId: string;
  playerId: string;
  gameQuestionId: string;
  phaseVersion: number;
  type: 'BUZZ' | 'ANSWER';
  executeAt: number;
}

@Injectable()
export class BotSchedulerService
  implements OnModuleDestroy
{
  private readonly logger = new Logger(
    BotSchedulerService.name,
  );

  private readonly timers = new Map<
    string,
    {
      action: ScheduledBotAction;
      timer: ReturnType<typeof setTimeout>;
    }
  >();

  private getKey(
    roomId: string,
    playerId: string,
  ): string {
    return `${roomId}:${playerId}`;
  }

  schedule(
    action: ScheduledBotAction,
    callback: (
      action: ScheduledBotAction,
    ) => void | Promise<void>,
  ): void {
    const key = this.getKey(
      action.roomId,
      action.playerId,
    );

    this.cancel(
      action.roomId,
      action.playerId,
    );

    const scheduledAction = { ...action };

    const delay = Math.max(
      0,
      scheduledAction.executeAt - Date.now(),
    );

    const timer = setTimeout(() => {
      const current = this.timers.get(key);

      if (!current || current.timer !== timer) {
        return;
      }

      this.timers.delete(key);

      void Promise.resolve()
        .then(() => callback(scheduledAction))
        .catch((error: unknown) => {
          this.logger.error(
            'Bot action failed',
            error,
          );
        });
    }, delay);

    this.timers.set(key, {
      action: scheduledAction,
      timer,
    });
  }

  cancel(
    roomId: string,
    playerId: string,
  ): void {
    const key = this.getKey(
      roomId,
      playerId,
    );

    const scheduled = this.timers.get(key);

    if (!scheduled) {
      return;
    }

    clearTimeout(scheduled.timer);

    this.timers.delete(key);
  }

  cancelRoom(roomId: string): void {
    for (const [key, scheduled] of this.timers) {
      if (scheduled.action.roomId === roomId) {
        clearTimeout(scheduled.timer);
        this.timers.delete(key);
      }
    }
  }

  getRoomActions(
    roomId: string,
  ): ScheduledBotAction[] {
    return [...this.timers.values()]
      .filter(
        item => item.action.roomId === roomId,
      )
      .map(
        item => ({ ...item.action }),
      );
  }

  getPendingActionCount(): number {
    return this.timers.size;
  }

  cancelAll(): void {
    for (const scheduled of this.timers.values()) {
      clearTimeout(scheduled.timer);
    }

    this.timers.clear();
  }

  onModuleDestroy(): void {
    this.cancelAll();
  }
}
