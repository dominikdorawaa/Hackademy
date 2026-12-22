import { t } from '../i18n';
import type { FriendDto } from '../types/api';
import { formatRelativeTimePL } from './relativeTime';

type FriendPresence = Pick<FriendDto, 'online' | 'activity' | 'activityRoom' | 'lastSeenAt'>;

export function friendActivity(friend: FriendPresence, now = Date.now()) {
  if (!friend.online) return friend.lastSeenAt ? t('ostatnio online {lastSeenAt}', { lastSeenAt: formatRelativeTimePL(friend.lastSeenAt, now) }) : null;
  if (friend.activity === 'DUEL') return t('w pojedynku');
  if (friend.activity === 'ARENA_QUEUE') return t('w kolejce Areny');
  if (friend.activity === 'ROOM' && friend.activityRoom) return t('rozwiązuje pokój {activityRoom}', { activityRoom: friend.activityRoom });
  return null;
}

export function friendStatus(friend: FriendPresence, now = Date.now()) {
  return friendActivity(friend, now) ?? (friend.online ? 'online' : 'offline');
}
