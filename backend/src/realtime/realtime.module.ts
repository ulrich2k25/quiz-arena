import { Module } from '@nestjs/common';

import { RealtimeGateway } from './realtime.gateway.js';
import { RealtimeService } from './realtime.service.js';

import { GameModule } from '../game/game.module.js';

@Module({
  imports: [
    GameModule,
  ],
  providers: [
    RealtimeGateway,
    RealtimeService,
  ],
})
export class RealtimeModule {}
