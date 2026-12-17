"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { customers, leads, sales, type Customer, type Lead, type Sale } from "./_data";

type RecordsByKind = { customers: Customer; leads: Lead; sales: Sale };
export type CrmKind = keyof RecordsByKind;
type Collection<T> = { rows: T[]; save: (row: T) => void; remove: (id: string) => void };
type Store = { [K in CrmKind]: Collection<RecordsByKind[K]> };

const RecordsContext = createContext<Store | null>(null);

function useCollection<T extends { id: string }>(seed: T[]) {
  const [rows, setRows] = useState(seed);
  return {
    rows,
    setRows,
    save(row: T) {
      setRows(previous => previous.some(item => item.id === row.id)
        ? previous.map(item => item.id === row.id ? row : item)
        : [row, ...previous]);
    },
    remove(id: string) {
      setRows(previous => previous.filter(item => item.id !== id));
    },
  };
}

// The route layout keeps the demo alive across list/detail/form navigation.
// No global mutations or storage of typed contact information across sessions.
export function CrmRecordsProvider({ children }: { children: ReactNode }) {
  const customerStore = useCollection(customers);
  const saleStore = useCollection(sales);
  const names = new Map(customerStore.rows.map(row => [row.id, row.name]));
  // Keep existing deals attached across renames. Free-text input only links an unambiguous match.
  const store: Store = {
    customers: {
      ...customerStore,
      save(customer) {
        customerStore.save(customer);
        saleStore.setRows(rows => rows.map(row => row.customerId === customer.id
          ? { ...row, customer: customer.name, client: customer.name, clientCompany: customer.company, clientAvatar: customer.avatar }
          : row));
      },
      remove(id) {
        customerStore.remove(id);
        // Preserve the latest customer snapshot on historical transactions.
        saleStore.setRows(rows => rows.map(row => row.customerId === id ? { ...row, customerId: undefined } : row));
      },
    },
    leads: useCollection(leads),
    sales: {
      ...saleStore,
      save(row) {
        if (row.customerId && names.get(row.customerId) === row.customer) return saleStore.save(row);
        const previous = saleStore.rows.find(item => item.id === row.id);
        if (previous && !previous.customerId && previous.customer === row.customer) {
          return saleStore.save({ ...row, customerId: undefined });
        }
        const matches = customerStore.rows.filter(customer => customer.name === row.customer);
        const match = matches.length === 1 ? matches[0] : undefined;
        saleStore.save(match
          ? { ...row, customerId: match.id, clientCompany: match.company, clientAvatar: match.avatar }
          : { ...row, customerId: undefined });
      },
    },
  };
  return <RecordsContext value={store}>{children}</RecordsContext>;
}

export function useCrmCollection<K extends CrmKind>(kind: K): Store[K] {
  const store = useContext(RecordsContext);
  if (!store) throw new Error("CRM pages must render inside CrmRecordsProvider");
  return store[kind];
}
