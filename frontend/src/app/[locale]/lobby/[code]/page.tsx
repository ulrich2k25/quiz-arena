import { LobbyScreen } from '@/components/lobby/lobby-screen';

interface LobbyPageProps {
  params: Promise<{
    locale: string;
    code: string;
  }>;
}

export default async function LobbyPage({
  params,
}: LobbyPageProps) {
  const { code } = await params;

  return <LobbyScreen code={code.toUpperCase()} />;
}
