import { Suspense } from 'react';
import { JoinRoomScreen } from '@/components/join/join-room-screen';

export default function JoinRoomPage() {
  return (
    <Suspense fallback={null}>
      <JoinRoomScreen />
    </Suspense>
  );
}
