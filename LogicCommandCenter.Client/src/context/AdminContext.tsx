import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface AdminContextType {
  isAdmin: boolean;
  setIsAdmin: (value: boolean) => void;
}

const AdminContext = createContext<AdminContextType>({ isAdmin: false, setIsAdmin: () => {} });
export const useAdmin = () => useContext(AdminContext);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const value = useMemo(() => ({ isAdmin, setIsAdmin }), [isAdmin]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
