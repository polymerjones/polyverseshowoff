import { BoardScreenClient } from '@/components/BoardScreenClient';

export default function BoardPage({ params }: { params: { id: string } }) {
  return <BoardScreenClient boardId={params.id} />;
}
