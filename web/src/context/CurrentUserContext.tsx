import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@xmonitor/shared';
import { useQueryClient } from '@tanstack/react-query';
import { getUserId, setUserId } from '../api/client';
import { useUsers } from '../api/hooks';

interface CurrentUserValue {
  user?: User;
  users: User[];
  userId: string;
  isLoading: boolean;
  switchUser: (id: string) => void;
}

const Ctx = createContext<CurrentUserValue | null>(null);

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  const [userId, setUid] = useState<string>(getUserId());
  const { data: users = [], isLoading } = useUsers();
  const qc = useQueryClient();

  const switchUser = useCallback(
    (id: string) => {
      setUserId(id);
      setUid(id);
      // Re-fetch all role-scoped data (My Tasks, permissions, …) for the new user.
      qc.invalidateQueries();
    },
    [qc],
  );

  const user = users.find((u) => u.id === userId);
  return (
    <Ctx.Provider value={{ user, users, userId, isLoading, switchUser }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCurrentUser(): CurrentUserValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCurrentUser must be used within CurrentUserProvider');
  return ctx;
}
